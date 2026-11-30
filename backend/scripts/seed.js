import 'dotenv/config';
import fs from 'fs';
import readline from 'readline';
import mongoose from 'mongoose';
import { connectDB } from '../models/db.js';
import Country from '../models/Country.js';
import City from '../models/City.js';
import CountryNiche from '../models/CountryNiche.js';

const TIER1 = ['AE', 'SA', 'QA', 'KW', 'BH', 'PK', 'IN', 'BD', 'GB', 'US'];
const TIER2 = [
  'LK', 'NP', 'OM', 'JO', 'EG', 'MA', 'TR', 'NG', 'KE', 'ZA', 'ID',
  'MY', 'SG', 'BR', 'MX', 'AR', 'CO', 'ES', 'IT', 'DE', 'NL',
];

const dataFile = (name) => new URL(`./data/${name}`, import.meta.url);
const niches = JSON.parse(fs.readFileSync(dataFile('countryNiches.json')));

await connectDB();

// Part 1: countries
const countryOps = fs
  .readFileSync(dataFile('countryInfo.txt'), 'utf8')
  .split('\n')
  .filter((l) => l.trim() && !l.startsWith('#'))
  .map((line) => {
    const c = line.split('\t');
    const code = c[0];
    const tier = TIER1.includes(code) ? 1 : TIER2.includes(code) ? 2 : 3;
    return {
      updateOne: {
        filter: { code },
        update: { $set: { name: c[4], tier } },
        upsert: true,
      },
    };
  });
await Country.bulkWrite(countryOps);
console.log('Countries load huin:', countryOps.length);

// Part 2: cities
await City.deleteMany({});
const rl = readline.createInterface({
  input: fs.createReadStream(dataFile('cities15000.txt')),
});
let batch = [];
let total = 0;
for await (const line of rl) {
  const c = line.split('\t');
  if (c.length < 15) continue;
  batch.push({
    name: c[1],
    country: c[8],
    admin1: c[10],
    lat: Number(c[4]),
    lng: Number(c[5]),
    population: Number(c[14]),
  });
  if (batch.length >= 1000) {
    await City.insertMany(batch);
    total += batch.length;
    batch = [];
  }
}
if (batch.length) {
  await City.insertMany(batch);
  total += batch.length;
}
console.log('Cities load huin:', total);

// Part 3: country x niche matrix
const matrixOps = [];
for (const { code } of await Country.find({}, 'code')) {
  for (const { niche, group, enabled } of niches) {
    matrixOps.push({
      updateOne: {
        filter: { country: code, niche },
        update: { $set: { group, enabled } },
        upsert: true,
      },
    });
  }
}
for (let i = 0; i < matrixOps.length; i += 5000) {
  await CountryNiche.bulkWrite(matrixOps.slice(i, i + 5000));
}
console.log('Matrix records:', matrixOps.length);

await mongoose.disconnect();