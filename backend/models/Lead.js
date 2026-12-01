import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'SearchJob', required: true },
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
    inspectionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Inspection', required: true },

    hotLead: { type: Boolean, default: false },
    hotType: { type: String, enum: ['A', 'B', null], default: null }, // A: website nahi, B: website hai, sirf automation bechni
    confidence: { type: Number, default: 0 }, // 0.00 se 1.00 (andaza)

    // Export tez ho, isliye zaroori fields ki copy
    name: String,
    niche: String,
    country: String,
    city: String,
    address: String,
    phone: String, // Google ka diya hua number
    website: String,
    hasWebsite: String,
    whatsappNumber: String, // E.164
    whatsappStatus: String, // CONFIRMED / PROBABLE
    whatsappType: String, // MANUAL / AUTOMATED / UNKNOWN
    whatsappSourceUrl: String,
    chatbot: String, // YES / NO / UNKNOWN
    chatbotVendor: String,
    needsTier2: Boolean,

    feedback: { type: String, enum: ['CORRECT', 'WRONG_WHATSAPP', 'WRONG_CHATBOT', 'NOT_RELEVANT', null], default: null },
    exportedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

schema.index({ jobId: 1, businessId: 1 }, { unique: true });
schema.index({ businessId: 1, exportedAt: 1 });

export default mongoose.model('Lead', schema);
