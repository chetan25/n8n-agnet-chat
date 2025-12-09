"use client";

import { useThemeStore } from "@/store/themeStore";

interface ThemeToggleProps {
  variant?: "default" | "compact";
}

export const ThemeToggle = ({ variant = "default" }: ThemeToggleProps) => {
  const { theme, toggleTheme } = useThemeStore();

  const isCompact = variant === "compact";
  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      className={`flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 min-h-[44px] rounded-lg border transition-all touch-manipulation shadow-md ${
        isDark
          ? "bg-[rgb(var(--color-toggle-bg))] border-[rgb(var(--color-toggle-bg))] hover:opacity-90 active:opacity-80"
          : "bg-[rgb(var(--color-toggle-bg))] border-transparent hover:opacity-90 active:opacity-80"
      }`}
      aria-label="Toggle theme"
    >
      {/* Icon - Yellow/Orange in both modes */}
      <span className="flex-shrink-0">
        {isDark ? (
          // Sun icon for dark mode (to switch to light) - yellow/orange
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 sm:h-5 sm:w-5 text-orange-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
            />
          </svg>
        ) : (
          // Moon icon for light mode (to switch to dark) - yellow/orange
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 sm:h-5 sm:w-5 text-orange-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
            />
          </svg>
        )}
      </span>
      {/* Text - hidden in compact mode */}
      {!isCompact && (
        <span className="text-white text-xs sm:text-sm font-medium whitespace-nowrap">
          Toggle Theme
        </span>
      )}
    </button>
  );
};
