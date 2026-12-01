import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ThemeContext, type AppTheme } from "./ThemeContext";

const THEME_STORAGE_KEY = "ielts-theme";

function getStoredTheme(): AppTheme {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
}

function applyTheme(theme: AppTheme) {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, updateTheme] = useState<AppTheme>(getStoredTheme);

    const setTheme = useCallback((nextTheme: AppTheme) => {
        localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        applyTheme(nextTheme);
        updateTheme(nextTheme);
    }, []);

    useEffect(() => {
        applyTheme(theme);
    }, [theme]);

    const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
