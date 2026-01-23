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
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  imageUrls?: string[]; // Array of image URLs for assistant messages (from url keys in stream)
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}

export interface ChatRequest {
  message: string;
  secretKey: string;
  sessionId?: string; // Optional session ID for memory management
  memory?: Array<{ role: "user" | "assistant"; content: string }>; // Conversation history for memory
}

export interface ChatResponse {
  message: string;
  done?: boolean;
}
