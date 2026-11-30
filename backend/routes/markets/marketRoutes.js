import { Router } from 'express';
import Country from '../../models/Country.js';

const router = Router();

router.get('/countries', async (req, res) => {
  const countries = await Country.find({}, 'code name tier -_id')
    .sort({ tier: 1, name: 1 })
    .lean();
  res.json(countries);
});

export default router;