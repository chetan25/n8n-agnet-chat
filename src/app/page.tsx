"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import { ChatInterface } from "@/components/chat/ChatInterface";

export default function Home() {
  return (
    <AuthGuard>
      <ChatInterface />
    </AuthGuard>
  );
}
