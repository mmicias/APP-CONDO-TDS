import React, { useState } from 'react';
import { Laptop, Moon, Sun } from 'lucide-react';
import { ThemePreference, useTheme } from '../context/ThemeContext';

const THEME_OPTIONS: Array<{
  id: ThemePreference;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { id: 'system', label: 'Sistema', icon: Laptop },
  { id: 'light', label: 'Claro', icon: Sun },
  { id: 'dark', label: 'Noturno', icon: Moon },
];

function currentIcon(theme: ThemePreference) {
  if (theme === 'light') return Sun;
  if (theme === 'dark') return Moon;
  return Laptop;
}

export const ThemeToggle: React.FC = () => {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const CurrentIcon = currentIcon(theme);
  const currentLabel = theme === 'system' ? 'Sistema' : theme === 'dark' ? 'Noturno' : 'Claro';

  return (
    <div className="fixed right-4 top-[max(1rem,env(safe-area-inset-top))] z-[120]">
      {open && (
        <div
          className={`mt-2 w-48 rounded-xl border shadow-lg p-2 ${
            resolvedTheme === 'dark' ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
          }`}
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = option.id === theme;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  setTheme(option.id);
                  setOpen(false);
                }}
                className={`w-full rounded-lg px-3 py-2 mb-1 last:mb-0 text-sm font-semibold flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : resolvedTheme === 'dark'
                      ? 'text-slate-200 hover:bg-slate-800'
                      : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon size={16} />
                {option.label}
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={`h-11 rounded-full border shadow-lg flex items-center gap-2 px-3 font-semibold text-sm transition-colors ${
          resolvedTheme === 'dark'
            ? 'bg-slate-900 text-slate-100 border-slate-700 hover:bg-slate-800'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
        }`}
        aria-label="Alternar tema"
        title="Tema do aplicativo"
      >
        <CurrentIcon size={18} />
        <span>Tema: {currentLabel}</span>
      </button>
    </div>
  );
};
