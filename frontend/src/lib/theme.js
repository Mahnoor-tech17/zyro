import { useSyncExternalStore } from 'react';

const KEY = 'zyro-theme';
const listeners = new Set();

const read = () => document.documentElement.getAttribute('data-theme') || 'light';
const subscribe = (cb) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#061219' : '#EDF3F6');
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* private mode: sirf is session ke liye */
  }
  listeners.forEach((cb) => cb());
}

// Jitne bhi toggle screen par hon, sab ek hi theme dikhate hain
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, read, () => 'light');
  return { theme, setTheme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') };
}