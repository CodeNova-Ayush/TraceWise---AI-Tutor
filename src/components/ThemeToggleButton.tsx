"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggleButton() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta?.getAttribute("content") === "dark") {
      setTheme("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute("content", next);
    }
    try {
      localStorage.setItem("tracewise-theme", next);
    } catch {
      // Ignore storage failures in restricted browsers
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="btn-secondary inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg px-2.5 text-sm font-medium"
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      aria-pressed={theme === "dark"}
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
