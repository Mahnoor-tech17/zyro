import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  vendor: { type: String, required: true, unique: true },
  // WEBSITE_CHATBOT = website par chat widget, WHATSAPP_AUTOMATION = WhatsApp bot/automation platform
  kinds: { type: [String], enum: ['WEBSITE_CHATBOT', 'WHATSAPP_AUTOMATION'], required: true },
  patterns: { type: [String], required: true }, // HTML/script mein dhoondne wale tukre
  enabled: { type: Boolean, default: true },
});

export default mongoose.model('ChatbotSignature', schema);