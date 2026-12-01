import * as cheerio from 'cheerio';

// signatures: DB se aati list: [{ vendor, kinds: [...], patterns: [...] }]
export function matchSignatures(pages, signatures) {
  const html = pages.map((p) => p.html).join('\n').toLowerCase();
  return signatures
    .filter((s) => s.patterns.some((p) => html.includes(p.toLowerCase())))
    .map((s) => ({ vendor: s.vendor, kinds: s.kinds }));
}

// Kya homepage JavaScript se banta hai? Aisi site mein Tier 1 "NO" nahi keh sakta,
// kyunke chat widget baad mein load ho sakta hai (Tier 2 / Playwright chahiye).
export function looksJsRendered(html) {
  const $ = cheerio.load(html);
  const hasTagManager = /googletagmanager\.com\/gtm\.js/i.test(html);
  $('script, style, noscript').remove();
  const textLength = $('body').text().replace(/\s+/g, ' ').trim().length;
  const emptyRoot = $('#root:empty, #__next:empty, #app:empty').length > 0;
  return hasTagManager || textLength < 300 || emptyRoot;
}