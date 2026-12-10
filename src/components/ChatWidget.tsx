"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/chat";
import { Icon } from "./ui/Icon";

/** Phát ra khi chatbot đặt phòng thành công – trang lịch có thể lắng nghe để tải lại. */
export const BOOKINGS_CHANGED_EVENT = "roombook:bookings-changed";

const GREETING =
  "Xin chào! Mình có thể tìm phòng trống, đặt phòng giúp bạn hoặc trả lời nội quy phòng. Bạn cần gì?";

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  const panelId = useId();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const next: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra, bạn thử lại nhé.");
      setMessages([...next, { role: "assistant", content: data.reply }]);
      if (data.bookingCreated) window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra, bạn thử lại nhé.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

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
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          className="flex h-[min(calc(100dvh-14rem),32rem)] w-[calc(100vw-2rem)] max-w-sm animate-fade-up flex-col overflow-hidden rounded-card border border-border bg-surface shadow-float md:h-[min(70vh,32rem)]"
        >
          <header className="glass flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-primary-soft text-primary">
                <Icon name="sparkles" size={18} />
              </span>
              <div>
                <h2 className="text-label font-semibold">Trợ lý RoomBook</h2>
                <p className="text-caption text-text-muted">Tìm phòng, đặt phòng, hỏi nội quy</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng khung chat"
              className="grid h-11 w-11 place-items-center rounded-full text-text-muted transition-colors duration-150 hover:bg-background hover:text-text"
            >
              <Icon name="x" size={20} />
            </button>
          </header>

          <div ref={listRef} aria-live="polite" className="flex flex-1 flex-col gap-3 overflow-y-auto bg-background p-4">
            <Bubble role="assistant" content={GREETING} />
            {messages.map((m, i) => (
              <Bubble key={i} role={m.role} content={m.content} />
            ))}
            {loading && (
              <p className="flex gap-1 self-start rounded-card border border-border bg-surface px-4 py-3">
                <span className="sr-only">Đang trả lời…</span>
                {[0, 150, 300].map((d) => (
                  <span
                    key={d}
                    aria-hidden
                    style={{ animationDelay: `${d}ms` }}
                    className="h-2 w-2 animate-typing rounded-full bg-text-subtle"
                  />
                ))}
              </p>
            )}
            {error && (
              <p role="alert" className="self-stretch rounded-control bg-danger-soft px-3 py-2 text-label text-danger">
                {error}
              </p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-end gap-2 border-t border-border bg-surface p-3"
          >
            <label htmlFor={inputId} className="sr-only">
              Nhập tin nhắn
            </label>
            <textarea
              id={inputId}
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={2000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Hỏi phòng trống, đặt phòng…"
              className="max-h-24 min-h-11 flex-1 resize-none rounded-control border border-border bg-surface px-3 py-2 text-body text-text placeholder:text-text-subtle focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gửi"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-white transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98] disabled:bg-slot-booked disabled:text-text-subtle"
            >
              <Icon name="send" size={20} />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Đóng trợ lý đặt phòng" : "Mở trợ lý đặt phòng"}
        className="grid h-14 w-14 place-items-center rounded-full bg-primary text-white shadow-float transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98]"
      >
        <Icon name={open ? "x" : "sparkles"} size={24} />
      </button>
    </div>
  );
}

function Bubble({ role, content }: ChatMessage) {
  const mine = role === "user";
  return (
    <p
      className={`max-w-[85%] animate-fade-up whitespace-pre-wrap px-3 py-2 ${
        mine
          ? "self-end rounded-card rounded-br-[4px] bg-primary text-white"
          : "self-start rounded-card rounded-bl-[4px] border border-border bg-surface text-text"
      }`}
    >
      <span className="sr-only">{mine ? "Bạn: " : "Trợ lý: "}</span>
      {content}
    </p>
  );
}
