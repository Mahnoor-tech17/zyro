import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  name: String,
  country: String,
  admin1: String,
  lat: Number,
  lng: Number,
  population: Number,
});

schema.index({ country: 1, name: 1 });

export default mongoose.model('City', schema);