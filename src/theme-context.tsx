import { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { ThemeMode, ThemePreference } from '@/types';

interface ThemeContextValue {
  theme: ThemeMode;
  preference: ThemePreference;
  isDark: boolean;
  setPreference: (value: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  preference: 'system',
  isDark: false,
  setPreference: () => undefined,
  toggleTheme: () => undefined,
});

interface ThemeProviderProps {
  theme: ThemeMode;
  preference: ThemePreference;
  setPreference: (value: ThemePreference) => void;
  toggleTheme: () => void;
  children: ReactNode;
}

export const ThemeProvider = ({
  theme,
  preference,
  setPreference,
  toggleTheme,
  children,
}: ThemeProviderProps) => {
  const value = useMemo(
    () => ({ theme, preference, isDark: theme === 'dark', setPreference, toggleTheme }),
    [theme, preference, setPreference, toggleTheme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useThemeMode = (): ThemeContextValue => useContext(ThemeContext);
