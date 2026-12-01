import * as cheerio from 'cheerio';
import robotsParser from 'robots-parser';
import { assertPublicUrl, SsrfError } from '../../utils/ssrf.js';

const UA = process.env.INSPECT_USER_AGENT || 'ZyroLeadFinderBot/1.0';
const REQUEST_TIMEOUT_MS = 15000;
const TOTAL_TIMEOUT_MS = Number(process.env.INSPECT_TIMEOUT_MS) || 45000;
const DELAY_MS = Number(process.env.INSPECT_DELAY_MS) || 2000; // ek domain par 2 second mein 1 request
const MAX_PAGES = 5;
const MAX_BYTES = 1_500_000;

const BLOCK_RE = /just a moment|cf-chl|attention required|captcha|access denied|verify you are human/i;
const PARKED_RE = /this domain (is|may be) for sale|domain (is )?parked|buy this domain|sedoparking|parkingcrew|godaddy\.com\/forsale|hugedomains/i;
const PAGE_LINK_RE = /contact|about|whatsapp|reach|connect|location|support|اتصل|تواصل|من-نحن|عن-ا/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bareHost = (h) => h.replace(/^www\./, '');

// Redirects hum khud follow karte hain, taake har hop par SSRF check ho
async function safeFetch(url) {
  let current = url;
  for (let i = 0; i <= 5; i++) {
    await assertPublicUrl(current);
    const res = await fetch(current, {
      redirect: 'manual',
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'en,ar;q=0.8' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get('location');
      if (!loc) return { res, finalUrl: current };
      current = new URL(loc, current).toString();
      continue;
    }
    return { res, finalUrl: current };
  }
  throw new Error('TOO_MANY_REDIRECTS');
}

async function readText(res) {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
    if (size >= MAX_BYTES) {
      await reader.cancel();
      break;
    }
  }
  return Buffer.concat(chunks).toString('utf8');
}

// Ek page lao aur status batao: OK / BLOCKED / DOWN / PARKED
async function fetchPage(url) {
  const { res, finalUrl } = await safeFetch(url);
  if ([403, 429, 503].includes(res.status)) return { status: 'BLOCKED', url: finalUrl };
  if (res.status >= 400) return { status: 'DOWN', url: finalUrl };
  const html = await readText(res);
  if (html.length < 3000 && BLOCK_RE.test(html)) return { status: 'BLOCKED', url: finalUrl };
  if (PARKED_RE.test(html)) return { status: 'PARKED', url: finalUrl };
  return { status: 'OK', url: finalUrl, html };
}

function errorStatus(err) {
  if (err instanceof SsrfError) return 'BLOCKED_SSRF';
  const code = err.code || err.cause?.code;
  if (err.message === 'DNS_FAIL' && code === 'ENOTFOUND') return 'DEAD'; // domain hai hi nahi
  return 'DOWN'; // timeout, connection refused, certificate wagera
}

async function loadRobots(origin) {
  try {
    const { res } = await safeFetch(`${origin}/robots.txt`);
    if (res.status !== 200) return null; // robots.txt nahi = sab allowed
    return robotsParser(`${origin}/robots.txt`, await readText(res));
  } catch {
    return null;
  }
}

// Website ke homepage + contact/about jaise 4 pages tak lata hai.
// Return: { status, pages: [{url, html}] }. status: OK, DEAD, DOWN, BLOCKED, BLOCKED_SSRF, PARKED, ROBOTS
export async function fetchSite(website) {
  const started = Date.now();
  const overTime = () => Date.now() - started > TOTAL_TIMEOUT_MS;

  let origin;
  try {
    origin = new URL(website).origin;
  } catch {
    return { status: 'DOWN', pages: [] };
  }

  try {
    const robots = await loadRobots(origin);
    const allowed = (u) => !robots || robots.isAllowed(u, UA) !== false;

    if (!allowed(website)) return { status: 'ROBOTS', pages: [] };

    const home = await fetchPage(website);
    if (home.status !== 'OK') return { status: home.status, pages: [] };
    const pages = [{ url: home.url, html: home.html }];

    // Homepage se contact/about jaise links nikalo (sirf usi site ke)
    const $ = cheerio.load(home.html);
    const host = bareHost(new URL(home.url).hostname);
    const seen = new Set([home.url]);
    const links = [];
    $('a[href]').each((_, el) => {
      try {
        const u = new URL($(el).attr('href'), home.url);
        u.hash = '';
        if (bareHost(u.hostname) !== host || !/^https?:$/.test(u.protocol)) return;
        const label = `${u.pathname} ${$(el).text()}`;
        if (!PAGE_LINK_RE.test(label) || seen.has(u.toString())) return;
        seen.add(u.toString());
        links.push(u.toString());
      } catch {}
    });

    for (const link of links.slice(0, MAX_PAGES - 1)) {
      if (overTime() || !allowed(link)) continue;
      await sleep(DELAY_MS);
      try {
        const p = await fetchPage(link);
        if (p.status === 'OK') pages.push({ url: p.url, html: p.html });
      } catch {} // doosre pages fail hon to homepage ka result kaafi hai
    }
    return { status: 'OK', pages };
  } catch (err) {
    return { status: errorStatus(err), pages: [] };
  }
}