import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import { connectDB } from './models/db.js';
import authRoutes, { requireAuth } from './routes/authRoutes.js';
import marketRoutes from './routes/markets/marketRoutes.js';
import jobRoutes from './routes/jobRoutes.js';

const app = express();

// Production mein Vercel/Render jaise proxy ke peeche chalte hain.
// Is ke baghair login rate limit sahi user ko pehchan nahi pata.
app.set('trust proxy', 1);

app.use(express.json());
app.use(cookieParser());

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRoutes);
app.use('/api/markets', requireAuth, marketRoutes);
app.use('/api/search-jobs', jobRoutes);

const port = process.env.PORT || 4000;

await connectDB();

app.listen(port, () => {
  console.log(`Server chal gaya: http://localhost:${port}`);
});

// Sirf ek server par deploy karna ho to RUN_WORKER=1 lagayein: worker isi process mein chalega.
// Local par ya alag worker ke saath ye lagane ki zaroorat nahi.
if (process.env.RUN_WORKER === '1') {
  await import('./worker.js');
}