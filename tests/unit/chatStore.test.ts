import { describe, it, expect, vi } from "vitest";
import type { ChatMessage } from "../../src/lib/chat";
import { CHAT_MAX_LENGTH, CHAT_STORAGE_KEY, createChatStore, type ChatReply } from "../../src/lib/chatStore";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  };
}

/** post giả có thể điều khiển: trả lời hoặc lỗi khi test muốn. */
function deferredPost() {
  const calls: ChatMessage[][] = [];
  let settle: { resolve: (r: ChatReply) => void; reject: (e: Error) => void } | null = null;
  const post = (messages: ChatMessage[]) =>
    new Promise<ChatReply>((resolve, reject) => {
      calls.push(messages);
      settle = { resolve, reject };
    });
  const flush = () => new Promise((r) => setTimeout(r, 0));
  return {
    post,
    calls,
    reply: async (reply: string, bookingCreated = false) => {
      settle!.resolve({ reply, bookingCreated });
      await flush();
    },
    fail: async () => {
      settle!.reject(new Error("502"));
      await flush();
    },
  };
}

describe("createChatStore", () => {
  it("gửi tin: thêm tin người dùng, đang chờ, rồi nối câu trả lời", async () => {
    const api = deferredPost();
    const store = createChatStore({ post: api.post });
    expect(store.send("  Còn phòng nào?  ")).toBe(true);
    expect(store.getState()).toMatchObject({ loading: true, messages: [{ role: "user", content: "Còn phòng nào?" }] });
    await api.reply("A101 còn trống.");
    expect(store.getState()).toEqual({
      loading: false,
      error: false,
      messages: [
        { role: "user", content: "Còn phòng nào?" },
        { role: "assistant", content: "A101 còn trống." },
      ],
    });
  });

  it("không gửi tin rỗng hoặc khi đang chờ", () => {
    const api = deferredPost();
    const store = createChatStore({ post: api.post });
    expect(store.send("   ")).toBe(false);
    store.send("a");
    expect(store.send("b")).toBe(false);
    expect(api.calls).toHaveLength(1);
  });

  it("cắt tin quá dài về 2000 ký tự", () => {
    const api = deferredPost();
    const store = createChatStore({ post: api.post });
    store.send("x".repeat(CHAT_MAX_LENGTH + 10));
    expect(api.calls[0][0].content).toHaveLength(CHAT_MAX_LENGTH);
  });

  it("lỗi thì giữ tin người dùng, bật error; Gửi lại dùng nguyên hội thoại", async () => {
    const api = deferredPost();
    const store = createChatStore({ post: api.post });
    store.send("Đặt A101");
    await api.fail();
    expect(store.getState()).toMatchObject({ loading: false, error: true, messages: [{ role: "user" }] });

    store.retry();
    expect(api.calls[1]).toEqual([{ role: "user", content: "Đặt A101" }]);
    expect(store.getState()).toMatchObject({ loading: true, error: false });
    await api.reply("Bạn xác nhận nhé?");
    expect(store.getState().messages).toHaveLength(2);
  });

  it("retry không làm gì khi không có lỗi", () => {
    const api = deferredPost();
    const store = createChatStore({ post: api.post });
    store.retry();
    expect(api.calls).toHaveLength(0);
  });

  it("gọi onBookingCreated khi chatbot đặt phòng", async () => {
    const api = deferredPost();
    const onBookingCreated = vi.fn();
    const store = createChatStore({ post: api.post, onBookingCreated });
    store.send("Xác nhận");
    await api.reply("Đã đặt!", true);
    expect(onBookingCreated).toHaveBeenCalledOnce();
  });

  it("báo cho listener mỗi lần đổi trạng thái", async () => {
    const api = deferredPost();
    const store = createChatStore({ post: api.post });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.send("hi");
    await api.reply("chào");
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.reset();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("lưu và khôi phục hội thoại từ storage, bỏ qua dữ liệu hỏng", async () => {
    const storage = memoryStorage();
    const api = deferredPost();
    const first = createChatStore({ post: api.post, storage });
    first.send("hi");
    await api.reply("chào");
    expect(createChatStore({ post: api.post, storage }).getState().messages).toHaveLength(2);

    const broken = memoryStorage({ [CHAT_STORAGE_KEY]: '[{"role":"hacker"}]' });
    expect(createChatStore({ post: api.post, storage: broken }).getState().messages).toEqual([]);
  });

  it("khôi phục hội thoại mà tin cuối chưa có trả lời → bật error để Gửi lại", () => {
    const api = deferredPost();
    const storage = memoryStorage({ [CHAT_STORAGE_KEY]: JSON.stringify([{ role: "user", content: "hi" }]) });
    const store = createChatStore({ post: api.post, storage });
    expect(store.getState().error).toBe(true);
    store.retry();
    expect(api.calls[0]).toEqual([{ role: "user", content: "hi" }]);
  });

  it("reset xoá hội thoại", async () => {
    const api = deferredPost();
    const store = createChatStore({ post: api.post });
    store.send("hi");
    await api.reply("chào");
    store.reset();
    expect(store.getState().messages).toEqual([]);
  });
});
