import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import { connectDB } from './models/db.js';
import authRoutes, { requireAuth } from './routes/authRoutes.js';
import marketRoutes from './routes/markets/marketRoutes.js';
import jobRoutes from './routes/jobRoutes.js';

const app = express();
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