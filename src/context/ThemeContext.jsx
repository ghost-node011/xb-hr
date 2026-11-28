import { createContext, useContext, useEffect, useState } from "react";

// Light by default for everyone, whatever the device's setting; dark only
// when someone picks it with the toggle. (".v2": the first version saved the
// device setting automatically, so those stored values are ignored.)
const STORAGE_KEY = "xpand-hr.theme.v2";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => (localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light"));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggleTheme() {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
