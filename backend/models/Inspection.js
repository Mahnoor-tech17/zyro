import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  tier: { type: Number, default: 1 },
  siteStatus: String, // OK, DEAD, DOWN, BLOCKED, BLOCKED_SSRF, PARKED, ROBOTS, NO_WEBSITE
  hasWebsite: { type: String, enum: ['YES', 'NO', 'UNKNOWN'] },
  whatsapp: {
    number: String, // E.164
    status: { type: String, enum: ['CONFIRMED', 'PROBABLE', 'NONE'] },
    type: { type: String, enum: ['MANUAL', 'AUTOMATED', 'UNKNOWN'] },
    source: String, // LINK, PLUGIN, TEXT, GOOGLE_PHONE
    sourceUrl: String,
  },
  chatbot: {
    value: { type: String, enum: ['YES', 'NO', 'UNKNOWN'] },
    vendor: String,
  },
  signals: [String],
  needsTier2: Boolean,
  pagesFetched: Number,
  checkedAt: { type: Date, default: Date.now },
});

schema.index({ businessId: 1, checkedAt: -1 });

export default mongoose.model('Inspection', schema);