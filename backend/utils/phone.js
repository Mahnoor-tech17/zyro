import { parsePhoneNumberFromString } from 'libphonenumber-js';

// "0300 1234567; 051-1234567" jaisi string se pehla valid number E.164 mein
export function normalizePhone(raw, countryCode) {
  if (!raw || typeof raw !== 'string') return null;
  for (const part of raw.split(/[;,\/]/)) {
    const p = parsePhoneNumberFromString(part.trim(), countryCode);
    if (p && p.isValid()) return p.number; // E.164
  }
  return null;
}