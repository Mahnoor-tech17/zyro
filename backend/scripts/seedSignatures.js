// backend/ se chalayen:  node scripts/seedSignatures.js
// signatures.json ko database (chatbotsignatures collection) mein daalta hai. Dobara chalane se update ho jati hain.
import 'dotenv/config';
import fs from 'fs';
import mongoose from 'mongoose';
import { connectDB } from '../models/db.js';
import ChatbotSignature from '../models/ChatbotSignature.js';

const list = JSON.parse(fs.readFileSync(new URL('./data/signatures.json', import.meta.url), 'utf8'));

await connectDB();
await ChatbotSignature.bulkWrite(
  list.map((s) => ({
    updateOne: { filter: { vendor: s.vendor }, update: { $set: { kinds: s.kinds, patterns: s.patterns } }, upsert: true },
  }))
);
console.log('Signatures load huin:', list.length);
await mongoose.disconnect();