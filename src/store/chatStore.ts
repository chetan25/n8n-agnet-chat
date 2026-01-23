import { create } from "zustand";
import { ChatState, Message, ChatRequest } from "@/types";
import { chatApi, normalizeErrorMessage } from "@/lib/api";
import { getSessionId, removeSessionId } from "@/lib/storage";

interface ChatStore extends ChatState {
  sendMessage: (message: string, secretKey: string) => Promise<void>;
  addMessage: (message: Omit<Message, "id" | "timestamp">) => void;
  updateLastMessage: (content: string) => void;
  clearMessages: () => void;
  clearError: () => void;
}

const createMessage = (
  role: "user" | "assistant",
  content: string
): Message => ({
  id: `${Date.now()}-${Math.random()}`,
  role,
  content,
  timestamp: new Date(),
});

export const useChatStore = create<ChatStore>((set, get) => ({
  messages: [],
  isLoading: false,
  error: null,

  sendMessage: async (message: string, secretKey: string) => {
    // Add user message immediately
    const userMessage = createMessage("user", message);
    set((state) => ({
      messages: [...state.messages, userMessage],
      isLoading: true,
      error: null,
    }));

    // Create placeholder assistant message for streaming
    const assistantMessageId = `${Date.now()}-${Math.random()}`;
    // Create message with the specific ID we'll use for updates
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: new Date(),
    };
    set((state) => ({
      messages: [...state.messages, assistantMessage],
    }));

    try {
      let accumulatedContent = "";
      let accumulatedUrls: string[] = [];

      // Get or generate session ID for memory management
      const sessionId = getSessionId();

      // Format conversation history as memory array
      // Include: all completed messages + current user message
      // Exclude: placeholder assistant message (incomplete/empty)
      const currentState = get();
      const memory = currentState.messages
        .filter(
          (msg) =>
            msg.id !== assistantMessageId && // Exclude placeholder assistant message
            msg.content.trim().length > 0 // Only include messages with actual content
        )
        .map((msg) => ({
          role: msg.role,
          content: msg.content,
        }));

      const response = await chatApi.sendMessage(
        { message, secretKey, sessionId, memory },
        (data: { content: string; urls: string[] }) => {
          // Update message as chunks arrive (for streaming)
          // data.content should already be the parsed final answer from API client
          accumulatedContent = data.content;
          accumulatedUrls = data.urls;

          // Use functional update to ensure we get the latest state
          set((state) => {
            const assistantMsgExists = state.messages.some(
              (m) => m.id === assistantMessageId
            );
            if (!assistantMsgExists) {
              // Create the assistant message if it doesn't exist (fallback)
              const newAssistantMessage: Message = {
                id: assistantMessageId,
                role: "assistant",
                content: data.content, // Already parsed final answer
                imageUrls: data.urls.length > 0 ? data.urls : undefined,
                timestamp: new Date(),
              };
              return {
                messages: [...state.messages, newAssistantMessage],
              };
            }

            // Create completely new array with new object references
            const updatedMessages = state.messages.map((msg) => {
              if (msg.id === assistantMessageId) {
                return {
                  id: msg.id,
                  role: msg.role,
                  content: data.content, // Already parsed final answer
                  imageUrls: data.urls.length > 0 ? data.urls : undefined,
                  timestamp: new Date(),
                };
              }
              return {
                id: msg.id,
                role: msg.role,
                content: msg.content,
                imageUrls: msg.imageUrls,
                timestamp: new Date(msg.timestamp),
              };
            });

            return { messages: updatedMessages };
          });
        }
      );

      if (response.success) {
        // Update final message content and URLs
        // response.message should already be the parsed final answer from API client
        const finalContent = response.message || accumulatedContent || "";
        const finalUrls = response.urls || accumulatedUrls;

        set((state) => {
          const updatedMessages = state.messages.map((msg) => {
            if (msg.id === assistantMessageId) {
              return {
                id: msg.id,
                role: msg.role,
                content: finalContent,
                imageUrls: finalUrls && finalUrls.length > 0 ? finalUrls : undefined,
                timestamp: new Date(msg.timestamp),
              };
            }
            return {
              id: msg.id,
              role: msg.role,
              content: msg.content,
              imageUrls: msg.imageUrls,
              timestamp: new Date(msg.timestamp),
            };
          });

          // Memory is now updated: includes user message + completed assistant response
          // This will be included in the next request automatically since it's built from messages array
          return {
            messages: updatedMessages,
            isLoading: false,
          };
        });
      } else {
        // Remove placeholder message on error
        set((state) => ({
          messages: state.messages.filter(
            (msg) => msg.id !== assistantMessageId
          ),
          isLoading: false,
          error: response.error
            ? normalizeErrorMessage(response.error)
            : "Failed to get response",
        }));
      }
    } catch (error) {
      // Remove placeholder message on error
      set((state) => ({
        messages: state.messages.filter((msg) => msg.id !== assistantMessageId),
        isLoading: false,
        error:
          error instanceof Error
            ? normalizeErrorMessage(error.message)
            : "An unexpected error occurred",
      }));
    }
  },

  addMessage: (message: Omit<Message, "id" | "timestamp">) => {
    const newMessage = createMessage(message.role, message.content);
    set((state) => ({
      messages: [...state.messages, newMessage],
    }));
  },

  updateLastMessage: (content: string) => {
    set((state) => {
      const messages = [...state.messages];
      const lastMessage = messages[messages.length - 1];
      if (lastMessage && lastMessage.role === "assistant") {
        messages[messages.length - 1] = {
          ...lastMessage,
          content,
        };
      }
      return { messages };
    });
  },

  clearMessages: () => {
    removeSessionId(); // Clear session ID when starting a new conversation
    set({ messages: [], error: null });
  },

  clearError: () => {
    set({ error: null });
  },
}));
