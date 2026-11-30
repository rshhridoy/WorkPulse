import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { flushSync } from "react-dom";

interface ThemeContextValue {
  isDark: boolean;
  toggleTheme: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "workpulse_theme";

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => { finished: Promise<void> };
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const transitionRef = useRef<{ finished: Promise<void> } | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const dark =
      saved === "dark" ||
      (!saved && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    return dark;
  });

  const toggleTheme = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (transitionRef.current) return;

      const bounds = event.currentTarget.getBoundingClientRect();
      const nextIsDark = !isDark;
      const root = document.documentElement;
      root.style.setProperty("--theme-origin-x", `${bounds.left + bounds.width / 2}px`);
      root.style.setProperty("--theme-origin-y", `${bounds.top + bounds.height / 2}px`);

      const applyTheme = () => {
        root.classList.toggle("dark", nextIsDark);
        localStorage.setItem(STORAGE_KEY, nextIsDark ? "dark" : "light");
        flushSync(() => setIsDark(nextIsDark));
      };

      const doc = document as DocumentWithViewTransition;
      if (!doc.startViewTransition) {
        applyTheme();
        root.style.removeProperty("--theme-origin-x");
        root.style.removeProperty("--theme-origin-y");
        return;
      }

      const transition = doc.startViewTransition(applyTheme);
      transitionRef.current = transition;

      const cleanUp = () => {
        root.style.removeProperty("--theme-origin-x");
        root.style.removeProperty("--theme-origin-y");
        transitionRef.current = null;
      };
      transition.finished.then(cleanUp, cleanUp);
    },
    [isDark]
  );

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return ctx;
};
