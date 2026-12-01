import Business from '../../models/Business.js';
import City from '../../models/City.js';
import SearchJob from '../../models/SearchJob.js';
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
async function saveCandidate(c, job) {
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

// Ek ek page ke candidates (Business ids ki list) yield karta hai. Orchestrator unhein inspect karta hai
// aur agar leads kam hon tabhi agla page mangta hai (yahi "yield loop" hai).
// state mein wajah likhta hai ke discovery kyun ruki: EXHAUSTED, REQUEST_CAP, CANDIDATE_CAP.
export async function* discoverBatches(job, state = {}) {
  const keyword = keywordFor(job.niche);
  const maxCandidates = MAX_CANDIDATE_MULTIPLIER * job.leadCount;
  const seen = new Set();
  let requests = 0;
  state.stopReason = 'EXHAUSTED';

  for (const cityName of job.cities) {
    const city = await City.findOne({ country: job.country, name: cityName }).sort({ population: -1 });
    if (!city) continue;

    let pageToken;
    do {
      if (requests >= MAX_REQUESTS_PER_JOB) {
        state.stopReason = 'REQUEST_CAP';
        return;
      }

      const { candidates, nextPageToken } = await provider.search({
        city: { name: city.name, lat: city.lat, lng: city.lng },
        keyword,
        pageToken,
      });
      requests++;
      state.requests = requests;

      const batch = [];
      let capped = false;
      for (const c of candidates) {
        const id = await saveCandidate(c, job);
        if (id && !seen.has(String(id))) {
          seen.add(String(id));
          batch.push(id);
        }
        if (seen.size >= maxCandidates) {
          capped = true;
          break;
        }
      }

      await SearchJob.updateOne(
        { _id: job._id },
        { $inc: { candidatesSeen: batch.length, costUsd: COST_PER_REQUEST_USD } }
      );

      if (batch.length) yield batch;
      if (capped) {
        state.stopReason = 'CANDIDATE_CAP';
        return;
      }
      pageToken = nextPageToken;
    } while (pageToken);
  }
}
