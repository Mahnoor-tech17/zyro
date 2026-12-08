import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { http } from '../../lib/http.js';
import Button from '../ui/Button.jsx';
import { inputCls } from '../ui/styles.js';

export default function CityPicker({ country, value, onChange }) {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const { data, isFetching } = useQuery({
    queryKey: ['cities', country, debounced],
    queryFn: () =>
      http.get(`/markets/countries/${country}/cities`, { params: { q: debounced, limit: 100 } }).then((r) => r.data),
    enabled: !!country,
  });

  // Ek naam ek hi baar (kuch shehar ek naam se kai baar aate hain)
  const shown = [...new Map((data || []).map((c) => [c.name, c])).values()];
  const selected = new Set(value);

  function toggle(name) {
    onChange(selected.has(name) ? value.filter((n) => n !== name) : [...value, name]);
  }
  function selectShown() {
    onChange([...new Set([...value, ...shown.map((c) => c.name)])]);
  }

  if (!country) {
    return <p className="text-sm text-muted">Choose a country first, then pick its cities.</p>;
  }

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search cities"
          aria-label="Search cities"
          className={inputCls}
        />
        <Button variant="secondary" onClick={selectShown} disabled={!shown.length} className="shrink-0">
          Select all shown
        </Button>
      </div>

      {value.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {value.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => toggle(name)}
              aria-label={`Remove ${name}`}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 text-sm font-medium text-accent hover:border-accent"
            >
              {name}
              <X size={14} />
            </button>
          ))}
          <button type="button" onClick={() => onChange([])} className="px-2 text-sm text-muted hover:text-ink">
            Clear all
          </button>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-sm text-muted">
        <span>{value.length} selected</span>
        {isFetching && <span>Searching…</span>}
      </div>

      <ul className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-line bg-canvas">
        {shown.map((c) => (
          <li key={c.name} className="border-b border-line last:border-b-0">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 text-sm hover:bg-raised">
              <input
                type="checkbox"
                checked={selected.has(c.name)}
                onChange={() => toggle(c.name)}
                className="size-4 accent-accent"
              />
              {c.name}
            </label>
          </li>
        ))}
        {!isFetching && shown.length === 0 && (
          <li className="px-3 py-4 text-sm text-muted">No city matches “{debounced}”.</li>
        )}
      </ul>

      {value.length >= 100 && (
        <p className="mt-3 text-sm text-warn">With 100 or more cities the search can run long and cost more.</p>
      )}
    </div>
  );
}