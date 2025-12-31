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
    imageUrl?: string;
  }>({ text: message.content });
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    // Try to parse JSON response format: {"answer": "...", "url": "..."}
    if (!isUser && message.content) {
      let contentToParse = message.content.trim();

      // Function to extract first complete JSON object from string
      const extractFirstJSON = (str: string): string | null => {
        let braceCount = 0;
        let startIndex = -1;

        for (let i = 0; i < str.length; i++) {
          if (str[i] === "{") {
            if (startIndex === -1) {
              startIndex = i;
            }
            braceCount++;
          } else if (str[i] === "}") {
            braceCount--;
            if (braceCount === 0 && startIndex !== -1) {
              // Found complete JSON object
              return str.substring(startIndex, i + 1);
            }
          }
        }
        return null;
      };

      // Find first JSON object (handles "General{...}General{...}" case)
      const jsonStr = extractFirstJSON(contentToParse);

      if (jsonStr) {
        try {
          // Parse the JSON object
          const parsed = JSON.parse(jsonStr);

          // Check if it has answer/url fields
          if (
            parsed &&
            typeof parsed === "object" &&
            (parsed.answer !== undefined || parsed.url !== undefined)
          ) {
            const imageUrl = parsed.url || parsed.img;
            // Convert Google Drive URLs to thumbnail format for better reliability
            const processedUrl = imageUrl
              ? convertGoogleDriveUrl(imageUrl)
              : undefined;

            setParsedContent({
              text: parsed.answer || parsed.description || "",
              imageUrl: processedUrl,
            });
            setImageError(false); // Reset error state when URL changes
            return;
          }
        } catch (e) {
          // JSON parsing failed - might be due to literal \n characters in the string
          // Try replacing literal \n with actual newlines
          try {
            // Replace literal backslash-n with actual newline
            let cleanedJson = jsonStr
              .replace(/\\n/g, "\n")
              .replace(/\\t/g, "\t");

            const parsed = JSON.parse(cleanedJson);
            if (
              parsed &&
              typeof parsed === "object" &&
              (parsed.answer !== undefined || parsed.url !== undefined)
            ) {
              const imageUrl = parsed.url || parsed.img;
              // Convert Google Drive URLs to thumbnail format for better reliability
              const processedUrl = imageUrl
                ? convertGoogleDriveUrl(imageUrl)
                : undefined;

              setParsedContent({
                text: parsed.answer || parsed.description || "",
                imageUrl: processedUrl,
              });
              setImageError(false); // Reset error state when URL changes
              return;
            }
          } catch (e2) {
            // Still failed, fall through
          }
        }
      }

      // If content looks like JSON (starts with { or contains JSON-like structure), don't render raw
      const looksLikeJSON =
        contentToParse.includes("{") &&
        contentToParse.includes("}") &&
        (contentToParse.includes('"answer"') ||
          contentToParse.includes('"url"') ||
          contentToParse.includes('"description"') ||
          contentToParse.includes('"img"'));

      if (looksLikeJSON) {
        // It's JSON-like but we couldn't parse it, don't show raw content
        setParsedContent({ text: "", imageUrl: undefined });
      } else {
        // Regular text content
        setParsedContent({ text: message.content, imageUrl: message.imageUrl });
      }
    } else {
      setParsedContent({ text: message.content });
    }
  }, [message.content, message.imageUrl, isUser]);

  // Reset image error when imageUrl changes
  useEffect(() => {
    setImageError(false);
  }, [parsedContent.imageUrl]);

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
        {/* Render image if URL is present */}
        {!isUser && parsedContent.imageUrl && !imageError && (
          <div
            className="mb-2 sm:mb-3 relative w-full rounded-lg overflow-hidden"
            style={{ minHeight: "200px", maxHeight: "500px" }}
          >
            <Image
              src={parsedContent.imageUrl}
              alt="Generated image"
              fill
              className="object-contain rounded-lg"
              unoptimized
              onError={() => {
                // Set error state to hide image
                setImageError(true);
              }}
            />
          </div>
        )}

        {/* Render text content - only if we have text and it's not raw JSON */}
        {parsedContent.text && (
          <p className="text-sm sm:text-base whitespace-pre-wrap leading-relaxed min-h-[1.5rem]">
            {parsedContent.text}
          </p>
        )}

        {/* Show placeholder during loading */}
        {!parsedContent.text &&
          !parsedContent.imageUrl &&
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
