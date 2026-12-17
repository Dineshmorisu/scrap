import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'scrapx_theme';
const VALID_THEMES = ['light', 'dark', 'blue', 'green', 'system'];

export const THEME_OPTIONS = [
  {
    id: 'light',
    label: 'Light Mode',
    description: 'Clean bright workspace with crisp high-contrast surfaces',
    swatches: ['#f1f5f9', '#ffffff', '#4f46e5']
  },
  {
    id: 'dark',
    label: 'Dark Mode',
    description: 'Classic ScrapX slate theme for low-light focus',
    swatches: ['#0f172a', '#1e293b', '#6366f1']
  },
  {
    id: 'blue',
    label: 'Blue Theme',
    description: 'Deep sapphire navy with electric sky-blue accents',
    swatches: ['#071426', '#0c203e', '#0ea5e9']
  },
  {
    id: 'green',
    label: 'Green Theme',
    description: 'Eco-recycling forest slate with emerald green accents',
    swatches: ['#051914', '#092820', '#10b981']
  },
  {
    id: 'system',
    label: 'System Default',
    description: 'Automatically matches your OS light or dark preference',
    swatches: ['#0f172a', '#f1f5f9', '#4f46e5']
  }
];

const getSystemDarkPreference = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && VALID_THEMES.includes(saved)) {
      return saved;
    }
  } catch (error) {
    // Ignore storage read errors in restricted environments
  }
  return 'dark';
};

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(getInitialTheme);
  const [systemPrefersDark, setSystemPrefersDark] = useState(getSystemDarkPreference);

  // Watch OS color scheme changes so "System Default" updates live
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e) => {
      setSystemPrefersDark(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const resolvedTheme = theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme;

  // Apply CSS theme attribute to <html> and persist preference in localStorage
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedTheme);
    root.setAttribute('data-theme-mode', theme);
    root.style.colorScheme = resolvedTheme === 'light' ? 'light' : 'dark';

    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (error) {
      // Ignore storage write errors
    }
  }, [theme, resolvedTheme]);

  const setTheme = (nextTheme) => {
    if (VALID_THEMES.includes(nextTheme)) {
      setThemeState(nextTheme);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        systemPrefersDark,
        setTheme,
        themes: THEME_OPTIONS
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
