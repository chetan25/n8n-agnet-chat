import {
  LoginCredentials,
  AuthResponse,
  ChatRequest,
  ChatResponse,
} from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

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
      throw new Error(error.error || "Request failed");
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
    onStream?: (chunk: string) => void
  ): Promise<ChatResponse & { success: boolean; error?: string }> {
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
      throw new Error(error.error || "Request failed");
    }

    // Check if response is streaming
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("text/event-stream")) {
      // Handle streaming response
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let finalMessage = "";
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

              // Prioritize content field for streaming
              if (data.content !== undefined) {
                // Accumulate content chunks
                finalMessage += data.content;
                // Call stream callback IMMEDIATELY with accumulated content
                if (onStream) {
                  try {
                    onStream(finalMessage);
                  } catch (error) {
                    // Silently handle callback errors
                  }
                }
              } else if (data.message) {
                // Fallback to message field
                finalMessage = data.message;
                if (onStream) {
                  try {
                    onStream(data.message);
                  } catch (error) {
                    // Silently handle callback errors
                  }
                }
              }

              if (data.done) {
                return {
                  success: true,
                  message: finalMessage,
                  done: true,
                };
              }
            } catch (e) {
              // Not JSON, treat as plain text
              const text = line.replace(/^data: /, "").trim();
              if (text) {
                finalMessage += text;
                if (onStream) {
                  try {
                    onStream(finalMessage);
                  } catch (error) {
                    // Silently handle callback errors
                  }
                }
              }
            }
          } else if (line.trim() && !line.startsWith(":")) {
            // Handle lines that might contain JSON object + text content
            // Example: {"type":"begin","metadata":{...}}**STOCK: AAPL - Apple Inc.**
            let contentToAdd = "";

            // Try to find and parse JSON object at the start
            const jsonMatch = line.match(/^(\{.*?\})(.*)$/);
            if (jsonMatch) {
              try {
                const jsonPart = jsonMatch[1];
                const textPart = jsonMatch[2];
                const parsedJson = JSON.parse(jsonPart);

                // If JSON has content field, use it; otherwise use text after JSON
                if (parsedJson.content !== undefined) {
                  contentToAdd =
                    typeof parsedJson.content === "string"
                      ? parsedJson.content
                      : JSON.stringify(parsedJson.content);
                } else if (textPart.trim()) {
                  // Use text after JSON object
                  contentToAdd = textPart;
                }
                // If no content and no text, skip (it's just metadata)
              } catch (e) {
                // JSON parse failed, try parsing entire line
                try {
                  const parsedLine = JSON.parse(line);
                  if (
                    parsedLine &&
                    typeof parsedLine === "object" &&
                    parsedLine.content !== undefined
                  ) {
                    contentToAdd =
                      typeof parsedLine.content === "string"
                        ? parsedLine.content
                        : JSON.stringify(parsedLine.content);
                  }
                } catch (e2) {
                  // Not JSON at all, use as plain text
                  contentToAdd = line;
                }
              }
            } else {
              // No JSON object found, try parsing entire line as JSON
              try {
                const parsedLine = JSON.parse(line);
                if (
                  parsedLine &&
                  typeof parsedLine === "object" &&
                  parsedLine.content !== undefined
                ) {
                  contentToAdd =
                    typeof parsedLine.content === "string"
                      ? parsedLine.content
                      : JSON.stringify(parsedLine.content);
                }
                // If JSON object without content field, skip it (it's metadata)
              } catch (e) {
                // Not JSON, treat as plain text
                contentToAdd = line;
              }
            }

            // Only add if we have actual content (not just metadata)
            if (contentToAdd) {
              finalMessage += contentToAdd;
              if (onStream) {
                try {
                  onStream(finalMessage);
                } catch (error) {
                  // Silently handle callback errors
                }
              }
            }
          }
        }
      }
      return {
        success: true,
        message: finalMessage || "",
        done: true,
      };
    } else {
      // Non-streaming response
      const jsonData = await response.json();

      // Ensure we have a message field
      if (jsonData.success && !jsonData.message && jsonData.content) {
        jsonData.message = jsonData.content;
      }

      return jsonData;
    }
  }
}

export const apiClient = new ApiClient();

export const authApi = {
  login: (credentials: LoginCredentials) => apiClient.login(credentials),
  validate: (secretKey: string) => apiClient.validate(secretKey),
};

export const chatApi = {
  sendMessage: (request: ChatRequest, onStream?: (chunk: string) => void) =>
    apiClient.sendMessage(request, onStream),
};
