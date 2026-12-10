"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/chat";
import { CHAT_ERROR_MESSAGE } from "@/lib/chatStore";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";

export const SUGGESTIONS = [
  "Chiều mai còn phòng nào cho 6 người?",
  "Đặt A101 từ 14h–16h mai",
  "Nội quy phòng lab là gì?",
];

type Props = {
  messages: ChatMessage[];
  loading: boolean;
  error: boolean;
  onSend: (text: string) => void;
  onRetry: () => void;
  /** Widget nhỏ: chữ màn chào gọn hơn. */
  compact?: boolean;
};

/** Cách đáy dưới mức này thì coi là "đang ở cuối" → tự cuộn khi có tin mới. */
const NEAR_BOTTOM_PX = 80;

/** Danh sách tin nhắn (S7 mục 2–3, 5): màn chào + chip gợi ý, bong bóng, đang trả lời, lỗi + Gửi lại, "↓ Tin mới". */
export function ChatThread({ messages, loading, error, onSend, onRetry, compact = false }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const [hasUnseen, setHasUnseen] = useState(false);
  const count = messages.length + (loading ? 1 : 0) + (error ? 1 : 0);
  const lastIsUser = messages.at(-1)?.role === "user";

  /** Chỉ cuộn DOM; sự kiện scroll sau đó (onScroll) tự cập nhật atBottom và ẩn nút "Tin mới". */
  const scrollToBottom = (smooth = false) => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  };

  // Có nội dung mới: đang ở cuối (hoặc vừa tự gửi) → cuộn xuống; đang đọc tin cũ → hiện nút "Tin mới".
  useLayoutEffect(() => {
    if (atBottom.current || lastIsUser) scrollToBottom();
    else setHasUnseen(true);
  }, [count, lastIsUser]);

  // Lần đầu mở (hội thoại khôi phục từ sessionStorage) → nhảy tới cuối.
  useEffect(() => scrollToBottom(), []);

  const onScroll = () => {
    const el = listRef.current!;
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
    if (atBottom.current) setHasUnseen(false);
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={listRef}
        onScroll={onScroll}
        data-testid="chat-messages"
        aria-live="polite"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-background p-4"
      >
        {messages.length === 0 && <Welcome onPick={onSend} compact={compact} disabled={loading} />}
        {messages.map((m, i) => (
          <Bubble key={i} {...m} />
        ))}
        {loading && <Typing />}
        {error && (
          <div
            role="alert"
            data-testid="chat-error"
            className="flex max-w-[85%] animate-fade-up flex-col items-start gap-2 self-start rounded-card rounded-bl-[4px] bg-danger-soft px-3 py-2 text-danger"
          >
            <p className="flex items-center gap-2 text-label">
              <Icon name="alert" size={16} className="shrink-0" />
              {CHAT_ERROR_MESSAGE}
            </p>
            <Button variant="danger" size="sm" onClick={onRetry}>
              <Icon name="refresh" size={16} />
              Gửi lại
            </Button>
          </div>
        )}
      </div>

      {hasUnseen && (
        <button
          type="button"
          onClick={() => scrollToBottom(true)}
          className="absolute bottom-3 left-1/2 flex h-9 -translate-x-1/2 animate-fade-up items-center gap-1 rounded-full bg-primary px-4 text-label text-white shadow-float hover:bg-primary-strong"
        >
          ↓ Tin mới
        </button>
      )}
    </div>
  );
}

function Welcome({ onPick, compact, disabled }: { onPick: (t: string) => void; compact: boolean; disabled: boolean }) {
  return (
    <div className={`flex flex-col gap-4 ${compact ? "py-2" : "my-auto items-center py-8 text-center"}`}>
      {!compact && (
        <span className="grid size-16 place-items-center rounded-full bg-primary-soft text-primary">
          <Icon name="sparkles" size={30} />
        </span>
      )}
      <div className="flex flex-col gap-1">
        <h2 className={compact ? "text-h3" : "text-h2"}>Mình giúp gì cho bạn?</h2>
        <p className="text-label text-text-muted">Tìm phòng trống, đặt phòng hoặc hỏi nội quy – cứ nói tự nhiên.</p>
      </div>
      <ul aria-label="Gợi ý câu hỏi" className={`flex flex-col gap-2 ${compact ? "" : "w-full max-w-sm"}`}>
        {SUGGESTIONS.map((s) => (
          <li key={s}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(s)}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-control border border-border bg-surface px-4 py-2 text-left text-label text-text transition-colors duration-150 hover:border-primary hover:text-primary-strong disabled:text-text-subtle"
            >
              {s}
              <Icon name="arrowRight" size={16} className="shrink-0 text-text-subtle" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Bubble({ role, content }: ChatMessage) {
  const mine = role === "user";
  return (
    <p
      data-role={role}
      className={`max-w-[85%] animate-fade-up px-3 py-2 break-words whitespace-pre-wrap ${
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

function Typing() {
  return (
    <p
      data-testid="chat-typing"
      className="flex gap-1 self-start rounded-card rounded-bl-[4px] border border-border bg-surface px-4 py-3"
    >
      <span className="sr-only">Trợ lý đang trả lời…</span>
      {[0, 150, 300].map((d) => (
        <span
          key={d}
          aria-hidden
          style={{ animationDelay: `${d}ms` }}
          className="size-2 animate-typing rounded-full bg-text-subtle"
        />
      ))}
    </p>
  );
}
