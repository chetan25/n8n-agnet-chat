"use client";

import { useEffect, useRef, useState } from "react";
import { useChatStore } from "@/store/chatStore";
import { useAuthStore } from "@/store/authStore";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { AboutModal } from "./AboutModal";

export const ChatInterface = () => {
  const messages = useChatStore((state) => state.messages);
  const isLoading = useChatStore((state) => state.isLoading);
  const error = useChatStore((state) => state.error);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const clearError = useChatStore((state) => state.clearError);
  const { secretKey, logout } = useAuthStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isAboutOpen, setIsAboutOpen] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (message: string) => {
    if (!secretKey) return;
    await sendMessage(message, secretKey);
  };

  return (
    <div className="flex flex-col h-screen bg-background dark:bg-background safe-area-inset overflow-hidden">
      {/* Header */}
      <header className="bg-card border-b border-border px-3 sm:px-4 py-2.5 sm:py-3 flex-shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold truncate tracking-tight bg-gradient-to-r from-[rgb(var(--color-primary-gradient-start))] via-[rgb(var(--color-primary-gradient-end))] to-[rgb(var(--color-primary-gradient-start))] bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">
            Illuresight
          </h1>
          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            <ThemeToggle variant="compact" />
            <button
              onClick={() => setIsAboutOpen(true)}
              className="text-xs sm:text-sm text-card-foreground hover:opacity-80 transition-opacity min-h-[44px] px-2 sm:px-3 touch-manipulation"
              aria-label="About"
            >
              About
            </button>
            <button
              onClick={() => {
                if (confirm("Are you sure you want to logout?")) {
                  logout();
                }
              }}
              className="text-xs sm:text-sm text-destructive hover:text-destructive/80 transition-colors min-h-[44px] px-2 sm:px-3 touch-manipulation"
              aria-label="Logout"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-3 sm:py-4 overscroll-contain">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full px-4">
            <div className="text-center max-w-sm">
              <p className="text-foreground text-base sm:text-lg font-semibold">
                Start a conversation with the agent
              </p>
              <p className="text-foreground/90 text-sm sm:text-base mt-2">
                Type a message below to begin
              </p>
            </div>
          </div>
        ) : (
          <div className="pb-2">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            {isLoading && (
              <div className="flex justify-start mb-4">
                <div className="bg-muted rounded-lg px-3 sm:px-4 py-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                    <div
                      className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
                      style={{ animationDelay: "0.1s" }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
                      style={{ animationDelay: "0.2s" }}
                    ></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="px-3 sm:px-4 py-2 bg-error text-error-foreground border-t border-border flex-shrink-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm flex-1 break-words">{error}</p>
            <button
              onClick={clearError}
              className="hover:opacity-70 transition-opacity min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation flex-shrink-0"
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Input */}
      <ChatInput
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        disabled={!secretKey}
      />

      {/* Footer */}
      <footer className="px-3 sm:px-4 py-2 sm:py-3 mt-2 sm:mt-3 border-t border-border bg-card flex-shrink-0">
        <p className="text-xs sm:text-sm text-muted-foreground text-center">
          Made with <span className="text-red-500">❤️</span> 2026
        </p>
      </footer>

      {/* About Modal */}
      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
    </div>
  );
};
