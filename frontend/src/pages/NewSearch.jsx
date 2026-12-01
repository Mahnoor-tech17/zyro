import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { http, errorCode } from '../lib/http.js';
import { humanNiche } from '../lib/format.js';
import Button from '../components/ui/Button.jsx';
import CityPicker from '../components/search/CityPicker.jsx';
import FilterToggles, { DEFAULT_FILTERS } from '../components/search/FilterToggles.jsx';
import { cardCls, inputCls, labelCls } from '../components/ui/styles.js';

const TIER_LABEL = { 1: 'Focus markets', 2: 'Strong WhatsApp markets', 3: 'Other countries' };

const API_ERRORS = {
  NICHE_NOT_ALLOWED_FOR_COUNTRY: 'This niche is not available for the chosen country.',
  CITY_NOT_IN_COUNTRY: 'Some selected cities do not belong to this country.',
  FILTER_CONFLICT: '“Website required” and “Only businesses without a website” cannot both be on.',
  VALIDATION_ERROR: 'Some fields are not valid. Check the form and try again.',
  NETWORK: 'Cannot reach the server. Check that the backend is running.',
};

const newKey = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

export default function NewSearch() {
  const nav = useNavigate();
  const [country, setCountry] = useState('');
  const [niche, setNiche] = useState('');
  const [cities, setCities] = useState([]);
  const [leadCount, setLeadCount] = useState(50);
  const [countText, setCountText] = useState('50'); // number box mein likhte waqt beech ki value rukne na paye
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [problems, setProblems] = useState([]);

  const countriesQ = useQuery({
    queryKey: ['countries'],
    queryFn: () => http.get('/markets/countries').then((r) => r.data),
    staleTime: Infinity,
  });
  const nichesQ = useQuery({
    queryKey: ['niches', country],
    queryFn: () => http.get(`/markets/countries/${country}/niches`).then((r) => r.data),
    enabled: !!country,
  });

  const create = useMutation({
    mutationFn: (body) =>
      http.post('/search-jobs', body, { headers: { 'Idempotency-Key': newKey() } }).then((r) => r.data),
    onSuccess: (job) => {
      toast.success('Search started');
      nav(`/jobs/${job._id}`);
    },
    onError: (err) => toast.error(API_ERRORS[errorCode(err)] || 'Could not start the search.'),
  });

  function pickCountry(code) {
    setCountry(code);
    setNiche('');
    setCities([]);
  }

  function setCount(raw) {
    const n = Math.min(200, Math.max(10, Math.round(Number(raw)) || 10));
    setLeadCount(n);
    setCountText(String(n));
    return n;
  }

  function typeCount(raw) {
    setCountText(raw);
    const n = Number(raw);
    if (Number.isInteger(n) && n >= 10 && n <= 200) setLeadCount(n);
  }

  function submit(e) {
    e.preventDefault();
    const found = [];
    if (!country) found.push('Choose a country.');
    if (!niche) found.push('Choose a niche.');
    if (cities.length === 0) found.push('Select at least one city.');
    if (cities.length > 300) found.push('Select at most 300 cities.');
    setProblems(found);
    if (found.length) return;
    create.mutate({ country, niche, cities, leadCount: setCount(countText), filters });
  }

  const tiers = [1, 2, 3].map((t) => ({
    tier: t,
    items: (countriesQ.data || []).filter((c) => c.tier === t),
  }));
  const countryName = (countriesQ.data || []).find((c) => c.code === country)?.name;
  // Google ek shehar ke liye ek query mein kam se kam ~60 businesses deta hai
  const maybeShort = cities.length > 0 && cities.length * 60 < leadCount * 4;

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight">New search</h1>
      <p className="mt-1 text-muted">Pick a market and we will look for businesses that publish a WhatsApp number.</p>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className={cardCls}>
            <h2 className="font-display text-lg font-medium">Market</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="country" className={labelCls}>Country</label>
                <select
                  id="country"
                  value={country}
                  onChange={(e) => pickCountry(e.target.value)}
                  className={inputCls}
                >
                  <option value="">Select a country</option>
                  {tiers.map(
                    ({ tier, items }) =>
                      items.length > 0 && (
                        <optgroup key={tier} label={TIER_LABEL[tier]}>
                          {items.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.name}
                            </option>
                          ))}
                        </optgroup>
                      )
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="niche" className={labelCls}>Niche</label>
                <select
                  id="niche"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  disabled={!country}
                  className={`${inputCls} disabled:opacity-50`}
                >
                  <option value="">{country ? 'Select a niche' : 'Choose a country first'}</option>
                  {(nichesQ.data || []).map((g) => (
                    <optgroup key={g.group} label={g.group}>
                      {g.niches.map((n) => (
                        <option key={n} value={n}>
                          {humanNiche(n)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className={cardCls}>
            <h2 className="font-display text-lg font-medium">Cities</h2>
            <p className="mt-1 mb-4 text-sm text-muted">
              Each city gives at most about 60 businesses, so more cities mean more chances to reach your lead count.
            </p>
            <CityPicker country={country} value={cities} onChange={setCities} />
          </section>

          <section className={cardCls}>
            <h2 className="font-display text-lg font-medium">Lead count</h2>
            <div className="mt-4 flex items-center gap-4">
              <input
                type="range"
                min={10}
                max={200}
                step={5}
                value={leadCount}
                onChange={(e) => setCount(e.target.value)}
                aria-label="Lead count"
                className="h-11 flex-1 accent-accent"
              />
              <input
                type="number"
                min={10}
                max={200}
                value={countText}
                onChange={(e) => typeCount(e.target.value)}
                onBlur={() => setCount(countText)}
                aria-label="Lead count number"
                className={`${inputCls} w-24 font-mono`}
              />
            </div>
          </section>

          <section className={cardCls}>
            <h2 className="mb-4 font-display text-lg font-medium">Filters</h2>
            <FilterToggles value={filters} onChange={setFilters} />
          </section>
        </div>

        <aside className="self-start lg:sticky lg:top-8">
          <div className={cardCls}>
            <h2 className="font-display text-lg font-medium">Summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Country</dt>
                <dd>{countryName || '—'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Niche</dt>
                <dd>{niche ? humanNiche(niche) : '—'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Cities</dt>
                <dd className="font-mono">{cities.length}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Leads wanted</dt>
                <dd className="font-mono">{leadCount}</dd>
              </div>
            </dl>

            {maybeShort && (
              <p className="mt-4 text-sm text-warn">
                These cities may not hold enough businesses. You might get fewer than {leadCount} leads.
              </p>
            )}
            {problems.length > 0 && (
              <ul role="alert" className="mt-4 space-y-1 text-sm text-danger">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}

            <Button type="submit" className="mt-5 w-full" disabled={create.isPending}>
              {create.isPending ? 'Starting…' : 'Start search'}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
