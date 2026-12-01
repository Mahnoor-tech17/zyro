import * as cheerio from 'cheerio';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { normalizePhone } from '../../../utils/phone.js';

// wa.me/9715..., api.whatsapp.com/send?phone=..., whatsapp://send?phone=...
const LINK_RES = [
  /wa\.me\/\+?(\d{7,15})/gi,
  /(?:api|web)\.whatsapp\.com\/send\/?\?[^"'\s>]*?phone=\+?(\d{7,15})/gi,
  /whatsapp:\/\/send\?[^"'\s>]*?phone=\+?(\d{7,15})/gi,
];
const PHONE_RE = /\+?\d[\d\s().-]{6,18}\d/g;
const WA_WORD_RE = /whatsapp|واتساب|واتس اب/gi;
const AUTOMATION_TEXT_RE = /whatsapp\s*(chat\s*bot|chatbot|bot|automation)|24\/7\s*(whatsapp\s*)?bot/i;

const digitsToE164 = (d) => {
  const p = parsePhoneNumberFromString(`+${d}`);
  return p && p.isValid() ? p.number : null;
};

// Pages ke HTML se WhatsApp numbers nikalo. Priority: LINK > PLUGIN > TEXT.
export function extractWhatsapp(pages, country) {
  const found = []; // { number, via, url }
  let mention = false;
  let automationText = false;

  const add = (number, via, url) => {
    if (number && !found.some((f) => f.number === number)) found.push({ number, via, url });
  };

  for (const { url, html } of pages) {
    // 1. Links (HTML mein kahin bhi, JS ke andar bhi)
    for (const re of LINK_RES) {
      for (const m of html.matchAll(re)) add(digitsToE164(m[1]), 'LINK', url);
    }
    if (/wa\.me\/message\//i.test(html)) mention = true; // link hai, number nahi

    // 2. Joinchat plugin ki config
    if (/joinchat/i.test(html)) {
      const m = html.match(/"telephone"\s*:\s*"([^"]+)"/);
      if (m) {
        const raw = m[1];
        add(raw.startsWith('+') ? normalizePhone(raw, country) : digitsToE164(raw.replace(/\D/g, '')) || normalizePhone(raw, country), 'PLUGIN', url);
      }
    }

    // 3. Page text: "WhatsApp" lafz ke 60 characters ke andar number
    const $ = cheerio.load(html);
    $('script, style, noscript').remove();
    const text = $('body').text().replace(/\s+/g, ' ');
    if (AUTOMATION_TEXT_RE.test(text)) automationText = true;
    for (const w of text.matchAll(WA_WORD_RE)) {
      mention = true;
      const around = text.slice(Math.max(0, w.index - 60), w.index + w[0].length + 60);
      for (const n of around.match(PHONE_RE) || []) add(normalizePhone(n, country), 'TEXT', url);
    }
  }

  const rank = { LINK: 0, PLUGIN: 1, TEXT: 2 };
  found.sort((a, b) => rank[a.via] - rank[b.via]);
  return { numbers: found, mention: mention || found.length > 0, automationText };
}