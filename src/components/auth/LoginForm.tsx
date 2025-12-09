"use client";

import { useState, FormEvent } from "react";
import { useAuthStore } from "@/store/authStore";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useThemeStore } from "@/store/themeStore";

export const LoginForm = () => {
  const [secretKey, setSecretKey] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoading, error, clearError } = useAuthStore();
  const { theme } = useThemeStore();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearError();

    if (!secretKey.trim()) {
      return;
    }

    await login({ secretKey: secretKey.trim() });
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const isDark = theme === "dark";

  return (
    <div className="min-h-screen flex flex-col relative safe-area-inset">
      {/* Theme Toggle - Top Right (always visible) */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10">
        <ThemeToggle />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-md">
          {/* Welcome Message */}
          <div className="text-center mb-6 sm:mb-8">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-2 sm:mb-3">
              Welcome Back
            </h1>
            <p
              className={`text-base sm:text-lg px-2 ${
                isDark ? "text-foreground" : "text-foreground/70"
              }`}
            >
              Enter your secret to continue
            </p>
          </div>

          {/* Login Card */}
          <div className="bg-card rounded-xl sm:rounded-2xl shadow-xl p-5 sm:p-6 md:p-8 border border-border">
            <form className="space-y-4 sm:space-y-6" onSubmit={handleSubmit}>
              {/* Secret Code Label */}
              <div>
                <label
                  htmlFor="secret-key"
                  className="block text-sm sm:text-base font-medium text-card-foreground mb-2"
                >
                  Secret Code
                </label>
                {/* Password Input with Eye Icon */}
                <div className="relative">
                  <input
                    id="secret-key"
                    name="secretKey"
                    type={showPassword ? "text" : "password"}
                    autoComplete="off"
                    required
                    className="w-full px-4 pr-12 py-3 sm:py-3.5 rounded-lg border border-input bg-input text-input-foreground placeholder-muted-foreground text-base focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all disabled:opacity-50 touch-manipulation"
                    placeholder="Enter your secret..."
                    value={secretKey}
                    onChange={(e) => setSecretKey(e.target.value)}
                    disabled={isLoading}
                  />
                  {/* Eye Icon Button */}
                  <button
                    type="button"
                    onClick={togglePasswordVisibility}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-card-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-ring rounded touch-manipulation"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      // Eye off icon (hide password)
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                        />
                      </svg>
                    ) : (
                      // Eye icon (show password)
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="rounded-lg bg-error text-error-foreground p-3 sm:p-4">
                  <p className="text-sm sm:text-base font-medium">{error}</p>
                </div>
              )}

              {/* Login Button */}
              <button
                type="submit"
                disabled={isLoading || !secretKey.trim()}
                className="w-full min-h-[44px] py-3 sm:py-3.5 px-4 rounded-lg font-medium text-primary-foreground bg-gradient-to-r from-[rgb(var(--color-primary-gradient-start))] to-[rgb(var(--color-primary-gradient-end))] hover:opacity-90 active:opacity-80 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg touch-manipulation text-base"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    <span>Signing in...</span>
                  </span>
                ) : (
                  "Login"
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="pb-4 sm:pb-6 text-center px-4">
        <p
          className={`text-xs sm:text-sm ${
            isDark ? "text-foreground" : "text-foreground/70"
          }`}
        >
          Made with <span className="text-red-500">❤️</span> 2024
        </p>
      </div>
    </div>
  );
};
