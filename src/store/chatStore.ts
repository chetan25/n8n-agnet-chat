import { create } from "zustand";
import { ChatState, Message, ChatRequest } from "@/types";
import { chatApi } from "@/lib/api";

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

      const response = await chatApi.sendMessage(
        { message, secretKey },
        (chunk: string) => {
          // Update message as chunks arrive (for streaming)
          accumulatedContent = chunk;

          if (!chunk || chunk.length === 0) {
            return;
          }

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
                content: chunk,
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
                  content: chunk,
                  timestamp: new Date(),
                };
              }
              return {
                id: msg.id,
                role: msg.role,
                content: msg.content,
                timestamp: new Date(msg.timestamp),
              };
            });

            return { messages: updatedMessages };
          });
        }
      );

      if (response.success) {
        // Update final message content (use message field or keep accumulated content)
        const finalContent = response.message || accumulatedContent || "";

        set((state) => {
          const updatedMessages = state.messages.map((msg) => {
            if (msg.id === assistantMessageId) {
              return {
                id: msg.id,
                role: msg.role,
                content: finalContent,
                timestamp: new Date(msg.timestamp),
              };
            }
            return {
              id: msg.id,
              role: msg.role,
              content: msg.content,
              timestamp: new Date(msg.timestamp),
            };
          });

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
          error: response.error || "Failed to get response",
        }));
      }
    } catch (error) {
      // Remove placeholder message on error
      set((state) => ({
        messages: state.messages.filter((msg) => msg.id !== assistantMessageId),
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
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
    set({ messages: [], error: null });
  },

  clearError: () => {
    set({ error: null });
  },
}));
