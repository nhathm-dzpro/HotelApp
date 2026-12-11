import React, { createContext, useContext } from 'react';
import { AppTheme, theme } from '../theme';

interface ThemeContextValue {
  theme: AppTheme;
  colors: AppTheme['colors'];
}

const ThemeContext = createContext<ThemeContextValue>({
  theme,
  colors: theme.colors,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeContext.Provider value={{ theme, colors: theme.colors }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
