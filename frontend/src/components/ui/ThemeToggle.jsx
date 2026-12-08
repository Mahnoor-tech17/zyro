import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../lib/theme.js';

const OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

export default function ThemeToggle({ compact = false }) {
  const { theme, setTheme, toggle } = useTheme();

  if (compact) {
    const next = theme === 'dark' ? 'light' : 'dark';
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={`Switch to ${next} theme`}
        className="grid size-11 place-items-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-ink"
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    );
  }

  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-canvas p-1">
      {OPTIONS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={theme === id}
          onClick={() => setTheme(id)}
          className={`flex min-h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
            theme === id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
          }`}
        >
          <Icon size={14} />
          {label}
        </button>
      ))}
    </div>
  );
}