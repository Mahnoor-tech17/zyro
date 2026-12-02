import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import { connectDB } from './models/db.js';
import authRoutes, { requireAuth } from './routes/authRoutes.js';
import marketRoutes from './routes/markets/marketRoutes.js';
import jobRoutes from './routes/jobRoutes.js';

const app = express();

// Vercel proxy ke peeche rate-limit aur secure cookie sahi chalne ke liye
app.set('trust proxy', 1);

app.use(express.json());
app.use(cookieParser());

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Zyro Backend API is running' });
});

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

// Vercel (serverless) par har request se pehle DB connect hona chahiye
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('DB connect fail:', err.message);
    res.status(500).json({ error: 'DB_CONNECTION_FAILED' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/markets', requireAuth, marketRoutes);
app.use('/api/search-jobs', jobRoutes);

// Local par server chalao, Vercel par nahi
if (!process.env.VERCEL) {
  const port = process.env.PORT || 4000;
  await connectDB();
  app.listen(port, () => {
    console.log(`Server chal gaya: http://localhost:${port}`);
  });
}

// Vercel ke liye zaroori
export default app;