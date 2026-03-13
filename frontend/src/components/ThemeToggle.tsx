import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

type ThemeToggleProps = {
  className?: string;
};

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '' }) => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const Icon = isDark ? Sun : Moon;
  const nextTheme = isDark ? 'light' : 'dark';
  const buttonLabel = isDark ? 'Ativar modo claro' : 'Ativar modo escuro';

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      aria-pressed={isDark}
      aria-label={buttonLabel}
      title={buttonLabel}
      className={`app-theme-toggle inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white/95 p-0 text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 ${className}`}
    >
      <span
        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
          isDark ? 'bg-slate-900 text-slate-50' : 'bg-slate-100 text-slate-700'
        }`}
      >
        <Icon size={15} />
      </span>
    </button>
  );
};
