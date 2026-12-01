import { createContext } from "react";

export type AppTheme = "light" | "dark";

export type ThemeContextValue = {
    theme: AppTheme;
    setTheme: (theme: AppTheme) => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);
