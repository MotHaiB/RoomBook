"use client";

import { useSyncExternalStore } from "react";
import type { ChatMessage } from "@/lib/chat";
import { createChatStore, type ChatReply, type ChatStore } from "@/lib/chatStore";

/** Phát ra khi chatbot đặt phòng thành công – trang lịch lắng nghe để tải lại. */
export const BOOKINGS_CHANGED_EVENT = "roombook:bookings-changed";

async function postChat(messages: ChatMessage[]): Promise<ChatReply> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });
  const data = (await res.json().catch(() => null)) as Partial<ChatReply> | null;
  if (!res.ok || typeof data?.reply !== "string") throw new Error(`chat ${res.status}`);
  return { reply: data.reply, bookingCreated: !!data.bookingCreated };
}

let store: ChatStore | null = null;

/** Một store cho cả trang (singleton phía client) – widget và tab Trợ lý AI dùng chung. */
function getStore(): ChatStore {
  store ??= createChatStore({
    post: postChat,
    storage: typeof window === "undefined" ? null : window.sessionStorage,
    onBookingCreated: () => window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT)),
  });
  return store;
}

export function useChat() {
  const s = getStore();
  const state = useSyncExternalStore(s.subscribe, s.getState, s.getServerState);
  return { ...state, send: s.send, retry: s.retry, reset: s.reset };
}
