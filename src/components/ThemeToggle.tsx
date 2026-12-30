import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface ThemeToggleProps {
  /** Icon only, for the folded side menu. */
  collapsed?: boolean;
}

/** Light or dark mode. Styled for the dark side menu. */
const ThemeToggle: React.FC<ThemeToggleProps> = ({ collapsed = false }) => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const Icon = isDark ? Sun : Moon;
  const label = isDark ? 'Mode clair' : 'Mode sombre';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={collapsed ? label : undefined}
      className={`flex w-full items-center rounded-lg text-slate-300 transition-colors hover:bg-slate-700/50 hover:text-white ${
        collapsed ? 'justify-center p-2' : 'px-3 py-2'
      }`}
    >
      <Icon className={`flex-shrink-0 ${collapsed ? 'h-5 w-5' : 'mr-2 h-4 w-4'}`} />
      {!collapsed && <span className="text-sm font-medium">{label}</span>}
    </button>
  );
};

export default ThemeToggle;
