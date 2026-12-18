"use client";

import * as React from "react";

const THEME_KEY = "citable-theme";

export function useTheme() {
  const [theme, setTheme] = React.useState<"light" | "dark" | "system">(
    "system"
  );
  React.useEffect(() => {
    const stored =
      (typeof localStorage !== "undefined"
        ? localStorage.getItem(THEME_KEY)
        : null) || "system";
    setTheme(stored as "light" | "dark" | "system");
  }, []);

  React.useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove("light", "dark");

    let current: "light" | "dark";
    if (theme === "system") {
      current = window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    } else {
      current = theme;
    }
    root.classList.add(current);
  }, [theme]);

  const toggle = (next: "light" | "dark" | "system") => {
    setTheme(next);
    localStorage.setItem(THEME_KEY, next);
  };

  return { theme, toggle };
}

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme, toggle } = useTheme();
  return (
    <themeContext.Provider value={{ theme, toggle }}>
      {children}
    </themeContext.Provider>
  );
}

const themeContext = React.createContext<{
  theme: "light" | "dark" | "system";
  toggle: (t: "light" | "dark" | "system") => void;
}>({ theme: "system" as "light" | "dark" | "system", toggle: (_t: "light" | "dark" | "system") => {} });

export function useThemeContext() {
  const ctx = React.useContext(themeContext);
  if (!ctx) {
    throw new Error("useThemeContext must be used within ThemeProvider");
  }
  return ctx;
}
