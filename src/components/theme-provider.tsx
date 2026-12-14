"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Theme = "light" | "dark" | "system";
export type AccentTheme = "alabaster" | "lavender" | "pink" | "hello-kitty" | "cars";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  resolvedTheme: "light" | "dark";
  accentTheme: AccentTheme;
  setAccentTheme: (theme: AccentTheme) => void;
  glassIntensity: number;
  setGlassIntensity: (value: number) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const VALID_ACCENTS: AccentTheme[] = ["alabaster", "lavender", "pink", "hello-kitty", "cars"];

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("priora-theme") as Theme | null;
      if (stored && ["light", "dark", "system"].includes(stored)) {
        return stored;
      }
    }
    return "light";
  });

  const [accentTheme, setAccentThemeState] = useState<AccentTheme>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("priora-accent-theme") as AccentTheme | null;
      if (stored && VALID_ACCENTS.includes(stored)) {
        return stored;
      }
    }
    return "alabaster";
  });

  const [glassIntensity, setGlassIntensityState] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const stored = Number(localStorage.getItem("priora-glass-intensity"));
      if (!Number.isNaN(stored) && stored >= 0 && stored <= 100) {
        return stored;
      }
    }
    return 75;
  });

  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const root = document.documentElement;

    const applyTheme = () => {
      let activeTheme: "light" | "dark" = "light";

      if (theme === "system") {
        activeTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
      } else {
        activeTheme = theme;
      }

      setResolvedTheme(activeTheme);

      if (activeTheme === "dark") {
        root.classList.add("dark");
        root.classList.remove("light");
        root.style.colorScheme = "dark";
      } else {
        root.classList.add("light");
        root.classList.remove("dark");
        root.style.colorScheme = "light";
      }
    };

    applyTheme();

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      if (theme === "system") applyTheme();
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-accent-theme", accentTheme);
  }, [accentTheme]);

  useEffect(() => {
    const root = document.documentElement;
    const ratio = Math.max(0, Math.min(100, glassIntensity)) / 100;
    const blurPx = Math.round(ratio * 28);
    const alphaLight = (0.96 - ratio * 0.34).toFixed(2);
    const alphaDark = (0.94 - ratio * 0.30).toFixed(2);
    const satPct = Math.round(100 + ratio * 95);

    root.style.setProperty("--glass-blur", `${blurPx}px`);
    root.style.setProperty("--glass-alpha-light", alphaLight);
    root.style.setProperty("--glass-alpha-dark", alphaDark);
    root.style.setProperty("--glass-sat", `${satPct}%`);
  }, [glassIntensity]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem("priora-theme", newTheme);
  };

  const setAccentTheme = (newAccent: AccentTheme) => {
    setAccentThemeState(newAccent);
    localStorage.setItem("priora-accent-theme", newAccent);
  };

  const setGlassIntensity = (value: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    setGlassIntensityState(clamped);
    localStorage.setItem("priora-glass-intensity", String(clamped));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        resolvedTheme,
        accentTheme,
        setAccentTheme,
        glassIntensity,
        setGlassIntensity,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
