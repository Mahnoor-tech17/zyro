import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Download, RotateCw, Trash2 } from 'lucide-react';
import { http } from '../lib/http.js';
import { STATUS_LABEL, STATUS_TONE, formatDate, humanNiche, isActive } from '../lib/format.js';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import { cardCls } from '../components/ui/styles.js';

const newKey = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

export default function History() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const jobsQ = useQuery({
    queryKey: ['jobs'],
    queryFn: () => http.get('/search-jobs').then((r) => r.data),
  });

  const rerun = useMutation({
    mutationFn: (job) =>
      http
        .post(
          '/search-jobs',
          { country: job.country, niche: job.niche, cities: job.cities, leadCount: job.leadCount, filters: job.filters },
          { headers: { 'Idempotency-Key': newKey() } }
        )
        .then((r) => r.data),
    onSuccess: (job) => {
      toast.success('Search started');
      nav(`/jobs/${job._id}`);
    },
    onError: () => toast.error('Could not start the search again.'),
  });

  const remove = useMutation({
    mutationFn: (job) => http.delete(`/search-jobs/${job._id}`),
    onSuccess: () => {
      toast.success('Search deleted');
      qc.invalidateQueries({ queryKey: ['jobs'] });
    },
    onError: (err) =>
      toast.error(
        err.response?.data?.error === 'JOB_ACTIVE'
          ? 'This search is still running. Delete it once it finishes.'
          : 'Could not delete the search.'
      ),
  });

  function confirmDelete(job) {
    const ok = window.confirm(
      `Delete "${humanNiche(job.niche)} in ${job.country}" and its ${job.acceptedCount} leads? This cannot be undone.`
    );
    if (ok) remove.mutate(job);
  }

  if (jobsQ.isLoading) return <p className="text-muted">Loading history…</p>;
  if (jobsQ.isError) return <p className="text-danger">History could not be loaded.</p>;

  const jobs = jobsQ.data || [];

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight">History</h1>
      <p className="mt-1 text-muted">Your most recent searches.</p>

      {jobs.length === 0 ? (
        <div className={`${cardCls} mt-8`}>
          <p className="text-muted">No searches yet.</p>
          <Link to="/" className="mt-3 inline-block text-sm text-accent hover:underline">
            Start your first search
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {jobs.map((job) => (
            <li key={job._id} className={`${cardCls} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
              <Link to={`/jobs/${job._id}`} className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-medium">
                    {humanNiche(job.niche)} in {job.country}
                  </span>
                  <Badge tone={STATUS_TONE[job.status]}>{STATUS_LABEL[job.status]}</Badge>
                </div>
                <p className="mt-1 text-sm text-muted">
                  <span className="font-mono">
                    {job.acceptedCount}/{job.leadCount}
                  </span>{' '}
                  leads, {job.cities.length} {job.cities.length === 1 ? 'city' : 'cities'}, {formatDate(job.createdAt)}
                </p>
              </Link>
              <div className="flex flex-wrap gap-2">
                {job.acceptedCount > 0 && (
                  <a
                    href={`${http.defaults.baseURL}/search-jobs/${job._id}/export.csv`}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-accent/50 hover:bg-accent-soft"
                  >
                    <Download size={16} />
                    CSV
                  </a>
                )}
                <Button variant="secondary" onClick={() => rerun.mutate(job)} disabled={rerun.isPending}>
                  <RotateCw size={16} />
                  Run again
                </Button>
                {!isActive(job.status) && (
                  <Button
                    variant="secondary"
                    className="hover:border-danger hover:text-danger"
                    onClick={() => confirmDelete(job)}
                    disabled={remove.isPending}
                    aria-label={`Delete ${humanNiche(job.niche)} in ${job.country}`}
                  >
                    <Trash2 size={16} />
                    Delete
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}