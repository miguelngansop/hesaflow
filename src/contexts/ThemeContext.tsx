import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextValue {
  /** Theme on screen. */
  resolvedTheme: Theme;
  /** Switches the theme and keeps the choice for the next visits. */
  toggleTheme: () => void;
}

/** Also read by the script of index.html, which sets the theme before the first render. */
const STORAGE_KEY = 'hesaflow-theme';

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const systemQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

/** Choice of the person, `null` when the theme of the system applies. */
function storedChoice(): Theme | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : null;
  } catch {
    return null; // Storage can be blocked by the browser.
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [choice, setChoice] = useState<Theme | null>(storedChoice);
  const [systemTheme, setSystemTheme] = useState<Theme>(() => (systemQuery().matches ? 'dark' : 'light'));
  const resolvedTheme = choice ?? systemTheme;

  useEffect(() => {
    const query = systemQuery();
    const onChange = () => setSystemTheme(query.matches ? 'dark' : 'light');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  const toggleTheme = useCallback(() => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    setChoice(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage blocked: the choice lasts until the page is closed.
    }
  }, [resolvedTheme]);

  return <ThemeContext.Provider value={{ resolvedTheme, toggleTheme }}>{children}</ThemeContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components -- a context and its hook belong together
export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme needs a ThemeProvider');
  return context;
};
