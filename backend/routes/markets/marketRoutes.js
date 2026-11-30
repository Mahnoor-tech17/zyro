import { Router } from 'express';
import Country from '../../models/Country.js';
import CountryNiche from '../../models/CountryNiche.js';
import City from '../../models/City.js';

const router = Router();

// 1. Saari countries (tier ke order mein)
router.get('/countries', async (req, res) => {
  const countries = await Country.find({}, 'code name tier -_id')
    .sort({ tier: 1, name: 1 })
    .lean();
  res.json(countries);
});

// 2. Kisi country ki niches (groups ke saath)
router.get('/countries/:code/niches', async (req, res) => {
  const code = req.params.code.toUpperCase();

  const rows = await CountryNiche.find(
    { country: code, enabled: true },
    'niche group -_id'
  ).lean();

  const groups = {};
  for (const { niche, group } of rows) {
    if (!groups[group]) groups[group] = [];
    groups[group].push(niche);
  }

  res.json(
    Object.keys(groups)
      .sort()
      .map((group) => ({ group, niches: groups[group].sort() }))
  );
});

// 3. Kisi country ke shehar (search ke saath)
router.get('/countries/:code/cities', async (req, res) => {
  const code = req.params.code.toUpperCase();
  const q = (req.query.q || '').trim();
  const limit = Math.min(Number(req.query.limit) || 50, 200);

  const filter = { country: code };
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = { $regex: '^' + safe, $options: 'i' };
  }

  const cities = await City.find(filter, 'name admin1 population -_id')
    .sort({ population: -1 })
    .limit(limit)
    .lean();

  res.json(cities);
});

export default router;