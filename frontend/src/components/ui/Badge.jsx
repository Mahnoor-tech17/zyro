const TONES = {
  neutral: 'bg-raised text-muted',
  info: 'bg-info/12 text-info',
  ok: 'bg-ok/12 text-ok',
  warn: 'bg-warn/14 text-warn',
  danger: 'bg-danger/12 text-danger',
  accent: 'bg-accent text-on-accent',
  hot: 'bg-ember/12 text-ember',
};

export default function Badge({ tone = 'neutral', children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ring-current/15 ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}