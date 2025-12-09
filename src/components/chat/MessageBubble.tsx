"use client";

import { Message } from "@/types";
import { useChatStore } from "@/store/chatStore";

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble = ({ message }: MessageBubbleProps) => {
  const isUser = message.role === "user";
  const isLoading = useChatStore((state) => state.isLoading);

  return (
    <div
      className={`flex ${
        isUser ? "justify-end" : "justify-start"
      } mb-3 sm:mb-4`}
    >
      <div
        className={`max-w-[85%] sm:max-w-xs md:max-w-md px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg break-words ${
          isUser
            ? "bg-gradient-to-r from-[rgb(var(--color-primary-gradient-start))] to-[rgb(var(--color-primary-gradient-end))] text-primary-foreground shadow-md"
            : "bg-muted text-muted-foreground"
        }`}
      >
        <p className="text-sm sm:text-base whitespace-pre-wrap leading-relaxed min-h-[1.5rem]">
          {message.content || (isLoading && !isUser ? "\u00A0" : "")}
        </p>
        <p className="text-xs mt-1.5 sm:mt-2 opacity-70">
          {message.timestamp.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
    </div>
  );
};
