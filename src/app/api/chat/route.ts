import { NextRequest } from "next/server";
import { ChatRequest } from "@/types";

const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL || "";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, secretKey }: ChatRequest = body;

    if (!message || !secretKey) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Message and secret key are required",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Call N8N webhook with streaming support
    if (!N8N_WEBHOOK_URL) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Server configuration error: N8N_WEBHOOK_URL not set",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    try {
      const payload = {
        input: message,
      };

      const n8nResponse = await fetch(N8N_WEBHOOK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0 (compatible; Next.js/14.0)",
          Origin: "https://n8n.srv1047512.hstgr.cloud",
          Referer: "https://n8n.srv1047512.hstgr.cloud/",
        },
        body: JSON.stringify(payload),
      });

      // Handle 403 specifically with detailed debugging
      if (n8nResponse.status === 403) {
        const errorText = await n8nResponse.text();
        const responseHeaders = Object.fromEntries(
          n8nResponse.headers.entries()
        );

        console.error("N8N 403 Forbidden - Full Details:", {
          url: N8N_WEBHOOK_URL,
          method: "POST",
          status: n8nResponse.status,
          statusText: n8nResponse.statusText,
          responseHeaders,
          responseBody: errorText,
          payload,
        });

        let errorMessage = `N8N webhook returned 403 Forbidden.\n\n`;
        errorMessage += `Possible causes:\n`;
        errorMessage += `1. Webhook workflow is not active\n`;
        errorMessage += `2. Webhook requires authentication (check N8N webhook node settings)\n`;
        errorMessage += `3. IP restrictions enabled\n`;
        errorMessage += `4. Webhook path mismatch\n`;
        errorMessage += `5. N8N security settings blocking the request\n\n`;
        errorMessage += `Response: ${errorText || "No error message"}`;

        return new Response(
          JSON.stringify({
            success: false,
            error: errorMessage,
            debug: {
              url: N8N_WEBHOOK_URL,
              status: n8nResponse.status,
              headers: responseHeaders,
            },
          }),
          {
            status: 403,
            headers: { "Content-Type": "application/json" },
          }
        );
      }

      if (!n8nResponse.ok) {
        const errorText = await n8nResponse.text();
        throw new Error(
          `N8N webhook error: ${n8nResponse.status} ${n8nResponse.statusText} - ${errorText}`
        );
      }

      // Check if response is streaming (text/event-stream or chunked)
      const contentType = n8nResponse.headers.get("content-type") || "";
      const transferEncoding = n8nResponse.headers.get("transfer-encoding");
      const isStreaming =
        contentType.includes("text/event-stream") ||
        transferEncoding === "chunked";

      if (isStreaming && n8nResponse.body) {
        // Handle streaming response
        const reader = n8nResponse.body.getReader();
        const decoder = new TextDecoder();
        const encoder = new TextEncoder();

        const stream = new ReadableStream({
          async start(controller) {
            let buffer = "";
            let finalOutput = "";
            let chunkCount = 0;

            try {
              while (true) {
                const { done, value } = await reader.read();

                if (done) {
                  // Send final message with done flag
                  controller.enqueue(
                    encoder.encode(
                      `data: ${JSON.stringify({
                        content: finalOutput,
                        message: finalOutput,
                        done: true,
                        success: true,
                      })}\n\n`
                    )
                  );
                  controller.close();
                  break;
                }

                chunkCount++;
                // Decode chunk
                const decodedChunk = decoder.decode(value, { stream: true });
                buffer += decodedChunk;
                const lines = buffer.split("\n");
                buffer = lines.pop() || ""; // Keep incomplete line in buffer

                for (const line of lines) {
                  if (line.startsWith("data: ")) {
                    const jsonStr = line.slice(6);
                    try {
                      const data = JSON.parse(jsonStr);

                      // Extract content field from streaming data (primary field)
                      let chunkContent = "";
                      if (data.content !== undefined) {
                        chunkContent =
                          typeof data.content === "string"
                            ? data.content
                            : JSON.stringify(data.content);
                        console.log("📤 Content:", chunkContent);
                        // Accumulate content (append for streaming)
                        finalOutput += chunkContent;
                        // Stream this chunk to frontend immediately
                        controller.enqueue(
                          encoder.encode(
                            `data: ${JSON.stringify({
                              content: chunkContent,
                              done: false,
                            })}\n\n`
                          )
                        );
                      } else if (data.output || data.response || data.message) {
                        // Fallback to other fields
                        const extracted =
                          data.output || data.response || data.message;
                        console.log("📤 Content:", extracted);
                        finalOutput += extracted;
                        controller.enqueue(
                          encoder.encode(
                            `data: ${JSON.stringify({
                              content: extracted,
                              done: false,
                            })}\n\n`
                          )
                        );
                      } else if (typeof data === "string") {
                        console.log("📤 Content:", data);
                        finalOutput += data;
                        controller.enqueue(
                          encoder.encode(
                            `data: ${JSON.stringify({
                              content: data,
                              done: false,
                            })}\n\n`
                          )
                        );
                      } else if (data.data) {
                        // Handle nested data
                        const nestedData =
                          typeof data.data === "string"
                            ? data.data
                            : JSON.stringify(data.data);
                        console.log("📤 Content:", nestedData);
                        finalOutput += nestedData;
                        controller.enqueue(
                          encoder.encode(
                            `data: ${JSON.stringify({
                              content: nestedData,
                              done: false,
                            })}\n\n`
                          )
                        );
                      } else {
                        const fullData = JSON.stringify(data);
                        console.log("📤 Content:", fullData);
                        finalOutput += fullData;
                        controller.enqueue(
                          encoder.encode(
                            `data: ${JSON.stringify({
                              content: fullData,
                              done: false,
                            })}\n\n`
                          )
                        );
                      }
                    } catch (e) {
                      // If not JSON, treat as plain text
                      const text = line.replace(/^data: /, "");
                      if (text.trim()) {
                        console.log("📤 Content:", text);
                        finalOutput += text;
                        controller.enqueue(
                          encoder.encode(
                            `data: ${JSON.stringify({
                              content: text,
                              done: false,
                            })}\n\n`
                          )
                        );
                      }
                    }
                  } else if (line.trim() && !line.startsWith(":")) {
                    // Handle lines that might contain JSON object + text content
                    // Example: {"type":"begin","metadata":{...}}**STOCK: AAPL - Apple Inc.**
                    let contentToStream = "";

                    // Try to find and parse JSON object at the start
                    const jsonMatch = line.match(/^(\{.*?\})(.*)$/);
                    if (jsonMatch) {
                      try {
                        const jsonPart = jsonMatch[1];
                        const textPart = jsonMatch[2];
                        const parsedJson = JSON.parse(jsonPart);

                        // If JSON has content field, use it; otherwise use text after JSON
                        if (parsedJson.content !== undefined) {
                          contentToStream =
                            typeof parsedJson.content === "string"
                              ? parsedJson.content
                              : JSON.stringify(parsedJson.content);
                        } else if (textPart.trim()) {
                          // Use text after JSON object
                          contentToStream = textPart;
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
                            contentToStream =
                              typeof parsedLine.content === "string"
                                ? parsedLine.content
                                : JSON.stringify(parsedLine.content);
                          }
                        } catch (e2) {
                          // Not JSON at all, use as plain text
                          contentToStream = line;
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
                          contentToStream =
                            typeof parsedLine.content === "string"
                              ? parsedLine.content
                              : JSON.stringify(parsedLine.content);
                        } else {
                          // JSON object without content field, skip it (it's metadata)
                          contentToStream = "";
                        }
                      } catch (e) {
                        // Not JSON, treat as plain text
                        contentToStream = line;
                      }
                    }

                    // Only stream if we have actual content (not just metadata)
                    if (contentToStream) {
                      console.log("📤 Content:", contentToStream);
                      finalOutput += contentToStream;
                      controller.enqueue(
                        encoder.encode(
                          `data: ${JSON.stringify({
                            content: contentToStream,
                            done: false,
                          })}\n\n`
                        )
                      );
                    }
                  }
                }
              }
            } catch (error) {
              console.error("❌ Streaming error:", error);
              controller.error(error);
            }
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
            "X-Accel-Buffering": "no", // Disable buffering for nginx
          },
        });
      } else {
        // Handle non-streaming response
        const textData = await n8nResponse.text();

        let n8nData;
        if (contentType.includes("application/json")) {
          try {
            n8nData = JSON.parse(textData);
          } catch (parseError) {
            console.error("JSON parse error:", parseError);
            const jsonMatch = textData.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              try {
                n8nData = JSON.parse(jsonMatch[0]);
              } catch {
                n8nData = textData;
              }
            } else {
              n8nData = textData;
            }
          }
        } else {
          try {
            n8nData = JSON.parse(textData);
          } catch {
            n8nData = textData;
          }
        }

        // Extract the response message from N8N
        let responseMessage = "";

        if (typeof n8nData === "string") {
          responseMessage = n8nData;
          console.log("📤 Content:", responseMessage);
        } else if (n8nData?.content) {
          // Prioritize content field
          responseMessage =
            typeof n8nData.content === "string"
              ? n8nData.content
              : JSON.stringify(n8nData.content);
          console.log("📤 Content:", responseMessage);
        } else if (n8nData?.output || n8nData?.response || n8nData?.message) {
          responseMessage =
            n8nData.output || n8nData.response || n8nData.message;
          console.log("📤 Content:", responseMessage);
        } else if (Array.isArray(n8nData) && n8nData.length > 0) {
          const firstItem = n8nData[0];
          responseMessage =
            firstItem?.content ||
            firstItem?.output ||
            firstItem?.response ||
            firstItem?.message ||
            JSON.stringify(firstItem);
          console.log("📤 Content:", responseMessage);
        } else {
          responseMessage = JSON.stringify(n8nData, null, 2);
          console.log("📤 Content:", responseMessage);
        }

        return new Response(
          JSON.stringify({
            success: true,
            message: responseMessage,
            content: responseMessage, // Also include content field for consistency
            done: true,
          }),
          {
            headers: { "Content-Type": "application/json" },
          }
        );
      }
    } catch (n8nError) {
      console.error("N8N webhook error:", n8nError);
      return new Response(
        JSON.stringify({
          success: false,
          error:
            n8nError instanceof Error
              ? n8nError.message
              : "Failed to connect to N8N workflow",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: "An error occurred while processing your message",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
