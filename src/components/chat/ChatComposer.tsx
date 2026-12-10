"use client";

import { forwardRef, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { CHAT_MAX_LENGTH } from "@/lib/chatStore";
import { Icon } from "../ui/Icon";

type Props = { onSend: (text: string) => boolean; busy: boolean };

/** textarea tự giãn tối đa 4 dòng (24px/dòng + py-2.5 + viền). */
const MAX_HEIGHT_PX = 4 * 24 + 20 + 2;

/** Ô nhập dính đáy (S7 mục 4): Enter gửi, Shift+Enter xuống dòng; nút gửi tròn 48px. */
export const ChatComposer = forwardRef<HTMLTextAreaElement, Props>(function ChatComposer({ onSend, busy }, ref) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  useImperativeHandle(ref, () => inputRef.current!);

  useLayoutEffect(() => {
    const el = inputRef.current!;
    el.style.height = "auto";
    const full = el.scrollHeight + (el.offsetHeight - el.clientHeight); // + viền (box-sizing: border-box)
    el.style.height = `${Math.min(full, MAX_HEIGHT_PX)}px`;
    el.style.overflowY = full > MAX_HEIGHT_PX ? "auto" : "hidden";
  }, [text]);

  const submit = () => {
    if (onSend(text)) setText("");
    inputRef.current?.focus();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-end gap-2 border-t border-border bg-surface p-3"
    >
      <label htmlFor={inputId} className="sr-only">
        Nhập tin nhắn
      </label>
      <textarea
        id={inputId}
        ref={inputRef}
        data-testid="chat-input"
        rows={1}
        value={text}
        maxLength={CHAT_MAX_LENGTH}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="Hỏi về phòng trống, đặt phòng…"
        className="min-h-12 flex-1 resize-none rounded-control border border-border bg-surface px-3 py-2.5 text-body text-text placeholder:text-text-subtle focus:border-primary focus:outline-none"
      />
      <button
        type="submit"
        data-testid="chat-send"
        disabled={busy || !text.trim()}
        aria-label="Gửi"
        className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-white transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98] disabled:bg-slot-booked disabled:text-text-subtle"
      >
        <Icon name="send" size={20} />
      </button>
    </form>
  );
});
