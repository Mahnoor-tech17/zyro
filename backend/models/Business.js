import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    source: { type: String, required: true }, // 'geoapify', 'google_places' ...
    placeId: { type: String },
    name: { type: String, required: true },
    canonicalDomain: { type: String }, // www.apex.ae aur apex.ae ek hi ginay jayen
    website: { type: String },
    instagramHandle: { type: String },
    phone: { type: String }, // E.164, jaise +923001234567
    address: { type: String },
    country: { type: String, required: true },
    city: { type: String },
    niche: { type: String, required: true },
    lat: Number,
    lng: Number,
    sourceType: { type: String, enum: ['WEBSITE', 'SOCIAL'], default: 'WEBSITE' },
    firstJobId: { type: mongoose.Schema.Types.ObjectId, ref: 'SearchJob' },
  },
  { timestamps: true }
);

// Dedup: unique sirf tab jab value maujood ho (warna null par duplicate error aata hai)
schema.index(
  { source: 1, placeId: 1 },
  { unique: true, partialFilterExpression: { placeId: { $type: 'string' } } }
);
schema.index(
  { canonicalDomain: 1 },
  { unique: true, partialFilterExpression: { canonicalDomain: { $type: 'string' } } }
);
schema.index(
  { instagramHandle: 1 },
  { unique: true, partialFilterExpression: { instagramHandle: { $type: 'string' } } }
);
schema.index({ phone: 1 }); // phone par dedup code mein hota hai
schema.index({ country: 1, niche: 1 });

export default mongoose.model('Business', schema);