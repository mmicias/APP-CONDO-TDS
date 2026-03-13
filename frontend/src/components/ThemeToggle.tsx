import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

type ThemeToggleProps = {
  className?: string;
};

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '' }) => {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const Icon = isDark ? Sun : Moon;
  const nextTheme = isDark ? 'light' : 'dark';
  const buttonLabel = isDark ? 'Ativar modo claro' : 'Ativar modo escuro';
  const stateLabel = isDark ? 'Escuro' : 'Claro';

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      aria-pressed={isDark}
      aria-label={buttonLabel}
      title={buttonLabel}
      className={`app-theme-toggle inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 ${className}`}
    >
      <span
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
          isDark ? 'bg-slate-900 text-slate-50' : 'bg-slate-100 text-slate-700'
        }`}
      >
        <Icon size={14} />
      </span>
      <span>{stateLabel}</span>
      <span className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
        {theme === 'system' ? 'Auto' : 'Manual'}
      </span>
    </button>
  );
};
