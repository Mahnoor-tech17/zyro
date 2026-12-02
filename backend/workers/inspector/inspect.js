import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import Inspection from '../../models/Inspection.js';
import { fetchSite } from './tier1.js';
import { extractWhatsapp } from './rules/whatsapp.js';
import { matchSignatures, looksJsRendered } from './rules/chatbot.js';

const CACHE_DAYS = 30;

// Google ka phone sirf tab PROBABLE WhatsApp banta hai jab woh mobile number ho
function mobileOnly(phone, country) {
  const p = phone && parsePhoneNumberFromString(phone, country);
  if (!p || !p.isValid()) return null;
  return ['MOBILE', 'FIXED_LINE_OR_MOBILE'].includes(p.getType()) ? p.number : null;
}

// Asli faisla. DB ko nahi chhoota, isliye script se seedha test ho sakta hai.
export async function inspectSite({ website, phone, country }, signatures) {
  const result = {
    tier: 1,
    siteStatus: 'NO_WEBSITE',
    hasWebsite: 'NO', // YES / NO / UNKNOWN
    whatsapp: { number: null, status: 'NONE', type: 'UNKNOWN', source: null, sourceUrl: null },
    chatbot: { value: 'UNKNOWN', vendor: null },
    signals: [],
    needsTier2: false,
    pagesFetched: 0,
  };

  const probable = mobileOnly(phone, country);
  const useProbable = () => {
    if (probable) result.whatsapp = { number: probable, status: 'PROBABLE', type: 'UNKNOWN', source: 'GOOGLE_PHONE', sourceUrl: null };
  };

  if (!website) {
    useProbable();
    return result;
  }

  const site = await fetchSite(website);
  result.siteStatus = site.status;
  result.pagesFetched = site.pages.length;

  // Site check hi nahi ho saki ya website hai hi nahi
  if (site.status !== 'OK') {
    // DEAD/PARKED = website nahi. Baaqi (down, blocked, robots) = UNKNOWN, NO nahi.
    result.hasWebsite = ['DEAD', 'PARKED'].includes(site.status) ? 'NO' : 'UNKNOWN';
    useProbable();
    return result;
  }
  result.hasWebsite = 'YES';

  const wa = extractWhatsapp(site.pages, country);
  const hits = matchSignatures(site.pages, signatures);
  const waAutomated = wa.automationText || hits.some((h) => h.kinds.includes('WHATSAPP_AUTOMATION'));
  const chatbotHits = hits.filter((h) => h.kinds.includes('WEBSITE_CHATBOT'));
  result.signals = hits.map((h) => h.vendor);

  if (wa.numbers.length) {
    const best = wa.numbers[0];
    result.whatsapp = {
      number: best.number,
      status: 'CONFIRMED',
      type: waAutomated ? 'AUTOMATED' : 'MANUAL', // MANUAL = "koi bot signal nahi mila", live test nahi
      source: best.via,
      sourceUrl: best.url,
    };
  } else {
    useProbable();
  }

  if (chatbotHits.length) {
    result.chatbot = { value: 'YES', vendor: chatbotHits[0].vendor };
  } else if (looksJsRendered(site.pages[0].html)) {
    result.chatbot = { value: 'UNKNOWN', vendor: null }; // NO kehna ghalat hoga, Tier 2 chahiye
    result.needsTier2 = true;
  } else {
    result.chatbot = { value: 'NO', vendor: null };
  }
  return result;
}

// Business ko inspect karo aur Inspection save karo. 30 din ke andar ho chuki ho to purani wapas.
export async function inspectBusiness(business, signatures) {
  const since = new Date(Date.now() - CACHE_DAYS * 24 * 3600 * 1000);
  const cached = await Inspection.findOne({ businessId: business._id, checkedAt: { $gte: since } }).sort({ checkedAt: -1 });
  if (cached) return cached;

  const result = await inspectSite(
    { website: business.website, phone: business.phone, country: business.country },
    signatures
  );
  // Purana record kabhi edit nahi hota, har check ka naya record banta hai
  return Inspection.create({ businessId: business._id, ...result, checkedAt: new Date() });
}