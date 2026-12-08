import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    country: { type: String, required: true },
    niche: { type: String, required: true },
    cities: { type: [String], required: true },
    leadCount: { type: Number, required: true },
    filters: { type: Object, default: {} },
    status: {
      type: String,
      enum: ['QUEUED', 'RUNNING', 'COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED'],
      default: 'QUEUED',
    },
    acceptedCount: { type: Number, default: 0 },
    candidatesSeen: { type: Number, default: 0 },
    inspectedCount: { type: Number, default: 0 },
    rejections: { type: Object, default: {} }, // wajah -> kitni, jaise { NO_WHATSAPP: 12 }
    stopReason: { type: String, default: '' }, // EXHAUSTED, REQUEST_CAP, CANDIDATE_CAP
    shortfall: { type: String, default: '' },
    costUsd: { type: Number, default: 0 },
    idempotencyKey: { type: String },
    // Hisson mein chalane ke liye: kahan tak pohanche
    cityIndex: { type: Number, default: 0 },
    pageToken: { type: String, default: '' },
    requests: { type: Number, default: 0 },
    pending: { type: [String], default: [] },
    seenIds: { type: [String], default: [] },
    lockedUntil: { type: Date, default: null },
  },
  { timestamps: true }
);

// Ek hi request do baar bheji jaye to ek hi job bane
schema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export default mongoose.model('SearchJob', schema);