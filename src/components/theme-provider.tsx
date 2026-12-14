"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Theme = "light" | "gray";
export type AccentTheme = "alabaster" | "lavender" | "pink" | "hello-kitty" | "cars";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  resolvedTheme: "light" | "gray";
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
      const stored = localStorage.getItem("priora-theme");
      if (stored === "gray") return "gray";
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

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark", "light", "gray");
    root.classList.add(theme);
    root.style.colorScheme = "light";
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-accent-theme", accentTheme);
  }, [accentTheme]);

  useEffect(() => {
    const root = document.documentElement;
    const ratio = Math.max(0, Math.min(100, glassIntensity)) / 100;
    const blurPx = Math.round(ratio * 34);
    const alphaLight = (0.98 - ratio * 0.64).toFixed(2); // 0.98 solid -> 0.34 ultra liquid glass
    const alphaGray = (0.96 - ratio * 0.58).toFixed(2);
    const borderAlpha = (0.08 + ratio * 0.52).toFixed(2);
    const satPct = Math.round(100 + ratio * 115);

    root.style.setProperty("--glass-blur", `${blurPx}px`);
    root.style.setProperty("--glass-alpha-light", alphaLight);
    root.style.setProperty("--glass-alpha-gray", alphaGray);
    root.style.setProperty("--glass-border-alpha", borderAlpha);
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
        resolvedTheme: theme,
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
