"use client";

import { useEffect, useRef, useState } from "react";
import { useChatStore } from "@/store/chatStore";
import { useAuthStore } from "@/store/authStore";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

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
      {isAboutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setIsAboutOpen(false)}
        >
          <div
            className="bg-card border border-border rounded-xl sm:rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-border flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-bold text-card-foreground">
                About Illuresight
              </h2>
              <button
                onClick={() => setIsAboutOpen(false)}
                className="text-muted-foreground hover:text-foreground transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation"
                aria-label="Close"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-6">
              <div className="space-y-6">
                {/* Introduction */}
                <div>
                  <p className="text-sm sm:text-base text-card-foreground leading-relaxed">
                    Illuresight is an AI-powered assistant that combines insight, research, and illustration capabilities to help you get comprehensive answers to your questions.
                  </p>
                </div>

                {/* How to Use */}
                <div>
                  <h3 className="text-lg sm:text-xl font-semibold text-card-foreground mb-3">
                    How to Use
                  </h3>
                  <p className="text-sm sm:text-base text-card-foreground/90 leading-relaxed">
                    Simply type your question in the input field below and send it. The agent will automatically analyze your query and route it to the appropriate flow based on what you're asking.
                  </p>
                </div>

                {/* Three Flows */}
                <div>
                  <h3 className="text-lg sm:text-xl font-semibold text-card-foreground mb-4">
                    Agent Capabilities
                  </h3>
                  <p className="text-sm sm:text-base text-card-foreground/90 mb-4">
                    The Illuresight agent has three specialized flows:
                  </p>
                  
                  <div className="space-y-4">
                    {/* General Flow */}
                    <div className="bg-muted rounded-lg p-4 sm:p-5 border border-border">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-[rgb(var(--color-primary-gradient-start))] to-[rgb(var(--color-primary-gradient-end))] flex items-center justify-center text-primary-foreground font-bold text-sm">
                          1
                        </div>
                        <div className="flex-1">
                          <h4 className="text-base sm:text-lg font-semibold text-card-foreground mb-2">
                            General Questions & Image Generation
                          </h4>
                          <p className="text-sm sm:text-base text-card-foreground/80 leading-relaxed">
                            Ask any general knowledge question, and the agent will provide comprehensive answers. You can also request images, illustrations, diagrams, or visual explanations, and the agent will generate them for you.
                          </p>
                          <p className="text-xs sm:text-sm text-muted-foreground mt-2 italic">
                            Example: "What is photosynthesis?" or "Draw a diagram of the water cycle"
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Deep Analysis Flow */}
                    <div className="bg-muted rounded-lg p-4 sm:p-5 border border-border">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-[rgb(var(--color-primary-gradient-start))] to-[rgb(var(--color-primary-gradient-end))] flex items-center justify-center text-primary-foreground font-bold text-sm">
                          2
                        </div>
                        <div className="flex-1">
                          <h4 className="text-base sm:text-lg font-semibold text-card-foreground mb-2">
                            Deep Stock Analysis
                          </h4>
                          <p className="text-sm sm:text-base text-card-foreground/80 leading-relaxed">
                            Get comprehensive stock analysis including performance evaluation, trend analysis, investment insights, and detailed assessments. The agent performs deep research on stock data and provides thorough analysis.
                          </p>
                          <p className="text-xs sm:text-sm text-muted-foreground mt-2 italic">
                            Example: "Analyze AAPL stock performance" or "Should I invest in Tesla?"
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* News Flow */}
                    <div className="bg-muted rounded-lg p-4 sm:p-5 border border-border">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-[rgb(var(--color-primary-gradient-start))] to-[rgb(var(--color-primary-gradient-end))] flex items-center justify-center text-primary-foreground font-bold text-sm">
                          3
                        </div>
                        <div className="flex-1">
                          <h4 className="text-base sm:text-lg font-semibold text-card-foreground mb-2">
                            Current News & Updates
                          </h4>
                          <p className="text-sm sm:text-base text-card-foreground/80 leading-relaxed">
                            Stay updated with the latest news about stocks, companies, or any topic. The agent searches recent news articles and provides summaries of current events and developments.
                          </p>
                          <p className="text-xs sm:text-sm text-muted-foreground mt-2 italic">
                            Example: "What's the latest news about Apple?" or "Recent developments in AI technology"
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tips */}
                <div className="bg-muted/50 rounded-lg p-4 sm:p-5 border border-border">
                  <h4 className="text-base sm:text-lg font-semibold text-card-foreground mb-2">
                    💡 Tips
                  </h4>
                  <ul className="text-sm sm:text-base text-card-foreground/80 space-y-2 list-disc list-inside">
                    <li>The agent automatically determines which flow to use based on your question</li>
                    <li>Be specific in your questions for better results</li>
                    <li>You can combine multiple types of queries in a single conversation</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-4 border-t border-border">
              <button
                onClick={() => setIsAboutOpen(false)}
                className="w-full min-h-[44px] py-2.5 sm:py-3 px-4 rounded-lg font-medium text-primary-foreground bg-gradient-to-r from-[rgb(var(--color-primary-gradient-start))] to-[rgb(var(--color-primary-gradient-end))] hover:opacity-90 active:opacity-80 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-all touch-manipulation text-sm sm:text-base"
              >
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
