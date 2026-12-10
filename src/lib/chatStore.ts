import type { ChatMessage } from "./chat";

/**
 * Hội thoại với trợ lý – dùng chung giữa nút chat nổi (ChatWidget) và tab "Trợ lý AI" (S7),
 * nên chuyển qua lại vẫn giữ nguyên cuộc trò chuyện. Lưu sessionStorage để tải lại trang không mất.
 * Không phụ thuộc React: test bằng `post` giả (tests/unit/chatStore.test.ts).
 */
export type ChatState = {
  messages: ChatMessage[];
  loading: boolean;
  /** Lần gửi gần nhất lỗi → hiện bong bóng lỗi + "Gửi lại" (tin của người dùng vẫn giữ). */
  error: boolean;
};

export type ChatReply = { reply: string; bookingCreated: boolean };

export type ChatStoreDeps = {
  post: (messages: ChatMessage[]) => Promise<ChatReply>;
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  onBookingCreated?: () => void;
};

export const CHAT_STORAGE_KEY = "roombook:chat";
export const CHAT_MAX_LENGTH = 2000;
export const CHAT_ERROR_MESSAGE = "Trợ lý đang bận, bạn thử lại nhé";

const EMPTY: ChatState = { messages: [], loading: false, error: false };

function isMessage(m: unknown): m is ChatMessage {
  const x = m as ChatMessage;
  return !!x && (x.role === "user" || x.role === "assistant") && typeof x.content === "string";
}

export function createChatStore({ post, storage = null, onBookingCreated }: ChatStoreDeps) {
  let state: ChatState = EMPTY;
  let loaded = false;
  const listeners = new Set<() => void>();

  const load = () => {
    if (loaded) return;
    loaded = true;
    try {
      const raw = storage?.getItem(CHAT_STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.every(isMessage))
        // Tin cuối chưa có trả lời (tải lại trang giữa chừng / lần trước lỗi) → cho "Gửi lại".
        state = { ...EMPTY, messages: parsed, error: parsed.at(-1)?.role === "user" };
    } catch {
      // dữ liệu hỏng → bắt đầu hội thoại mới
    }
  };

  const set = (next: Partial<ChatState>) => {
    state = { ...state, ...next };
    try {
      storage?.setItem(CHAT_STORAGE_KEY, JSON.stringify(state.messages));
    } catch {
      // bỏ qua
    }
    listeners.forEach((l) => l());
  };

  /** Gửi `messages` (tin cuối là của người dùng) và nối câu trả lời vào. */
  const request = async (messages: ChatMessage[]) => {
    set({ messages, loading: true, error: false });
    try {
      const { reply, bookingCreated } = await post(messages);
      set({ messages: [...messages, { role: "assistant", content: reply }], loading: false });
      if (bookingCreated) onBookingCreated?.();
    } catch {
      set({ loading: false, error: true });
    }
  };

  return {
    getState(): ChatState {
      load();
      return state;
    },
    getServerState: (): ChatState => EMPTY,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Trả về false nếu không gửi (rỗng / đang chờ). */
    send(text: string): boolean {
      load();
      const content = text.trim().slice(0, CHAT_MAX_LENGTH);
      if (!content || state.loading) return false;
      void request([...state.messages, { role: "user", content }]);
      return true;
    },
    /** Gửi lại sau lỗi – dùng nguyên hội thoại hiện có (tin cuối vẫn là của người dùng). */
    retry() {
      if (state.loading || !state.error || state.messages.at(-1)?.role !== "user") return;
      void request(state.messages);
    },
    reset() {
      if (state.loading) return;
      set({ ...EMPTY });
    },
  };
}

export type ChatStore = ReturnType<typeof createChatStore>;
