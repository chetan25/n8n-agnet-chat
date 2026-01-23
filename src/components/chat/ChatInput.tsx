"use client";

import { useState, FormEvent, KeyboardEvent, useRef, useEffect } from "react";

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  disabled?: boolean;
}

export const ChatInput = ({
  onSendMessage,
  isLoading,
  disabled = false,
}: ChatInputProps) => {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Reset textarea height when message is cleared
  useEffect(() => {
    if (message === "" && textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = "44px"; // Reset to minHeight
    }
  }, [message]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (message.trim() && !isLoading && !disabled) {
      onSendMessage(message.trim());
      setMessage("");
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (message.trim() && !isLoading && !disabled) {
        onSendMessage(message.trim());
        setMessage("");
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-border p-3 sm:p-4 bg-card flex-shrink-0 safe-area-inset-bottom"
    >
      <div className="flex gap-2 sm:gap-3 sm:gap-4">
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
          className="flex-1 resize-none rounded-lg border border-input bg-card text-input-foreground placeholder-muted-foreground px-3 sm:px-4 py-2.5 sm:py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent disabled:opacity-50 touch-manipulation"
          rows={1}
          disabled={isLoading || disabled}
          style={{
            minHeight: "44px",
            maxHeight: "120px",
            height: "44px",
          }}
          onInput={(e) => {
            const target = e.target as HTMLTextAreaElement;
            target.style.height = "auto";
            target.style.height = `${Math.min(target.scrollHeight, 120)}px`;
          }}
        />
        <button
          type="submit"
          disabled={!message.trim() || isLoading || disabled}
          className="px-4 sm:px-6 py-2.5 sm:py-3 min-w-[60px] sm:min-w-[80px] min-h-[44px] bg-gradient-to-r from-[rgb(var(--color-primary-gradient-start))] to-[rgb(var(--color-primary-gradient-end))] text-primary-foreground rounded-lg hover:opacity-90 active:opacity-80 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md touch-manipulation text-sm sm:text-base font-medium"
          aria-label="Send message"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mx-auto"></div>
          ) : (
            "Send"
          )}
        </button>
      </div>
    </form>
  );
};
