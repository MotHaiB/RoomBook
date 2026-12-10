import { describe, it, expect, vi } from "vitest";
import type { FunctionCall, GenerateContentParameters, GenerateContentResponse, Tool } from "@google/genai";
import {
  buildSystemPrompt,
  executeTool,
  parseChatRequest,
  runChat,
  todayInVietnam,
  type ChatDeps,
  type GeminiClient,
} from "../../src/lib/chat";
import { validateBooking } from "../../src/lib/booking";
import type { Booking, Room } from "../../src/lib/types";

const rooms: Room[] = [
  { id: "A101", name: "Phòng học A101", capacity: 40, amenities: [] },
  { id: "B202", name: "Phòng họp nhóm B202", capacity: 6, amenities: [] },
];
const existing: Booking[] = [
  { id: "1", roomId: "A101", bookedBy: "Nam", start: "2026-12-11T10:00", end: "2026-12-11T12:00", attendees: 10 },
];
// 10/12/2026 09:00 giờ Việt Nam
const NOW = new Date("2026-12-10T02:00:00Z");

/** Store giả trong bộ nhớ – không đọc/ghi file thật. */
function fakeDeps(initial: Booking[] = existing) {
  const bookings = [...initial];
  const deps: ChatDeps = {
    getRooms: async () => rooms,
    getBookings: async () => bookings,
    getRules: async () => "- Không mang đồ ăn vào Phòng Lab máy tính.",
    createBooking: vi.fn(async (input) => {
      const r = validateBooking(input, rooms.find((x) => x.id === input.roomId), bookings, NOW);
      if (!r.ok) return r;
      const booking = { id: "new", ...input };
      bookings.push(booking);
      return { ok: true as const, booking };
    }),
  };
  return { deps, bookings };
}

const textResponse = (text: string) => ({ text, functionCalls: undefined }) as unknown as GenerateContentResponse;
const callResponse = (...calls: FunctionCall[]) =>
  ({
    text: undefined,
    functionCalls: calls,
    candidates: [{ content: { role: "model", parts: calls.map((functionCall) => ({ functionCall })) } }],
  }) as unknown as GenerateContentResponse;

/** Gemini giả: trả lần lượt các response đã soạn sẵn và ghi lại các request. */
function fakeGemini(...responses: GenerateContentResponse[]) {
  const requests: GenerateContentParameters[] = [];
  const generateContent = vi.fn(async (params: GenerateContentParameters) => {
    requests.push(structuredClone(params));
    const next = responses.shift();
    if (!next) throw new Error("Không còn response giả");
    return next;
  });
  const ai: GeminiClient = { models: { generateContent } };
  return { ai, requests, generateContent };
}

describe("todayInVietnam / buildSystemPrompt", () => {
  it("tính ngày theo giờ Việt Nam, kể cả khi UTC còn là hôm trước", () => {
    // 23:30 UTC ngày 9 = 06:30 sáng ngày 10 ở Việt Nam
    expect(todayInVietnam(new Date("2026-12-09T23:30:00Z"))).toEqual({ iso: "2026-12-10", label: "Thứ Năm, 10/12/2026" });
  });
  it("system prompt có ngày hôm nay, yêu cầu tiếng Việt và xác nhận trước khi đặt", () => {
    const prompt = buildSystemPrompt(NOW);
    expect(prompt).toContain("2026-12-10");
    expect(prompt).toContain("tiếng Việt");
    expect(prompt).toMatch(/xác nhận/i);
    expect(prompt).toContain("findAvailableRooms");
  });
});

describe("executeTool", () => {
  it("findAvailableRooms loại phòng đã đặt và phòng không đủ chỗ", async () => {
    const { deps } = fakeDeps();
    const { result } = await executeTool(
      { name: "findAvailableRooms", args: { date: "2026-12-11", start: "10:00", end: "11:00", attendees: 5 } },
      deps,
      NOW,
    );
    expect((result.availableRooms as Room[]).map((r) => r.id)).toEqual(["B202"]);
  });
  it("findAvailableRooms coi lượt chạm biên là còn trống", async () => {
    const { deps } = fakeDeps();
    const { result } = await executeTool(
      { name: "findAvailableRooms", args: { date: "2026-12-11", start: "12:00", end: "13:00" } },
      deps,
      NOW,
    );
    expect((result.availableRooms as Room[]).map((r) => r.id)).toEqual(["A101", "B202"]);
  });
  it.each([
    ["ngoài giờ mở cửa", { date: "2026-12-11", start: "06:00", end: "08:00" }],
    ["quá 4 tiếng", { date: "2026-12-11", start: "08:00", end: "13:00" }],
    ["sai định dạng ngày", { date: "11/12/2026", start: "08:00", end: "09:00" }],
    ["vào Chủ nhật", { date: "2026-12-13", start: "08:00", end: "09:00" }],
    ["khung giờ đã qua", { date: "2026-12-10", start: "07:00", end: "08:00" }],
  ])("findAvailableRooms báo lỗi khi %s", async (_, args) => {
    const { deps } = fakeDeps();
    const { result } = await executeTool({ name: "findAvailableRooms", args }, deps, NOW);
    expect(result.error).toBeTypeOf("string");
  });

  const bookingArgs = { roomId: "B202", date: "2026-12-11", start: "14:00", end: "16:00", attendees: 4, bookedBy: "Lan" };

  it("createBooking không đặt khi chưa có xác nhận", async () => {
    const { deps, bookings } = fakeDeps();
    const res = await executeTool({ name: "createBooking", args: { ...bookingArgs, confirmed: false } }, deps, NOW);
    expect(res.bookingCreated).toBe(false);
    expect(res.result.error).toMatch(/xác nhận/);
    expect(deps.createBooking).not.toHaveBeenCalled();
    expect(bookings).toHaveLength(1);
  });
  it("createBooking đặt được khi đã xác nhận", async () => {
    const { deps, bookings } = fakeDeps();
    const res = await executeTool({ name: "createBooking", args: { ...bookingArgs, confirmed: true } }, deps, NOW);
    expect(res.bookingCreated).toBe(true);
    expect(bookings.at(-1)).toMatchObject({ roomId: "B202", start: "2026-12-11T14:00", end: "2026-12-11T16:00" });
  });
  it("createBooking trả lỗi khi trùng giờ", async () => {
    const { deps } = fakeDeps();
    const res = await executeTool(
      { name: "createBooking", args: { ...bookingArgs, roomId: "A101", start: "11:00", end: "13:00", confirmed: true } },
      deps,
      NOW,
    );
    expect(res).toMatchObject({ bookingCreated: false, result: { code: "CONFLICT" } });
  });
  it("createBooking không lưu khi chatbot thiếu số người", async () => {
    const { deps, bookings } = fakeDeps();
    const args: Record<string, unknown> = { ...bookingArgs, confirmed: true };
    delete args.attendees;
    const res = await executeTool({ name: "createBooking", args }, deps, NOW);
    expect(res).toMatchObject({ bookingCreated: false, result: { code: "INVALID" } });
    expect(bookings).toHaveLength(1);
  });
  it("getRoomRules trả nội dung nội quy", async () => {
    const { deps } = fakeDeps();
    const { result } = await executeTool({ name: "getRoomRules", args: {} }, deps, NOW);
    expect(result.rules).toContain("đồ ăn");
  });
  it("tool không tồn tại trả lỗi", async () => {
    const { deps } = fakeDeps();
    const { result } = await executeTool({ name: "deleteEverything", args: {} }, deps, NOW);
    expect(result.error).toBeTypeOf("string");
  });
});

describe("runChat (Gemini giả lập)", () => {
  it("trả lời thẳng khi model không gọi tool, gửi kèm system prompt và tools", async () => {
    const { ai, requests } = fakeGemini(textResponse("Chào bạn!"));
    const { deps } = fakeDeps();
    const res = await runChat([{ role: "user", content: "Xin chào" }], { ai, deps, model: "test-model", now: NOW });

    expect(res).toEqual({ reply: "Chào bạn!", bookingCreated: false });
    expect(requests[0].model).toBe("test-model");
    expect(String(requests[0].config?.systemInstruction)).toContain("2026-12-10");
    const tool = requests[0].config?.tools?.[0] as Tool;
    const names = tool.functionDeclarations?.map((d) => d.name);
    expect(names).toEqual(["findAvailableRooms", "createBooking", "getRoomRules"]);
  });

  it("chuyển vai assistant thành model trong lịch sử", async () => {
    const { ai, requests } = fakeGemini(textResponse("ok"));
    const { deps } = fakeDeps();
    await runChat(
      [
        { role: "user", content: "a" },
        { role: "assistant", content: "b" },
        { role: "user", content: "c" },
      ],
      { ai, deps, model: "m", now: NOW },
    );
    expect((requests[0].contents as { role: string }[]).map((c) => c.role)).toEqual(["user", "model", "user"]);
  });

  it("gọi findAvailableRooms rồi gửi kết quả tool lại cho model", async () => {
    const { ai, requests } = fakeGemini(
      callResponse({ id: "c1", name: "findAvailableRooms", args: { date: "2026-12-11", start: "10:00", end: "11:00", attendees: 5 } }),
      textResponse("Còn phòng B202."),
    );
    const { deps } = fakeDeps();
    const res = await runChat([{ role: "user", content: "Mai 10h-11h còn phòng cho 5 người?" }], {
      ai,
      deps,
      model: "m",
      now: NOW,
    });

    expect(res.reply).toBe("Còn phòng B202.");
    const contents = requests[1].contents as { role: string; parts: { functionResponse?: { id?: string; name?: string; response: Record<string, unknown> } }[] }[];
    expect(contents.map((c) => c.role)).toEqual(["user", "model", "user"]);
    const fr = contents[2].parts[0].functionResponse!;
    expect(fr.id).toBe("c1");
    expect(fr.name).toBe("findAvailableRooms");
    expect((fr.response.availableRooms as Room[]).map((r) => r.id)).toEqual(["B202"]);
  });

  it("luồng đặt phòng: hỏi xác nhận trước, chỉ đặt sau khi người dùng đồng ý", async () => {
    const { deps, bookings } = fakeDeps();

    // Lượt 1: model nhắc lại thông tin và hỏi xác nhận, chưa đặt.
    const turn1 = fakeGemini(textResponse("Bạn muốn đặt B202 ngày 11/12, 14:00–16:00 cho 4 người, tên Lan. Bạn xác nhận đặt không?"));
    const r1 = await runChat([{ role: "user", content: "Đặt B202 mai 14h-16h cho 4 người, tên Lan" }], {
      ai: turn1.ai,
      deps,
      model: "m",
      now: NOW,
    });
    expect(r1.bookingCreated).toBe(false);
    expect(bookings).toHaveLength(1);

    // Lượt 2: người dùng đồng ý → model gọi createBooking.
    const turn2 = fakeGemini(
      callResponse({
        id: "c2",
        name: "createBooking",
        args: { roomId: "B202", date: "2026-12-11", start: "14:00", end: "16:00", attendees: 4, bookedBy: "Lan", confirmed: true },
      }),
      textResponse("Đã đặt xong phòng B202."),
    );
    const r2 = await runChat(
      [
        { role: "user", content: "Đặt B202 mai 14h-16h cho 4 người, tên Lan" },
        { role: "assistant", content: r1.reply },
        { role: "user", content: "Đồng ý" },
      ],
      { ai: turn2.ai, deps, model: "m", now: NOW },
    );
    expect(r2).toEqual({ reply: "Đã đặt xong phòng B202.", bookingCreated: true });
    expect(bookings).toHaveLength(2);
  });

  it("dừng vòng lặp nếu model gọi tool liên tục", async () => {
    const loop = Array.from({ length: 10 }, () => callResponse({ name: "getRoomRules", args: {} }));
    const { ai, generateContent } = fakeGemini(...loop);
    const { deps } = fakeDeps();
    const res = await runChat([{ role: "user", content: "nội quy?" }], { ai, deps, model: "m", now: NOW });
    expect(res.reply).toMatch(/Xin lỗi/);
    expect(generateContent).toHaveBeenCalledTimes(6);
  });

  it("ném lỗi khi Gemini lỗi để route trả 502", async () => {
    const ai: GeminiClient = { models: { generateContent: vi.fn().mockRejectedValue(new Error("quota")) } };
    const { deps } = fakeDeps();
    await expect(runChat([{ role: "user", content: "hi" }], { ai, deps, model: "m", now: NOW })).rejects.toThrow("quota");
  });
});

describe("parseChatRequest", () => {
  it("nhận hội thoại hợp lệ", () => {
    expect(parseChatRequest({ messages: [{ role: "user", content: "hi" }] })).toEqual({ messages: [{ role: "user", content: "hi" }] });
  });
  it.each([
    ["body rỗng", null],
    ["không có tin nhắn", { messages: [] }],
    ["vai không hợp lệ", { messages: [{ role: "system", content: "x" }] }],
    ["nội dung rỗng", { messages: [{ role: "user", content: "  " }] }],
    ["tin cuối không phải người dùng", { messages: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] }],
    ["tin quá dài", { messages: [{ role: "user", content: "x".repeat(2001) }] }],
  ])("báo lỗi khi %s", (_, body) => {
    expect(parseChatRequest(body)).toHaveProperty("error");
  });
  it("chỉ giữ tin gần nhất và bắt đầu bằng tin người dùng", () => {
    const messages = Array.from({ length: 25 }, (_, i) => ({ role: i % 2 === 0 ? "user" : "assistant", content: `m${i}` }));
    const res = parseChatRequest({ messages }) as { messages: { role: string; content: string }[] };
    expect(res.messages[0]).toEqual({ role: "user", content: "m6" });
    expect(res.messages.at(-1)!.content).toBe("m24");
  });
});
