"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChatComposer } from "./chat/ChatComposer";
import { ChatHeader, CloseChatButton, NewChatButton } from "./chat/ChatHeader";
import { ChatThread } from "./chat/ChatThread";
import { useChat } from "./chat/useChat";
import { Icon } from "./ui/Icon";

export { BOOKINGS_CHANGED_EVENT } from "./chat/useChat";

/**
 * Nút chat nổi góc dưới phải trên mọi trang (trừ tab "Trợ lý AI" – đã là khung chat toàn màn hình).
 * Hội thoại dùng chung với tab đó qua useChat.
 */
export default function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const chat = useChat();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (pathname.startsWith("/assistant")) return null;

  return (
    <div
      // Mobile: đứng trên bottom tab bar (h-16 + safe area). Trang có thanh hành động dính đáy
      // (vd. S2) đặt biến --chat-lift trên <html> để nút chat không che thanh đó.
      className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom)+var(--chat-lift,0px))] z-40 flex flex-col items-end gap-3 transition-[bottom] duration-200 ease-out md:right-6 md:bottom-[calc(1.5rem+var(--chat-lift,0px))]"
    >
      {open && (
        <section
          id={panelId}
          aria-label="Trợ lý đặt phòng"
          data-testid="chat-widget"
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          className="flex h-[min(calc(100dvh-14rem),34rem)] w-[calc(100vw-2rem)] max-w-chat animate-fade-up flex-col overflow-hidden rounded-card border border-border bg-surface shadow-float md:h-[min(72vh,36rem)]"
        >
          <ChatHeader
            actions={
              <>
                {chat.messages.length > 0 && <NewChatButton onClick={chat.reset} disabled={chat.loading} />}
                <CloseChatButton onClick={() => setOpen(false)} />
              </>
            }
          />
          <ChatThread
            compact
            messages={chat.messages}
            loading={chat.loading}
            error={chat.error}
            onSend={chat.send}
            onRetry={chat.retry}
          />
          <ChatComposer ref={inputRef} onSend={chat.send} busy={chat.loading} />
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Đóng trợ lý đặt phòng" : "Mở trợ lý đặt phòng"}
        className="grid size-14 place-items-center rounded-full bg-primary text-white shadow-float transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98]"
      >
        <Icon name={open ? "x" : "sparkles"} size={24} />
      </button>
    </div>
  );
}
