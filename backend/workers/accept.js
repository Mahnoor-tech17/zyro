// Accept/reject ke qaide. Koi database ya library nahi, isliye aasani se test hote hain.

// Reject ki wajah wapas deta hai, ya null agar lead accept honi chahiye.
export function judge(insp, filters) {
  const f = filters || {};
  const wa = insp.whatsapp || {};

  if (!wa.number) return 'NO_WHATSAPP';
  if (f.whatsappConfirmedOnly && wa.status !== 'CONFIRMED') return 'WHATSAPP_NOT_CONFIRMED';
  if (f.websiteRequired && insp.hasWebsite !== 'YES') return 'NO_WEBSITE';
  if (f.onlyWithoutWebsite && insp.hasWebsite !== 'NO') return 'HAS_WEBSITE';
  // "NO" tab hi hota hai jab check poori ho. UNKNOWN ko NO nahi maante.
  if (f.onlyWithoutChatbot && insp.chatbot?.value !== 'NO') return 'CHATBOT_NOT_ABSENT';
  if (f.onlyManualWhatsapp && wa.type !== 'MANUAL') return 'NOT_MANUAL_WHATSAPP';
  return null;
}

// Hot A: website nahi, WhatsApp number mila, koi automation signal nahi (website + automation dono bech sakte hain)
// Hot B: website hai, WhatsApp manual, website par chatbot nahi (sirf automation bechni hai)
export function hotTypeOf(insp) {
  const wa = insp.whatsapp || {};
  if (!wa.number) return null;
  if (insp.hasWebsite === 'NO' && wa.type !== 'AUTOMATED') return 'A';
  if (insp.hasWebsite === 'YES' && wa.type === 'MANUAL' && insp.chatbot?.value === 'NO') return 'B';
  return null;
}

// Mota andaza (0 se 1): number kahan se mila, aur chatbot ka status kitna pakka hai
export function confidenceOf(insp) {
  const wa = insp.whatsapp || {};
  let c = 0;
  if (wa.status === 'CONFIRMED') c = { LINK: 0.95, PLUGIN: 0.9, TEXT: 0.8 }[wa.source] ?? 0.8;
  else if (wa.status === 'PROBABLE') c = 0.5;
  if (insp.hasWebsite === 'YES' && insp.chatbot?.value === 'UNKNOWN') c -= 0.1;
  return Math.max(0, Math.round(c * 100) / 100);
}
