import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth } from './authRoutes.js';
import SearchJob from '../models/SearchJob.js';
import Lead from '../models/Lead.js';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import CountryNiche from '../models/CountryNiche.js';
import City from '../models/City.js';
import { runStep } from '../workers/orchestrator.js';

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
  res.status(201).json(job);
});

// Job ka agla hissa chalao (frontend baar baar bulata hai)
router.post('/:id/run', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'INVALID_ID' });
  }
  await runStep(req.params.id);
  res.json({ ok: true });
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

// Job aur us ki leads hata do. Queue mein ya chalti hui job nahi hat sakti.
router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'INVALID_ID' });
  }
  const job = await SearchJob.findById(req.params.id, 'status').lean();
  if (!job) return res.status(404).json({ error: 'NOT_FOUND' });
  if (job.status === 'QUEUED' || job.status === 'RUNNING') {
    return res.status(409).json({ error: 'JOB_ACTIVE' });
  }
  await Lead.deleteMany({ jobId: req.params.id });
  await SearchJob.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
});

// ---- Leads aur CSV export ----

// Ek job ki leads (JSON)
router.get('/:id/leads', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'INVALID_ID' });
  }
  const leads = await Lead.find({ jobId: req.params.id }).sort({ hotLead: -1, createdAt: 1 }).lean();
  res.json(leads);
});

// CSV mein formula injection se bachao: =, +, -, @ se shuru hone wali text ke aage ' lagao.
// Sirf saaf phone number (digits, +, space, -) ko chhoot di jati hai.
const PHONE_SAFE = /^\+?\d[\d\s-]{5,}$/;
function csvCell(value) {
  let v = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(v) && !PHONE_SAFE.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
}

function prettyPhone(e164) {
  if (!e164) return '';
  const p = parsePhoneNumberFromString(e164);
  return p ? p.formatInternational() : e164;
}

const CSV_COLUMNS = [
  ['Name', (l) => l.name],
  ['City', (l) => l.city],
  ['Country', (l) => l.country],
  ['Niche', (l) => l.niche],
  ['WhatsApp number', (l) => prettyPhone(l.whatsappNumber)],
  ['WhatsApp link', (l) => (l.whatsappNumber ? `https://wa.me/${l.whatsappNumber.replace(/\D/g, '')}` : '')],
  ['WhatsApp status', (l) => l.whatsappStatus],
  ['WhatsApp type', (l) => l.whatsappType],
  ['Chatbot', (l) => l.chatbot],
  ['Chatbot vendor', (l) => l.chatbotVendor],
  ['Website', (l) => l.website],
  ['Has website', (l) => l.hasWebsite],
  ['Google phone', (l) => l.phone],
  ['Address', (l) => l.address],
  ['Hot lead', (l) => (l.hotType ? `Hot ${l.hotType}` : '')],
  ['Confidence', (l) => l.confidence],
  ['WhatsApp source URL', (l) => l.whatsappSourceUrl],
];

// CSV download. Pehli dafa export hone par exportedAt lag jata hai ("Exclude exported" filter ke liye).
router.get('/:id/export.csv', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'INVALID_ID' });
  }
  const job = await SearchJob.findById(req.params.id, 'country niche').lean();
  if (!job) return res.status(404).json({ error: 'NOT_FOUND' });

  const leads = await Lead.find({ jobId: req.params.id }).sort({ hotLead: -1, createdAt: 1 }).lean();

  const lines = [CSV_COLUMNS.map(([h]) => csvCell(h)).join(',')];
  for (const l of leads) lines.push(CSV_COLUMNS.map(([, get]) => csvCell(get(l))).join(','));

  await Lead.updateMany({ jobId: req.params.id, exportedAt: null }, { exportedAt: new Date() });

  const filename = `zyro-${job.country}-${job.niche}-${req.params.id.slice(-6)}.csv`.toLowerCase();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  // BOM: Excel mein Arabic/Urdu naam sahi dikhein
  res.send('\ufeff' + lines.join('\r\n') + '\r\n');
});

export default router;