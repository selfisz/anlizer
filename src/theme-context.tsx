import { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { ThemeMode } from '@/types';

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  isDark: false,
  toggleTheme: () => undefined,
});

interface ThemeProviderProps {
  theme: ThemeMode;
  toggleTheme: () => void;
  children: ReactNode;
}

export const ThemeProvider = ({ theme, toggleTheme, children }: ThemeProviderProps) => {
  const value = useMemo(() => ({ theme, isDark: theme === 'dark', toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useThemeMode = (): ThemeContextValue => useContext(ThemeContext);
