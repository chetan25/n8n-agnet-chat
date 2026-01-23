"use client";

import { Message } from "@/types";
import { useChatStore } from "@/store/chatStore";
import { useState, useEffect } from "react";
import Image from "next/image";

interface MessageBubbleProps {
  message: Message;
}

// Helper function to convert Google Drive URLs to thumbnail format (more reliable)
const convertGoogleDriveUrl = (url: string): string => {
  if (!url || typeof url !== "string") return url;

  // Extract file ID from various Google Drive URL formats
  // Format 1: https://drive.google.com/file/d/FILE_ID/view?usp=drivesdk
  // Format 2: https://drive.google.com/uc?export=view&id=FILE_ID
  // Format 3: https://drive.google.com/open?id=FILE_ID
  const fileIdMatch =
    url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    url.match(/\/open\?id=([a-zA-Z0-9_-]+)/);

  if (fileIdMatch && fileIdMatch[1]) {
    // Use thumbnail API format which is more reliable for public files
    // sz=w1000 sets max width to 1000px, adjust as needed
    return `https://drive.google.com/thumbnail?id=${fileIdMatch[1]}&sz=w1000`;
  }

  return url;
};

export const MessageBubble = ({ message }: MessageBubbleProps) => {
  const isUser = message.role === "user";
  const isLoading = useChatStore((state) => state.isLoading);
  const [parsedContent, setParsedContent] = useState<{
    text: string;
    imageUrls?: string[];
  }>({ text: message.content, imageUrls: message.imageUrls });
  const [imageErrors, setImageErrors] = useState<Set<number>>(new Set());

  useEffect(() => {
    // Use content for text and imageUrls for images from the stream
    if (!isUser) {
      // Process image URLs - convert Google Drive URLs to thumbnail format
      const processedUrls = message.imageUrls
        ? message.imageUrls.map((url) => convertGoogleDriveUrl(url))
        : undefined;

      setParsedContent({
        text: message.content || "",
        imageUrls: processedUrls,
      });
    } else {
      setParsedContent({ text: message.content });
    }
  }, [message.content, message.imageUrls, isUser]);

  // Handle image errors
  const handleImageError = (index: number) => {
    setImageErrors((prev) => new Set(prev).add(index));
  };

  const isEmptyAssistantPlaceholder =
    !isUser &&
    isLoading &&
    !parsedContent.text &&
    (!parsedContent.imageUrls || parsedContent.imageUrls.length === 0);

  if (isEmptyAssistantPlaceholder) {
    return null;
  }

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
        {/* Render images sequentially if URLs are present */}
        {!isUser &&
          parsedContent.imageUrls &&
          parsedContent.imageUrls.map((imageUrl, index) => {
            if (imageErrors.has(index)) {
              return null; // Skip images that failed to load
            }
            return (
              <div
                key={`${message.id}-image-${index}`}
                className="mb-2 sm:mb-3 relative w-full rounded-lg overflow-hidden"
                style={{ minHeight: "200px", maxHeight: "500px" }}
              >
                <Image
                  src={imageUrl}
                  alt={`Generated image ${index + 1}`}
                  fill
                  className="object-contain rounded-lg"
                  unoptimized
                  onError={() => {
                    handleImageError(index);
                  }}
                />
              </div>
            );
          })}

        {/* Render text content - only if we have text and it's not raw JSON */}
        {parsedContent.text && (
          <p className="text-sm sm:text-base whitespace-pre-wrap leading-relaxed min-h-[1.5rem]">
            {parsedContent.text}
          </p>
        )}

        {/* Show placeholder during loading */}
        {!parsedContent.text &&
          (!parsedContent.imageUrls || parsedContent.imageUrls.length === 0) &&
          isLoading &&
          !isUser && (
            <p className="text-sm sm:text-base whitespace-pre-wrap leading-relaxed min-h-[1.5rem]">
              {"\u00A0"}
            </p>
          )}

        {/* Don't render raw JSON - if we have no parsed content and content looks like JSON, show nothing */}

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
