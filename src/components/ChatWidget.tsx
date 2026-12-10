"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/chat";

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
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <section
          id={panelId}
          aria-label="Trợ lý đặt phòng"
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          className="flex h-[min(70vh,32rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-card border border-border bg-card shadow-xl"
        >
          <header className="flex items-center justify-between bg-primary px-4 py-3 text-on-primary">
            <h2 className="text-base font-semibold">Trợ lý RoomBook</h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng khung chat"
              className="rounded-card px-2 py-1 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-on-primary"
            >
              ✕
            </button>
          </header>

          <div ref={listRef} aria-live="polite" className="flex flex-1 flex-col gap-3 overflow-y-auto bg-surface p-4 text-sm">
            <Bubble role="assistant" content={GREETING} />
            {messages.map((m, i) => (
              <Bubble key={i} role={m.role} content={m.content} />
            ))}
            {loading && <p className="self-start text-muted">Đang trả lời…</p>}
            {error && (
              <p role="alert" className="self-stretch rounded-card border border-danger px-3 py-2 text-danger">
                ⚠ {error}
              </p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-end gap-2 border-t border-border p-3"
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
              placeholder="VD: Mai 14h–16h còn phòng cho 6 người không?"
              className="max-h-24 flex-1 resize-none rounded-card border border-border px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-card bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover disabled:opacity-50"
            >
              Gửi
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
        className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-2xl text-on-primary shadow-lg hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {open ? "✕" : "💬"}
      </button>
    </div>
  );
}

function Bubble({ role, content }: ChatMessage) {
  const mine = role === "user";
  return (
    <p
      className={`max-w-[85%] whitespace-pre-wrap rounded-card px-3 py-2 ${
        mine ? "self-end bg-primary text-on-primary" : "self-start border border-border bg-card text-ink"
      }`}
    >
      <span className="sr-only">{mine ? "Bạn: " : "Trợ lý: "}</span>
      {content}
    </p>
  );
}
