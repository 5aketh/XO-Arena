import React, { useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'xo_arena_theme';

export const ThemeToggle: React.FC = () => {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEY, theme);
    window.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
  }, [theme]);

  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      aria-label={`Switch to ${isLight ? 'dark' : 'light'} theme`}
      className="fixed top-4 right-4 sm:top-6 sm:right-6 z-50 glass-panel px-3.5 py-2 rounded-full flex items-center gap-2 font-mono text-xs font-semibold tracking-wider uppercase cursor-pointer hover:border-cyan-500/60 transition-all select-none"
    >
      <span
        className={`w-2 h-2 rounded-full transition-colors ${
          isLight ? 'bg-amber-500 shadow-[0_0_8px_#f59e0b]' : 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
        }`}
      />
      <span>{isLight ? '☀ Light' : '☾ Dark'}</span>
    </button>
  );
};

export default ThemeToggle;