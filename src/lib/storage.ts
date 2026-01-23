const STORAGE_KEYS = {
  SECRET_KEY: "n8n_secret_key",
  SESSION_ID: "n8n_session_id",
} as const;

export const storage = {
  get: (key: string): string | null => {
    if (typeof window === "undefined") return null;
    try {
      return localStorage.getItem(key);
    } catch {
      // Ignore storage errors (e.g. blocked or unavailable).
      return null;
    }
  },

  set: (key: string, value: string): void => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage errors (e.g. blocked or unavailable).
    }
  },

  remove: (key: string): void => {
    if (typeof window === "undefined") return;
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage errors (e.g. blocked or unavailable).
    }
  },

  clear: (): void => {
    if (typeof window === "undefined") return;
    try {
      localStorage.clear();
    } catch {
      // Ignore storage errors (e.g. blocked or unavailable).
    }
  },
};

export const getSecretKey = (): string | null =>
  storage.get(STORAGE_KEYS.SECRET_KEY);
export const setSecretKey = (key: string): void =>
  storage.set(STORAGE_KEYS.SECRET_KEY, key);
export const removeSecretKey = (): void =>
  storage.remove(STORAGE_KEYS.SECRET_KEY);

// Session ID functions
export const getSessionId = (): string => {
  let sessionId = storage.get(STORAGE_KEYS.SESSION_ID);
  if (!sessionId) {
    // Generate a unique session ID if one doesn't exist
    sessionId = `session_${Date.now()}_${Math.random()
      .toString(36)
      .substring(2, 15)}`;
    storage.set(STORAGE_KEYS.SESSION_ID, sessionId);
  }
  return sessionId;
};

export const setSessionId = (sessionId: string): void => {
  storage.set(STORAGE_KEYS.SESSION_ID, sessionId);
};

export const removeSessionId = (): void => {
  storage.remove(STORAGE_KEYS.SESSION_ID);
};

export const generateSessionId = (): string => {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
};
