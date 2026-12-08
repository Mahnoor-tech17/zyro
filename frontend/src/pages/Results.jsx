import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download } from 'lucide-react';
import { http } from '../lib/http.js';
import {
  REJECT_LABEL,
  STATUS_LABEL,
  STATUS_TONE,
  STOP_LABEL,
  formatDate,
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

const WA_TONE = { CONFIRMED: 'ok', PROBABLE: 'warn' };
const YESNO_TONE = { YES: 'danger', NO: 'ok', UNKNOWN: 'neutral' };

function siteLabel(url) {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function LeadsTable({ leads }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="text-muted">
          <tr className="border-b border-line">
            <th className="py-2 pr-4 font-medium">Business</th>
            <th className="py-2 pr-4 font-medium">WhatsApp</th>
            <th className="py-2 pr-4 font-medium">Type</th>
            <th className="py-2 pr-4 font-medium">Chatbot</th>
            <th className="py-2 font-medium">Website</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((l) => (
            <tr key={l._id} className="border-b border-line/60 align-top transition-colors hover:bg-accent-soft/50">
              <td className="py-3 pr-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{l.name}</span>
                  {l.hotType && <Badge tone="accent">Hot {l.hotType}</Badge>}
                </div>
                <div className="text-muted">{l.city}</div>
              </td>
              <td className="py-3 pr-4">
                <div className="font-mono">{l.whatsappNumber || '-'}</div>
                {l.whatsappStatus && <Badge tone={WA_TONE[l.whatsappStatus] || 'neutral'}>{l.whatsappStatus.toLowerCase()}</Badge>}
              </td>
              <td className="py-3 pr-4 text-muted">{l.whatsappType ? l.whatsappType.toLowerCase() : '-'}</td>
              <td className="py-3 pr-4">
                {l.chatbot ? <Badge tone={YESNO_TONE[l.chatbot] || 'neutral'}>{l.chatbot.toLowerCase()}</Badge> : '-'}
              </td>
              <td className="py-3">
                {siteLabel(l.website) ? (
                  <a href={l.website} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                    {siteLabel(l.website)}
                  </a>
                ) : (
                  <span className="text-muted">No website</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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

  const leadsQ = useQuery({
    queryKey: ['leads', id],
    queryFn: () => http.get(`/search-jobs/${id}/leads`).then((r) => r.data),
    enabled: !!jobQ.data,
    // Job chal rahi ho to leads bhi taaza hoti rahein
    refetchInterval: () => (isActive(jobQ.data?.status) ? 4000 : false),
  });

  // Jab tak job active hai, ek ke baad ek hissa chalate raho
  const active = !!jobQ.data && isActive(jobQ.data.status);
  useEffect(() => {
    if (!active) return;
    let stopped = false;
    (async () => {
      while (!stopped) {
        await http.post(`/search-jobs/${id}/run`).catch(() => {});
        await new Promise((r) => setTimeout(r, 1500));
      }
    })();
    return () => {
      stopped = true;
    };
  }, [id, active]);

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
          <span className="font-display text-5xl font-bold tracking-tight text-accent">{job.acceptedCount}</span>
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
        {job.status === 'QUEUED' && <p className="mt-3 text-sm text-muted">Starting the search. Keep this page open.</p>}
        {job.status === 'RUNNING' && <p className="mt-3 text-sm text-muted">Checking websites for WhatsApp numbers…</p>}

        <dl className="mt-6 grid grid-cols-2 gap-5 border-t border-line pt-5">
          <Stat label="Businesses found" value={job.candidatesSeen} />
          <Stat label="Websites checked" value={job.inspectedCount || 0} />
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-medium">
            Leads <span className="font-mono text-muted">({(leadsQ.data || []).length})</span>
          </h2>
          {(leadsQ.data || []).length > 0 && (
            <a
              href={`${http.defaults.baseURL}/search-jobs/${id}/export.csv`}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent shadow-sm transition-all hover:brightness-110"
            >
              <Download size={16} />
              Download CSV
            </a>
          )}
        </div>
        {leadsQ.isLoading && <p className="mt-2 text-sm text-muted">Loading leads…</p>}
        {leadsQ.isError && <p className="mt-2 text-sm text-danger">Leads could not be loaded.</p>}
        {leadsQ.data && leadsQ.data.length === 0 && (
          <p className="mt-2 text-sm text-muted">
            {isActive(job.status) ? 'Leads will appear here as they are found.' : 'No leads were found for this search.'}
          </p>
        )}
        {leadsQ.data && leadsQ.data.length > 0 && <LeadsTable leads={leadsQ.data} />}
      </section>
    </div>
  );
}