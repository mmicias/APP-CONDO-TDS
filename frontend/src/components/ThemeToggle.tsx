import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

type ThemeToggleProps = {
  className?: string;
};

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '' }) => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-pressed={isDark}
      aria-label={isDark ? 'Desativar modo noturno' : 'Ativar modo noturno'}
      className={`inline-flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-bold shadow-sm transition-colors ${
        isDark
          ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      } ${className}`}
      title={isDark ? 'Modo noturno ligado' : 'Modo noturno desligado'}
    >
      <span
        className={`relative h-5 w-9 rounded-full transition-colors ${
          isDark ? 'bg-blue-500' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
            isDark ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </span>
      <span className="inline-flex items-center gap-1">
        {isDark ? <Moon size={14} /> : <Sun size={14} />}
        <span>{isDark ? 'Ligado' : 'Desligado'}</span>
      </span>
    </button>
  );
};
