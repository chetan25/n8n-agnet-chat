import { create } from 'zustand';
import { AuthState, LoginCredentials, AuthResponse } from '@/types';
import { getSecretKey, setSecretKey, removeSecretKey, removeSessionId } from '@/lib/storage';
import { authApi, normalizeErrorMessage } from '@/lib/api';

interface AuthStore extends AuthState {
  login: (credentials: LoginCredentials) => Promise<boolean>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  isAuthenticated: false,
  secretKey: null,
  isLoading: true, // Start in loading state to prevent flash
  error: null,

  login: async (credentials: LoginCredentials) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.login(credentials);
      if (response.success) {
        setSecretKey(credentials.secretKey);
        set({
          isAuthenticated: true,
          secretKey: credentials.secretKey,
          isLoading: false,
          error: null,
        });
        return true;
      } else {
        set({
          isLoading: false,
          error: response.error
            ? normalizeErrorMessage(response.error)
            : 'Authentication failed',
        });
        return false;
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? normalizeErrorMessage(error.message)
          : 'An unexpected error occurred';
      set({
        isLoading: false,
        error: errorMessage,
      });
      return false;
    }
  },

  logout: () => {
    removeSecretKey();
    removeSessionId(); // Clear session ID on logout to start fresh on next login
    set({
      isAuthenticated: false,
      secretKey: null,
      error: null,
    });
  },

  checkAuth: async () => {
    // Set loading state immediately to show spinner
    set({ isLoading: true });
    
    // Small delay to ensure spinner is visible (better UX)
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const storedKey = getSecretKey();
    if (!storedKey) {
      set({ 
        isAuthenticated: false, 
        secretKey: null,
        isLoading: false 
      });
      return;
    }

    try {
      const response = await authApi.validate(storedKey);
      if (response.success) {
        set({
          isAuthenticated: true,
          secretKey: storedKey,
          isLoading: false,
        });
      } else {
        removeSecretKey();
        set({
          isAuthenticated: false,
          secretKey: null,
          isLoading: false,
        });
      }
    } catch (error) {
      removeSecretKey();
      set({
        isAuthenticated: false,
        secretKey: null,
        isLoading: false,
      });
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));

