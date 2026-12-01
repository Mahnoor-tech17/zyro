// backend/ se chalayen:
//   node scripts/testInspect.js https://example.com AE
//   node scripts/testInspect.js https://example.com PK +923001234567   (3rd: Google ka phone, optional)
// Database nahi chahiye. Signatures seedha signatures.json se parhta hai.
import 'dotenv/config';
import fs from 'fs';
import { inspectSite } from '../workers/inspector/inspect.js';

const [website, country = 'AE', phone] = process.argv.slice(2);
if (!website) {
  console.log('Use: node scripts/testInspect.js <website-url> [COUNTRY_CODE] [google-phone]');
  process.exit(1);
}
const signatures = JSON.parse(fs.readFileSync(new URL('./data/signatures.json', import.meta.url), 'utf8'));

console.log('Inspect ho rahi hai (kuch second lag sakte hain)...');
const result = await inspectSite({ website, phone, country: country.toUpperCase() }, signatures);
console.log(JSON.stringify(result, null, 2));
