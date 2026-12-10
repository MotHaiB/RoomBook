import type {
  Content,
  FunctionCall,
  FunctionDeclaration,
  GenerateContentParameters,
  GenerateContentResponse,
} from "@google/genai";
import {
  CLOSE_HOUR,
  DATE_RE,
  MAX_HOURS,
  OPEN_HOUR,
  TIME_ZONE,
  findAvailableRooms,
  validateNotPast,
  validateTimeRange,
} from "./booking";
import type { Booking, NewBooking, Room } from "./types";

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** Phần tối thiểu của GoogleGenAI mà chatbot cần – để test có thể truyền bản giả. */
export interface GeminiClient {
  models: { generateContent(params: GenerateContentParameters): Promise<GenerateContentResponse> };
}

/** Nguồn dữ liệu cho các tool – route truyền store thật, test truyền bản giả. */
export interface ChatDeps {
  getRooms(): Promise<Room[]>;
  getBookings(): Promise<Booking[]>;
  getRules(): Promise<string>;
  createBooking(input: NewBooking): Promise<{ ok: true; booking: Booking } | { ok: false; code: string; message: string }>;
}

export type ChatOptions = {
  ai: GeminiClient;
  deps: ChatDeps;
  model: string;
  now?: Date;
};

export type ChatResult = { reply: string; bookingCreated: boolean };

export const DEFAULT_MODEL = "gemini-3.8-flash";
const MAX_TOOL_ROUNDS = 5;
const FALLBACK_REPLY = "Xin lỗi, mình chưa trả lời được. Bạn thử hỏi lại nhé.";

const TIME_RE = /^\d{2}:\d{2}$/;

export const toolDeclarations: FunctionDeclaration[] = [
  {
    name: "findAvailableRooms",
    description: "Tìm các phòng còn trống trong một khung giờ của một ngày, đủ chỗ cho số người cho trước.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        date: { type: "string", description: "Ngày, định dạng YYYY-MM-DD" },
        start: { type: "string", description: "Giờ bắt đầu, định dạng HH:00 (24h)" },
        end: { type: "string", description: "Giờ kết thúc, định dạng HH:00 (24h)" },
        attendees: { type: "integer", description: "Số người tham dự, mặc định 1" },
      },
      required: ["date", "start", "end"],
    },
  },
  {
    name: "createBooking",
    description:
      "Đặt phòng. CHỈ gọi sau khi đã nhắc lại phòng, ngày, giờ, số người, tên người đặt và người dùng đã trả lời đồng ý.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        roomId: { type: "string", description: "Mã phòng, ví dụ A101" },
        date: { type: "string", description: "Ngày, định dạng YYYY-MM-DD" },
        start: { type: "string", description: "Giờ bắt đầu, định dạng HH:00 (24h)" },
        end: { type: "string", description: "Giờ kết thúc, định dạng HH:00 (24h)" },
        attendees: { type: "integer", description: "Số người tham dự" },
        bookedBy: { type: "string", description: "Tên người đặt" },
        confirmed: {
          type: "boolean",
          description: "true chỉ khi người dùng đã xác nhận rõ ràng thông tin đặt phòng ở tin nhắn gần nhất",
        },
      },
      required: ["roomId", "date", "start", "end", "attendees", "bookedBy", "confirmed"],
    },
  },
  {
    name: "getRoomRules",
    description: "Đọc nội quy sử dụng phòng.",
    parametersJsonSchema: { type: "object", properties: {} },
  },
];

/** Ngày hôm nay theo giờ Việt Nam: { iso: "2026-12-10", label: "Thứ Năm, 10/12/2026" }. */
export function todayInVietnam(now: Date): { iso: string; label: string } {
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
  const weekday = new Intl.DateTimeFormat("vi-VN", { timeZone: TIME_ZONE, weekday: "long" }).format(now);
  const [y, m, d] = iso.split("-");
  return { iso, label: `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${d}/${m}/${y}` };
}

export function buildSystemPrompt(now: Date): string {
  const today = todayInVietnam(now);
  return `Bạn là trợ lý đặt phòng học/phòng lab của RoomBook. Luôn trả lời bằng tiếng Việt, ngắn gọn, thân thiện.
Hôm nay là ${today.label} (${today.iso}), múi giờ Việt Nam. Hãy tự quy đổi "hôm nay", "mai", "thứ Sáu này"... thành ngày cụ thể.

Quy tắc:
- Giờ mở cửa ${OPEN_HOUR}:00–${CLOSE_HOUR}:00, thứ Hai đến thứ Bảy (Chủ nhật đóng cửa), đặt theo khung tròn giờ, mỗi lượt 1–${MAX_HOURS} tiếng. Không đặt được khung giờ đã qua.
- Muốn biết phòng nào trống, BẮT BUỘC gọi tool findAvailableRooms. Không bao giờ tự đoán hay bịa lịch phòng.
- Câu hỏi về nội quy: gọi tool getRoomRules và trả lời dựa trên nội dung đó.
- Đặt phòng: cần đủ phòng, ngày, giờ bắt đầu, giờ kết thúc, số người và tên người đặt; thiếu thì hỏi thêm.
- TRƯỚC KHI gọi createBooking: nhắc lại đầy đủ phòng, ngày, giờ, số người, tên người đặt và hỏi "Bạn xác nhận đặt không?". Chỉ gọi createBooking với confirmed=true sau khi người dùng trả lời đồng ý ở tin nhắn tiếp theo.
- Nếu tool trả về lỗi, giải thích lỗi cho người dùng và gợi ý lựa chọn khác.`;
}

function toContents(messages: ChatMessage[]): Content[] {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function parseRange(args: Record<string, unknown>, now: Date): { start: string; end: string } | { error: string } {
  const date = str(args.date);
  const start = str(args.start);
  const end = str(args.end);
  if (!DATE_RE.test(date) || !TIME_RE.test(start) || !TIME_RE.test(end))
    return { error: "Cần ngày dạng YYYY-MM-DD và giờ dạng HH:00." };
  const range = { start: `${date}T${start}`, end: `${date}T${end}` };
  const timeCheck = validateTimeRange(range.start, range.end);
  if (!timeCheck.ok) return { error: timeCheck.message };
  const pastCheck = validateNotPast(range.start, now);
  return pastCheck.ok ? range : { error: pastCheck.message };
}

/** Chạy một tool theo yêu cầu của Gemini. Trả về object JSON gửi lại cho model. */
export async function executeTool(
  call: FunctionCall,
  deps: ChatDeps,
  now: Date = new Date(),
): Promise<{ result: Record<string, unknown>; bookingCreated: boolean }> {
  const args = (call.args ?? {}) as Record<string, unknown>;

  switch (call.name) {
    case "findAvailableRooms": {
      const range = parseRange(args, now);
      if ("error" in range) return { result: range, bookingCreated: false };
      const attendees = Number(args.attendees) || 1;
      const [rooms, bookings] = await Promise.all([deps.getRooms(), deps.getBookings()]);
      const free = findAvailableRooms(rooms, bookings, range.start, range.end, attendees);
      return { result: { ...range, attendees, availableRooms: free }, bookingCreated: false };
    }

    case "createBooking": {
      if (args.confirmed !== true)
        return {
          result: { error: "Chưa có xác nhận. Hãy nhắc lại thông tin đặt phòng và hỏi người dùng xác nhận trước." },
          bookingCreated: false,
        };
      const range = parseRange(args, now);
      if ("error" in range) return { result: range, bookingCreated: false };
      const res = await deps.createBooking({
        roomId: str(args.roomId),
        bookedBy: str(args.bookedBy),
        attendees: Number(args.attendees),
        ...range,
      });
      return res.ok
        ? { result: { ok: true, booking: res.booking }, bookingCreated: true }
        : { result: { error: res.message, code: res.code }, bookingCreated: false };
    }

    case "getRoomRules":
      return { result: { rules: await deps.getRules() }, bookingCreated: false };

    default:
      return { result: { error: `Không có tool ${call.name}.` }, bookingCreated: false };
  }
}

/** Gửi hội thoại cho Gemini, tự xử lý vòng lặp function calling, trả về câu trả lời cuối. */
export async function runChat(messages: ChatMessage[], opts: ChatOptions): Promise<ChatResult> {
  const { ai, deps, model, now = new Date() } = opts;
  const contents = toContents(messages);
  const config = {
    systemInstruction: buildSystemPrompt(now),
    tools: [{ functionDeclarations: toolDeclarations }],
  };
  let bookingCreated = false;

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const response = await ai.models.generateContent({ model, contents, config });
    const calls = response.functionCalls ?? [];
    if (calls.length === 0) return { reply: response.text?.trim() || FALLBACK_REPLY, bookingCreated };
    if (round === MAX_TOOL_ROUNDS) break;

    // Giữ nguyên content của model (kèm thought signature) rồi gửi kết quả tool về.
    const modelContent = response.candidates?.[0]?.content ?? {
      role: "model",
      parts: calls.map((functionCall) => ({ functionCall })),
    };
    contents.push(modelContent);

    const parts = [];
    for (const call of calls) {
      const { result, bookingCreated: created } = await executeTool(call, deps, now);
      bookingCreated ||= created;
      parts.push({ functionResponse: { id: call.id, name: call.name, response: result } });
    }
    contents.push({ role: "user", parts });
  }

  return { reply: FALLBACK_REPLY, bookingCreated };
}

/** Kiểm tra body của POST /api/chat. Trả về danh sách tin nhắn hợp lệ hoặc thông báo lỗi. */
export function parseChatRequest(body: unknown): { messages: ChatMessage[] } | { error: string } {
  const raw = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(raw) || raw.length === 0) return { error: "Thiếu danh sách tin nhắn." };
  const messages: ChatMessage[] = [];
  for (const m of raw) {
    const role = (m as ChatMessage)?.role;
    const content = (m as ChatMessage)?.content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim())
      return { error: "Tin nhắn không hợp lệ." };
    if (content.length > 2000) return { error: "Tin nhắn quá dài (tối đa 2000 ký tự)." };
    messages.push({ role, content });
  }
  if (messages[messages.length - 1].role !== "user") return { error: "Tin nhắn cuối phải của người dùng." };
  // Giữ 20 tin gần nhất, và hội thoại gửi cho Gemini phải bắt đầu bằng tin của người dùng.
  const recent = messages.slice(-20);
  while (recent[0].role !== "user") recent.shift();
  return { messages: recent };
}
