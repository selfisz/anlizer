import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ThemeMode, ThemePreference } from '@/types';
import { loadThemePreference, saveThemePreference } from '@/lib/storage';

const resolveMode = (preference: ThemePreference): ThemeMode => {
  if (preference === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return preference;
};

export const useTheme = () => {
  const [preference, setPreference] = useState<ThemePreference>(() => loadThemePreference());
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  const theme: ThemeMode = useMemo(() => {
    if (preference === 'system') return systemDark ? 'dark' : 'light';
    return preference;
  }, [preference, systemDark]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    const content = theme === 'dark' ? '#090d18' : '#f6f7fb';
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', content);
    });
    saveThemePreference(preference);
  }, [theme, preference]);

  const toggleTheme = useCallback(() => {
    setPreference((current) => {
      const effective = resolveMode(current);
      return effective === 'dark' ? 'light' : 'dark';
    });
  }, []);

  return { theme, preference, setPreference, setTheme: setPreference, toggleTheme };
};
