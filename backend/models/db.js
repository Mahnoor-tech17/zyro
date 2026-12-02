import mongoose from 'mongoose';

let connecting = null;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return;

  if (!connecting) {
    connecting = mongoose
      .connect(process.env.MONGO_URI)
      .then(() => console.log('MongoDB connect ho gaya'))
      .catch((err) => {
        connecting = null;
        throw err;
      });
  }
  await connecting;
}