import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  country: { type: String, required: true },
  niche: { type: String, required: true },
  group: { type: String },
  enabled: { type: Boolean, default: true },
});

schema.index({ country: 1, niche: 1 }, { unique: true });

export default mongoose.model('CountryNiche', schema);