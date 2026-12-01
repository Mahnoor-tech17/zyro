import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { http } from '../lib/http.js';
import {
  REJECT_LABEL,
  STATUS_LABEL,
  STATUS_TONE,
  STOP_LABEL,
  formatDate,
  formatUsd,
  humanNiche,
  isActive,
} from '../lib/format.js';
import Badge from '../components/ui/Badge.jsx';
import { cardCls } from '../components/ui/styles.js';

function Stat({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 font-mono text-xl">{value}</dd>
    </div>
  );
}

export default function Results() {
  const { id } = useParams();

  const jobQ = useQuery({
    queryKey: ['job', id],
    queryFn: () => http.get(`/search-jobs/${id}`).then((r) => r.data),
    // Job chal rahi ho to har 2 second mein taaza karo
    refetchInterval: (query) => (isActive(query.state.data?.status) ? 2000 : false),
  });
  const countriesQ = useQuery({
    queryKey: ['countries'],
    queryFn: () => http.get('/markets/countries').then((r) => r.data),
    staleTime: Infinity,
  });

  if (jobQ.isLoading) return <p className="text-muted">Loading search…</p>;
  if (jobQ.isError || !jobQ.data) {
    return (
      <div>
        <p className="text-danger">This search could not be loaded.</p>
        <Link to="/history" className="mt-2 inline-block text-sm text-muted hover:text-ink">
          Back to history
        </Link>
      </div>
    );
  }

  const job = jobQ.data;
  const countryName = (countriesQ.data || []).find((c) => c.code === job.country)?.name || job.country;
  const pct = Math.min(100, Math.round((job.acceptedCount / job.leadCount) * 100));
  const rejections = Object.entries(job.rejections || {}).sort((a, b) => b[1] - a[1]);
  const maxReject = rejections.length ? rejections[0][1] : 1;

  return (
    <div>
      <Link to="/history" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} />
        History
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight">
          {humanNiche(job.niche)} in {countryName}
        </h1>
        <Badge tone={STATUS_TONE[job.status]}>{STATUS_LABEL[job.status]}</Badge>
      </div>
      <p className="mt-1 text-sm text-muted">
        {job.cities.length} {job.cities.length === 1 ? 'city' : 'cities'}, started {formatDate(job.createdAt)}
      </p>

      {/* Yield meter: is page ki sab se zaroori cheez */}
      <section className={`${cardCls} mt-6`}>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-5xl font-bold tracking-tight">{job.acceptedCount}</span>
          <span className="text-lg text-muted">
            of <span className="font-mono">{job.leadCount}</span> leads found
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={job.leadCount}
          aria-valuenow={job.acceptedCount}
          aria-label="Leads found"
          className="mt-4 h-2.5 overflow-hidden rounded-full bg-raised"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-700 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
        {job.status === 'QUEUED' && <p className="mt-3 text-sm text-muted">Waiting for the worker to pick this up.</p>}
        {job.status === 'RUNNING' && <p className="mt-3 text-sm text-muted">Checking websites for WhatsApp numbers…</p>}

        <dl className="mt-6 grid grid-cols-2 gap-5 border-t border-line pt-5 sm:grid-cols-3">
          <Stat label="Businesses found" value={job.candidatesSeen} />
          <Stat label="Websites checked" value={job.inspectedCount || 0} />
          <Stat label="Search cost (est.)" value={formatUsd(job.costUsd)} />
        </dl>
      </section>

      {job.status === 'FAILED' && (
        <section className={`${cardCls} mt-6 border-danger/40`}>
          <h2 className="font-display text-lg font-medium">The search failed</h2>
          <p className="mt-2 font-mono text-sm break-words text-danger">{job.shortfall || 'Unknown error'}</p>
        </section>
      )}

      {job.status === 'PARTIAL' && (
        <section className={`${cardCls} mt-6 border-warn/40`}>
          <h2 className="font-display text-lg font-medium">
            Found {job.acceptedCount} of {job.leadCount}
          </h2>
          <p className="mt-2 text-sm text-muted">{STOP_LABEL[job.stopReason] || 'The search ended early.'}</p>
        </section>
      )}

      {rejections.length > 0 && !isActive(job.status) && (
        <section className={`${cardCls} mt-6`}>
          <h2 className="font-display text-lg font-medium">Why other businesses were skipped</h2>
          <ul className="mt-4 space-y-3">
            {rejections.map(([code, n]) => (
              <li key={code}>
                <div className="flex justify-between gap-4 text-sm">
                  <span>{REJECT_LABEL[code] || code}</span>
                  <span className="font-mono text-muted">{n}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised">
                  <div className="h-full rounded-full bg-muted" style={{ width: `${(n / maxReject) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${cardCls} mt-6`}>
        <h2 className="font-display text-lg font-medium">Leads</h2>
        <p className="mt-2 text-sm text-muted">
          The leads table, filters and CSV/XLSX export will appear here once the leads API is connected.
        </p>
      </section>
    </div>
  );
}
