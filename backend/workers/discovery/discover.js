import Business from '../../models/Business.js';
import City from '../../models/City.js';
import provider from './providers/googlePlaces.js';
import { parseWebsite } from '../../utils/domain.js';
import { normalizePhone } from '../../utils/phone.js';

const MAX_CANDIDATE_MULTIPLIER = Number(process.env.MAX_CANDIDATE_MULTIPLIER) || 15;
// Har job mein Google ki max requests (kharcha rokne ke liye). Phone/website wali request ~ $0.035 (andaza).
const MAX_REQUESTS_PER_JOB = Number(process.env.MAX_PLACES_REQUESTS_PER_JOB) || 100;
const COST_PER_REQUEST_USD = 0.035;

// REAL_ESTATE -> "real estate"
const keywordFor = (niche) => niche.toLowerCase().replace(/_/g, ' ');

// Candidate ko Business mein daalo. Pehle se ho to wahi wapas do (dedup).
export async function saveCandidate(c, job) {
  const { website, canonicalDomain, instagramHandle } = parseWebsite(c.website);
  const phone = normalizePhone(c.phone, job.country);

  const or = [];
  if (c.placeId) or.push({ source: c.source, placeId: c.placeId });
  if (canonicalDomain) or.push({ canonicalDomain });
  if (instagramHandle) or.push({ instagramHandle });
  if (phone) or.push({ phone });

  if (or.length) {
    const existing = await Business.findOne({ $or: or }, '_id');
    if (existing) return existing._id;
  }

  try {
    const b = await Business.create({
      source: c.source,
      placeId: c.placeId || undefined,
      name: c.name,
      canonicalDomain: canonicalDomain || undefined,
      website: website || undefined,
      instagramHandle: instagramHandle || undefined,
      phone: phone || undefined,
      address: c.address || undefined,
      country: job.country,
      city: c.city,
      niche: job.niche,
      lat: c.lat ?? undefined,
      lng: c.lng ?? undefined,
      sourceType: instagramHandle && !website ? 'SOCIAL' : 'WEBSITE',
      firstJobId: job._id,
    });
    return b._id;
  } catch (err) {
    if (err.code === 11000) return null; // race: kisi aur ne abhi daal diya
    throw err;
  }
}

// Sirf ek page lao (current city ka). job.cityIndex aur job.pageToken aage barhata hai.
export async function discoverPage(job) {
  const maxCandidates = MAX_CANDIDATE_MULTIPLIER * job.leadCount;
  if (job.requests >= MAX_REQUESTS_PER_JOB) return 'REQUEST_CAP';
  if (job.seenIds.length >= maxCandidates) return 'CANDIDATE_CAP';
  if (job.cityIndex >= job.cities.length) return 'EXHAUSTED';

  const city = await City.findOne({ country: job.country, name: job.cities[job.cityIndex] }).sort({ population: -1 });
  if (!city) {
    job.cityIndex += 1;
    return null;
  }

  const { candidates, nextPageToken } = await provider.search({
    city: { name: city.name, lat: city.lat, lng: city.lng },
    keyword: keywordFor(job.niche),
    pageToken: job.pageToken || undefined,
  });

  const seen = new Set(job.seenIds);
  for (const c of candidates) {
    if (seen.size >= maxCandidates) break;
    const id = await saveCandidate(c, job);
    if (id && !seen.has(String(id))) {
      seen.add(String(id));
      job.pending.push(String(id));
      job.candidatesSeen += 1;
    }
  }
  job.seenIds = [...seen];
  job.requests += 1;
  job.costUsd += COST_PER_REQUEST_USD;
  job.pageToken = nextPageToken || '';
  if (!nextPageToken) job.cityIndex += 1;
  return null;
}