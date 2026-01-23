import {
  LoginCredentials,
  AuthResponse,
  ChatRequest,
  ChatResponse,
} from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

const GENERIC_SERVICE_DOWN_MESSAGE =
  "Service is temporarily unavailable. Please try again later.";

export const normalizeErrorMessage = (message: string): string => {
  const normalized = message.replace(/\s+/g, " ").trim();
  if (/tenant\s*or\s*user\s*not\s*found/i.test(normalized)) {
    return GENERIC_SERVICE_DOWN_MESSAGE;
  }
  return message;
};

const normalizeAssistantContent = (content: string): string => {
  const normalized = content.replace(/\s+/g, " ").trim();
  if (/tenant\s*or\s*user\s*not\s*found/i.test(normalized)) {
    return GENERIC_SERVICE_DOWN_MESSAGE;
  }
  return content;
};

// Helper function to extract final answer and URL from content
// Filters out intermediate steps and only returns the final answer
const extractFinalAnswer = (
  contentStr: string
): { answer: string; url: string | null } => {
  let answer = "";
  let url: string | null = null;

  try {
    // Try to find JSON object with "answer" key wrapped in markdown code fences
    // Pattern: ```json\n{... "answer": ...}\n```
    const markdownJsonMatch = contentStr.match(
      /```json\s*(\{[\s\S]*?\})\s*```/
    );
    if (markdownJsonMatch) {
      let agentJsonStr = markdownJsonMatch[1]
        .replace(/\\n/g, "\n")
        .replace(/\\"/g, '"')
        .replace(/\\t/g, "\t")
        .trim();

      try {
        const agentResponse = JSON.parse(agentJsonStr);
        if (agentResponse.answer !== undefined) {
          answer =
            typeof agentResponse.answer === "string"
              ? agentResponse.answer
              : JSON.stringify(agentResponse.answer);
          url =
            agentResponse.url && agentResponse.url !== null
              ? agentResponse.url
              : null;
          return { answer, url };
        }
      } catch (e) {
        // Continue to try other patterns
      }
    }

    // Try to find JSON object with "answer" key without markdown (direct JSON)
    const directJsonMatch = contentStr.match(/\{"answer"\s*:\s*"[^"]*"[^}]*\}/);
    if (directJsonMatch) {
      try {
        const agentResponse = JSON.parse(directJsonMatch[0]);
        if (agentResponse.answer !== undefined) {
          answer =
            typeof agentResponse.answer === "string"
              ? agentResponse.answer
              : JSON.stringify(agentResponse.answer);
          url =
            agentResponse.url && agentResponse.url !== null
              ? agentResponse.url
              : null;
          return { answer, url };
        }
      } catch (e) {
        // Continue
      }
    }

    // Try parsing entire content as JSON (if it's a single JSON object)
    try {
      const parsed = JSON.parse(contentStr);
      if (parsed.answer !== undefined) {
        answer =
          typeof parsed.answer === "string"
            ? parsed.answer
            : JSON.stringify(parsed.answer);
        url = parsed.url && parsed.url !== null ? parsed.url : null;
        return { answer, url };
      }
    } catch (e) {
      // Not a single JSON object, continue
    }

    // Try to find the last JSON object with "answer" field (agent response is usually last)
    // Filter out intermediate steps that don't have "answer"
    const allJsonMatches = contentStr.match(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g);
    if (allJsonMatches && allJsonMatches.length > 0) {
      // Check each JSON object from the end (final answer is usually last)
      for (let i = allJsonMatches.length - 1; i >= 0; i--) {
        try {
          const parsed = JSON.parse(allJsonMatches[i]);
          // Only consider JSON objects that have "answer" field (final response)
          // Skip intermediate steps like {"selectedAgent": ..., "memory": ..., "context": ...}
          if (parsed.answer !== undefined) {
            answer =
              typeof parsed.answer === "string"
                ? parsed.answer
                : JSON.stringify(parsed.answer);
            url = parsed.url && parsed.url !== null ? parsed.url : null;
            return { answer, url };
          }
        } catch (e) {
          // Continue to next match
        }
      }
    }
  } catch {
    // If parsing fails, return empty - will use original content
  }

  return { answer, url };
};

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const config: RequestInit = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(url, config);

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        error: `HTTP error! status: ${response.status}`,
      }));
      throw new Error(normalizeErrorMessage(error.error || "Request failed"));
    }

    return response.json();
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    return this.request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  }

  async validate(secretKey: string): Promise<AuthResponse> {
    return this.request<AuthResponse>("/auth/validate", {
      method: "POST",
      body: JSON.stringify({ secretKey }),
    });
  }

  async sendMessage(
    request: ChatRequest,
    onStream?: (data: { content: string; urls: string[] }) => void
  ): Promise<
    ChatResponse & { success: boolean; error?: string; urls?: string[] }
  > {
    const url = `${API_BASE_URL}/chat`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        error: `HTTP error! status: ${response.status}`,
      }));
      throw new Error(normalizeErrorMessage(error.error || "Request failed"));
    }

    // Check if response is streaming
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("text/event-stream")) {
      // Handle streaming response
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let finalMessage = "";
      const accumulatedUrls: string[] = [];
      let buffer = "";
      let chunkCount = 0;

      if (!reader) {
        throw new Error("Stream reader not available");
      }

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        chunkCount++;
        const decodedChunk = decoder.decode(value, { stream: true });
        buffer += decodedChunk;
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const jsonStr = line.slice(6);
            try {
              const data = JSON.parse(jsonStr);

              // Extract content for streaming text
              let chunkToAdd = "";
              let urlToAdd: string | null = null;

              if (data.content !== undefined) {
                const contentStr =
                  typeof data.content === "string"
                    ? data.content
                    : JSON.stringify(data.content);
                // Accumulate raw content for final parsing
                finalMessage += contentStr;

                // Try to extract answer from accumulated content
                const extracted = extractFinalAnswer(finalMessage);
                const currentContent = extracted.answer || finalMessage;
                chunkToAdd = normalizeAssistantContent(currentContent);
                if (extracted.url) {
                  urlToAdd = extracted.url;
                  if (!accumulatedUrls.includes(extracted.url)) {
                    accumulatedUrls.push(extracted.url);
                  }
                }
              } else if (data.message !== undefined) {
                const messageStr =
                  typeof data.message === "string"
                    ? data.message
                    : JSON.stringify(data.message);
                finalMessage += messageStr;

                // Try to extract answer from accumulated content
                const extracted = extractFinalAnswer(finalMessage);
                const currentContent = extracted.answer || finalMessage;
                chunkToAdd = normalizeAssistantContent(currentContent);
                if (extracted.url) {
                  urlToAdd = extracted.url;
                  if (!accumulatedUrls.includes(extracted.url)) {
                    accumulatedUrls.push(extracted.url);
                  }
                }
              }

              // Extract url key for images (if not already extracted from answer)
              if (
                data.url !== undefined &&
                data.url !== null &&
                data.url !== ""
              ) {
                const urlValue =
                  typeof data.url === "string" ? data.url : String(data.url);
                if (!accumulatedUrls.includes(urlValue)) {
                  accumulatedUrls.push(urlValue);
                  urlToAdd = urlValue;
                }
              }

              // Extract urls array (final URLs from done message)
              if (data.urls && Array.isArray(data.urls)) {
                data.urls.forEach((url: string) => {
                  if (url && !accumulatedUrls.includes(url)) {
                    accumulatedUrls.push(url);
                  }
                });
              }

              // Only call stream callback if we have valid answer content or a URL
              if (onStream && (chunkToAdd || urlToAdd)) {
                try {
                  onStream({
                    content: normalizeAssistantContent(
                      chunkToAdd || finalMessage
                    ),
                    urls: [...accumulatedUrls],
                  });
                } catch (error) {
                  // Silently handle callback errors
                }
              }

              if (data.done) {
                // Extract final answer from accumulated output
                const extracted = extractFinalAnswer(finalMessage);
                const finalContent = normalizeAssistantContent(
                  extracted.answer || finalMessage
                );
                const finalImageUrl =
                  extracted.url ||
                  (accumulatedUrls.length > 0 ? accumulatedUrls[0] : null);

                return {
                  success: true,
                  message: finalContent,
                  urls: finalImageUrl
                    ? [finalImageUrl]
                    : accumulatedUrls.length > 0
                    ? accumulatedUrls
                    : undefined,
                  done: true,
                };
              }
            } catch (e) {
              // If not JSON, treat as plain text
              const text = line.replace(/^data: /, "").trim();
              if (text) {
                finalMessage += text;

                // Try to extract answer from accumulated content
                const extracted = extractFinalAnswer(finalMessage);
                const currentContent = extracted.answer || finalMessage;
                if (currentContent && onStream) {
                  try {
                    onStream({
                      content: normalizeAssistantContent(currentContent),
                      urls: extracted.url
                        ? [...accumulatedUrls, extracted.url]
                        : [...accumulatedUrls],
                    });
                  } catch (error) {
                    // Silently handle callback errors
                  }
                }
              }
            }
          } else if (line.trim() && !line.startsWith(":")) {
            // Accumulate line content
            finalMessage += line;

            // Try to extract answer from accumulated content
            const extracted = extractFinalAnswer(finalMessage);
            const currentContent = extracted.answer || finalMessage;
            if (currentContent && onStream) {
              try {
                onStream({
                  content: normalizeAssistantContent(currentContent),
                  urls: extracted.url
                    ? [...accumulatedUrls, extracted.url]
                    : [...accumulatedUrls],
                });
              } catch (error) {
                // Silently handle callback errors
              }
            }
          }
        }
      }

      // Extract final answer from accumulated output
      const extracted = extractFinalAnswer(finalMessage);
      const finalContent = normalizeAssistantContent(
        extracted.answer || finalMessage
      );
      const finalImageUrl =
        extracted.url ||
        (accumulatedUrls.length > 0 ? accumulatedUrls[0] : null);

      return {
        success: true,
        message: finalContent,
        urls: finalImageUrl
          ? [finalImageUrl]
          : accumulatedUrls.length > 0
          ? accumulatedUrls
          : undefined,
        done: true,
      };
    } else {
      // Non-streaming response
      const jsonData = await response.json();

      // Convert response to string for parsing
      const contentStr =
        typeof jsonData === "string"
          ? jsonData
          : jsonData?.content ||
            jsonData?.message ||
            jsonData?.output ||
            jsonData?.response ||
            JSON.stringify(jsonData);

      // Extract final answer and URL
      const extracted = extractFinalAnswer(contentStr);

      if (extracted.answer) {
        // Use extracted answer (filters out intermediate steps)
        return {
          ...jsonData,
          success: true,
          message: normalizeAssistantContent(extracted.answer),
          content: normalizeAssistantContent(extracted.answer),
          urls: extracted.url ? [extracted.url] : jsonData.urls,
        };
      } else {
        // Fallback to original content if no answer found
        // Handle both content and message fields from N8N response
        if (jsonData.success) {
          if (jsonData.content !== undefined && !jsonData.message) {
            jsonData.message = jsonData.content;
          } else if (jsonData.message !== undefined && !jsonData.content) {
            jsonData.content = jsonData.message;
          } else if (jsonData.content && jsonData.message) {
            // Both present - use content as primary, but keep message for compatibility
            jsonData.message = jsonData.content;
          }
        }
        if (jsonData?.message) {
          jsonData.message = normalizeAssistantContent(jsonData.message);
        }
        if (jsonData?.content) {
          jsonData.content = normalizeAssistantContent(jsonData.content);
        }
        return jsonData;
      }
    }
  }
}

export const apiClient = new ApiClient();

export const authApi = {
  login: (credentials: LoginCredentials) => apiClient.login(credentials),
  validate: (secretKey: string) => apiClient.validate(secretKey),
};

export const chatApi = {
  sendMessage: (
    request: ChatRequest,
    onStream?: (data: { content: string; urls: string[] }) => void
  ) => apiClient.sendMessage(request, onStream),
};
