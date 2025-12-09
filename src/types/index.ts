// Auth types
export interface AuthState {
  isAuthenticated: boolean;
  secretKey: string | null;
  isLoading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  secretKey: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  error?: string;
}

// Chat types
export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}

export interface ChatRequest {
  message: string;
  secretKey: string;
}

export interface ChatResponse {
  message: string;
  done?: boolean;
}

