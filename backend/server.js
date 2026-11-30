import 'dotenv/config';
import express from 'express';
import { connectDB } from './models/db.js';
import marketRoutes from './routes/markets/marketRoutes.js';

const app = express();

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/markets', marketRoutes);

const port = process.env.PORT || 4000;

await connectDB();

app.listen(port, () => {
  console.log(`Server chal gaya: http://localhost:${port}`);
});