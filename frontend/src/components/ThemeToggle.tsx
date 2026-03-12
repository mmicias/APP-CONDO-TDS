import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

type ThemeToggleProps = {
  className?: string;
};

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '' }) => {
  const { theme, resolvedTheme, setTheme } = useTheme();

  const options = [
    { value: 'light' as const, label: 'Claro', icon: Sun },
    { value: 'dark' as const, label: 'Escuro', icon: Moon },
    { value: 'system' as const, label: 'Sistema', icon: Monitor },
  ];

  return (
    <div
      className={`app-theme-toggle inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 text-xs font-bold text-slate-700 shadow-sm ${className}`}
      role="group"
      aria-label="Seletor de tema"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const isSelected = theme === option.value;

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-pressed={isSelected}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors ${
              isSelected
                ? 'bg-slate-900 text-slate-50'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
            title={`Ativar tema ${option.label.toLowerCase()}`}
          >
            <Icon size={14} />
            <span>{option.label}</span>
          </button>
        );
      })}
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-slate-500">
        {resolvedTheme}
      </span>
    </div>
  );
};
