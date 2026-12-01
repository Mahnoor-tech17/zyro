// Chalane ka tareeqa (backend/ folder se):
//   node scripts/testDiscovery.js PK Rawalpindi REAL_ESTATE [pages]
// Sirf Google Places se data laata hai, database mein kuch save nahi karta.
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../models/db.js';
import City from '../models/City.js';
import provider from '../workers/discovery/providers/googlePlaces.js';
import { parseWebsite } from '../utils/domain.js';
import { normalizePhone } from '../utils/phone.js';

const [country, cityName, niche, pagesArg] = process.argv.slice(2);
if (!country || !cityName || !niche) {
  console.log('Use: node scripts/testDiscovery.js <COUNTRY_CODE> <City> <NICHE> [pages]');
  process.exit(1);
}
const cc = country.toUpperCase();
const maxPages = Number(pagesArg) || 3;
const keyword = niche.toLowerCase().replace(/_/g, ' ');

await connectDB();
const city = await City.findOne({ country: cc, name: cityName }).sort({ population: -1 });
if (!city) {
  console.log('Shehar DB mein nahi mila:', cityName);
  await mongoose.disconnect();
  process.exit(1);
}

let all = [];
let token;
for (let i = 0; i < maxPages; i++) {
  const { candidates, nextPageToken } = await provider.search({
    city: { name: city.name, lat: city.lat, lng: city.lng },
    keyword,
    pageToken: token,
  });
  all = all.concat(candidates);
  token = nextPageToken;
  if (!token) break;
}

const rows = all.map((c) => ({
  ...c,
  phoneOk: !!normalizePhone(c.phone, cc),
  websiteOk: !!parseWebsite(c.website).website,
}));
const n = rows.length;
const pct = (x) => (n ? `${x} (${Math.round((x / n) * 100)}%)` : '0');
console.log(`\n${cc} / ${cityName} / "${keyword}"  (Google Places)`);
console.log('Total candidates            :', n);
console.log('Phone wale                  :', pct(rows.filter((r) => r.phoneOk).length));
console.log('Website wale                :', pct(rows.filter((r) => r.websiteOk).length));
console.log('Dono wale                   :', pct(rows.filter((r) => r.phoneOk && r.websiteOk).length));
console.log('Sirf phone (Hot A candidate):', pct(rows.filter((r) => r.phoneOk && !r.websiteOk).length));
console.log('\nPehle 5 namune:');
rows.slice(0, 5).forEach((r) => console.log('-', r.name, '|', r.phone || 'no phone', '|', r.website || 'no website'));

await mongoose.disconnect();