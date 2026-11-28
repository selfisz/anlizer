import { useCallback, useEffect, useState } from 'react';
import type { ThemeMode } from '@/types';
import { loadTheme, saveTheme } from '@/lib/storage';

export const useTheme = () => {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', theme === 'dark' ? '#090d18' : '#4f46e5');
    saveTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => setTheme((current) => (current === 'dark' ? 'light' : 'dark')), []);

  return { theme, setTheme, toggleTheme };
};
