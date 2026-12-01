import { getDomain } from 'tldts';

// In sites ko business ki apni website nahi ginte
const SOCIAL = new Set([
  'facebook.com', 'instagram.com', 'linktr.ee', 'wa.me', 'whatsapp.com',
  'tiktok.com', 'youtube.com', 'x.com', 'twitter.com', 'linkedin.com',
  'google.com', 'goo.gl',
]);

export function normalizeUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s) return null;
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

// { website, canonicalDomain, instagramHandle } wapas deta hai
export function parseWebsite(raw) {
  const empty = { website: null, canonicalDomain: null, instagramHandle: null };
  const url = normalizeUrl(raw);
  if (!url) return empty;

  const domain = getDomain(url); // www.apex.ae -> apex.ae
  if (!domain) return empty;

  if (domain === 'instagram.com') {
    let handle = null;
    try {
      handle = new URL(url).pathname.split('/').filter(Boolean)[0];
    } catch {}
    return { ...empty, instagramHandle: handle ? handle.toLowerCase() : null };
  }
  if (SOCIAL.has(domain)) return empty;
  return { website: url, canonicalDomain: domain.toLowerCase(), instagramHandle: null };
}