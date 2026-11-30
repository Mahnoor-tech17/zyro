import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth } from './authRoutes.js';
import SearchJob from '../models/SearchJob.js';
import CountryNiche from '../models/CountryNiche.js';
import City from '../models/City.js';
import { searchQueue } from '../queue.js';

const router = Router();
router.use(requireAuth); // is file ke saare routes login maangte hain

const DEFAULT_FILTERS = {
  whatsappConfirmedOnly: true,
  onlyWithoutChatbot: false,
  onlyManualWhatsapp: false,
  websiteRequired: false,
  onlyWithoutWebsite: false,
  excludeExported: true,
};

const bodySchema = z.object({
  country: z.string().length(2).transform((s) => s.toUpperCase()),
  niche: z.string().min(1),
  cities: z.array(z.string().min(1)).min(1).max(300),
  leadCount: z.number().int().min(10).max(200).default(50),
  filters: z
    .object({
      whatsappConfirmedOnly: z.boolean().optional(),
      onlyWithoutChatbot: z.boolean().optional(),
      onlyManualWhatsapp: z.boolean().optional(),
      websiteRequired: z.boolean().optional(),
      onlyWithoutWebsite: z.boolean().optional(),
      excludeExported: z.boolean().optional(),
    })
    .optional(),
});

// Job banao
router.post('/', async (req, res) => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.issues });
  }
  const { country, niche, leadCount } = parsed.data;
  const cities = [...new Set(parsed.data.cities)];
  const filters = { ...DEFAULT_FILTERS, ...parsed.data.filters };

  // Dobara bheji hui request: purani job wapas do
  const key = req.get('Idempotency-Key');
  if (key) {
    const existing = await SearchJob.findOne({ idempotencyKey: key });
    if (existing) return res.json(existing);
  }

  // 1. Country + niche allowed hai?
  const allowed = await CountryNiche.exists({ country, niche, enabled: true });
  if (!allowed) return res.status(400).json({ error: 'NICHE_NOT_ALLOWED_FOR_COUNTRY' });

  // 2. Saare shehar isi country ke hain?
  const found = await City.distinct('name', { country, name: { $in: cities } });
  if (found.length !== cities.length) {
    const missing = cities.filter((c) => !found.includes(c));
    return res.status(400).json({ error: 'CITY_NOT_IN_COUNTRY', cities: missing });
  }

  // 3. Do ulte filters ek saath nahi
  if (filters.websiteRequired && filters.onlyWithoutWebsite) {
    return res.status(400).json({ error: 'FILTER_CONFLICT' });
  }

  const job = await SearchJob.create({
    country, niche, cities, leadCount, filters, idempotencyKey: key || undefined,
  });
    await searchQueue.add('search', { jobId: job._id.toString() });
  res.status(201).json(job);
});

// History
router.get('/', async (req, res) => {
  const jobs = await SearchJob.find().sort({ createdAt: -1 }).limit(50).lean();
  res.json(jobs);
});

// Ek job ki detail
router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'INVALID_ID' });
  }
  const job = await SearchJob.findById(req.params.id).lean();
  if (!job) return res.status(404).json({ error: 'NOT_FOUND' });
  res.json(job);
});

export default router;