import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  tier: { type: Number, enum: [1, 2, 3], default: 3 },
});

export default mongoose.model('Country', schema);