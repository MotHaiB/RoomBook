"use client";

import { ChatComposer } from "./ChatComposer";
import { ChatHeader, NewChatButton } from "./ChatHeader";
import { ChatThread } from "./ChatThread";
import { useChat } from "./useChat";

/**
 * S7 – khung chat chiếm trọn vùng giữa top nav và bottom tab bar (mobile), hoặc cột giữa dưới top nav (desktop).
 * `fixed` để ô nhập luôn nằm ở thumb zone, danh sách tin cuộn bên trong.
 */
export function AssistantView() {
  const chat = useChat();
  return (
    <main className="fixed inset-x-0 top-14 bottom-[calc(4rem+env(safe-area-inset-bottom))] flex justify-center bg-background md:top-16 md:bottom-0 md:px-6 md:py-6">
      <section
        aria-label="Trợ lý đặt phòng"
        className="flex w-full max-w-thread flex-col overflow-hidden bg-surface md:rounded-card md:border md:border-border md:shadow-card"
      >
        <ChatHeader
          as="h1"
          actions={chat.messages.length > 0 && <NewChatButton onClick={chat.reset} disabled={chat.loading} />}
        />
        <ChatThread
          messages={chat.messages}
          loading={chat.loading}
          error={chat.error}
          onSend={chat.send}
          onRetry={chat.retry}
        />
        <ChatComposer onSend={chat.send} busy={chat.loading} />
      </section>
    </main>
  );
}
