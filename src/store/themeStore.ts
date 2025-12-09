import { create } from "zustand";

type Theme = "light" | "dark";

interface ThemeStore {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const getStoredTheme = (): Theme => {
  if (typeof window === "undefined") return "light";
  const stored = localStorage.getItem("theme") as Theme | null;
  if (stored === "light" || stored === "dark") return stored;
  
  // Check system preference
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

const applyTheme = (theme: Theme) => {
  if (typeof window === "undefined") return;
  
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  
  localStorage.setItem("theme", theme);
};

// Initialize theme on module load
if (typeof window !== "undefined") {
  const initialTheme = getStoredTheme();
  applyTheme(initialTheme);
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  theme: typeof window !== "undefined" ? getStoredTheme() : "light",
  
  setTheme: (theme: Theme) => {
    applyTheme(theme);
    set({ theme });
  },
  
  toggleTheme: () => {
    const currentTheme = get().theme;
    const newTheme = currentTheme === "light" ? "dark" : "light";
    applyTheme(newTheme);
    set({ theme: newTheme });
  },
}));

