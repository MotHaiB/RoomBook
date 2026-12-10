import { beforeEach, describe, expect, it, vi } from "vitest";
import { canCancel, parseNewBooking, validateBooking } from "../../src/lib/booking";
import type { Booking, NewBooking, Room } from "../../src/lib/types";

// Store giả trong bộ nhớ – route chạy như thật nhưng không đọc/ghi data/*.json.
const rooms: Room[] = [
  { id: "A101", name: "Phòng học A101", capacity: 40, amenities: [] },
  { id: "B202", name: "Phòng họp nhóm B202", capacity: 6, amenities: [] },
];
let bookings: Booking[] = [];
// Thứ Năm 10/12/2026, 09:00 giờ Việt Nam. vi.hoisted để dùng được trong vi.mock.
const { NOW } = vi.hoisted(() => ({ NOW: new Date("2026-12-10T02:00:00Z") }));

vi.mock("../../src/lib/store", () => ({
  getRooms: async () => rooms,
  getBookingsByDate: async (date: string) => bookings.filter((b) => b.start.startsWith(date)),
  createBooking: async (input: NewBooking) => {
    const r = validateBooking(input, rooms.find((x) => x.id === input.roomId), bookings, NOW);
    if (!r.ok) return r;
    const booking = { id: `id-${bookings.length + 1}`, ...input };
    bookings.push(booking);
    return { ok: true, booking };
  },
  deleteBooking: async (id: string) => {
    const target = bookings.find((b) => b.id === id);
    if (!target) return { ok: false, code: "NOT_FOUND", message: "Không tìm thấy lượt đặt." };
    const check = canCancel(target, NOW);
    if (!check.ok) return { ok: false, code: "TOO_LATE", message: check.message };
    bookings = bookings.filter((b) => b.id !== id);
    return { ok: true };
  },
}));

const { GET: getRoomsRoute } = await import("../../src/app/api/rooms/route");
const { GET: getBookingsRoute, POST: postBooking } = await import("../../src/app/api/bookings/route");
const { DELETE: deleteBookingRoute } = await import("../../src/app/api/bookings/[id]/route");

const URL_BASE = "http://localhost/api/bookings";
const post = (body: unknown) =>
  postBooking(new Request(URL_BASE, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));
const del = (id: string) => deleteBookingRoute(new Request(`${URL_BASE}/${id}`, { method: "DELETE" }), { params: Promise.resolve({ id }) });

const valid = { roomId: "B202", bookedBy: "Lan", start: "2026-12-11T10:00", end: "2026-12-11T12:00", attendees: 4 };

beforeEach(() => {
  bookings = [{ id: "seed", roomId: "A101", bookedBy: "Nam", start: "2026-12-11T10:00", end: "2026-12-11T12:00", attendees: 10 }];
});

describe("parseNewBooking", () => {
  it("nhận dữ liệu hợp lệ và cắt khoảng trắng", () => {
    expect(parseNewBooking({ ...valid, roomId: " B202 ", bookedBy: " Lan " })).toEqual({ ok: true, booking: valid });
  });
  it.each([
    ["body không phải object", null],
    ["thiếu mã phòng", { ...valid, roomId: "" }],
    ["thiếu tên người đặt", { ...valid, bookedBy: undefined }],
    ["giờ sai định dạng", { ...valid, start: "11/12/2026 10:00" }],
    ["giờ có múi giờ", { ...valid, end: "2026-12-11T12:00Z" }],
    ["số người là chuỗi", { ...valid, attendees: "4" }],
    ["số người không nguyên", { ...valid, attendees: 2.5 }],
  ])("báo lỗi khi %s", (_, body) => {
    expect(parseNewBooking(body).ok).toBe(false);
  });
});

describe("GET /api/rooms", () => {
  it("trả danh sách phòng", async () => {
    const res = await getRoomsRoute();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(rooms);
  });
});

describe("GET /api/bookings", () => {
  it("trả lượt đặt trong ngày", async () => {
    const res = await getBookingsRoute(new Request(`${URL_BASE}?date=2026-12-11`));
    expect(res.status).toBe(200);
    expect((await res.json()).map((b: Booking) => b.id)).toEqual(["seed"]);
  });
  it("trả mảng rỗng cho ngày không có lượt đặt", async () => {
    const res = await getBookingsRoute(new Request(`${URL_BASE}?date=2026-12-12`));
    expect(await res.json()).toEqual([]);
  });
  it.each(["", "?date=11-12-2026", "?date=2026-13-45"])("trả 400 khi date sai (%s)", async (query) => {
    const res = await getBookingsRoute(new Request(`${URL_BASE}${query}`));
    expect(res.status).toBe(400);
  });
});

describe("POST /api/bookings", () => {
  it("trả 201 và lượt đặt mới khi hợp lệ", async () => {
    const res = await post(valid);
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ id: expect.any(String), ...valid });
    expect(bookings).toHaveLength(2);
  });
  it("cho phép đặt nối tiếp ngay khi lượt trước kết thúc (chạm biên)", async () => {
    const res = await post({ ...valid, roomId: "A101", start: "2026-12-11T12:00", end: "2026-12-11T13:00" });
    expect(res.status).toBe(201);
  });
  it("trả 409 khi trùng giờ cùng phòng", async () => {
    const res = await post({ ...valid, roomId: "A101", start: "2026-12-11T11:00", end: "2026-12-11T13:00" });
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/đã có người đặt/);
    expect(bookings).toHaveLength(1);
  });
  it.each([
    ["JSON hỏng", "{not json"],
    ["thiếu trường", { roomId: "B202" }],
    ["phòng không tồn tại", { ...valid, roomId: "Z999" }],
    ["vượt sức chứa", { ...valid, attendees: 7 }],
    ["ngoài giờ mở cửa", { ...valid, start: "2026-12-11T20:00", end: "2026-12-11T22:00" }],
    ["quá 4 tiếng", { ...valid, start: "2026-12-11T08:00", end: "2026-12-11T13:00" }],
    ["giờ kết thúc trước giờ bắt đầu", { ...valid, start: "2026-12-11T12:00", end: "2026-12-11T10:00" }],
    ["đặt vào Chủ nhật", { ...valid, start: "2026-12-13T10:00", end: "2026-12-13T12:00" }],
    ["đặt khung giờ đã qua", { ...valid, start: "2026-12-10T07:00", end: "2026-12-10T08:00" }],
  ])("trả 400 khi %s", async (_, body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBeTypeOf("string");
  });
});

describe("DELETE /api/bookings/[id]", () => {
  it("trả 204 và xoá lượt đặt", async () => {
    const res = await del("seed");
    expect(res.status).toBe(204);
    expect(bookings).toEqual([]);
  });
  it("trả 409 khi còn dưới 30 phút trước giờ bắt đầu, không xoá", async () => {
    bookings.push({ id: "soon", roomId: "B202", bookedBy: "Lan", start: "2026-12-10T09:15", end: "2026-12-10T10:00", attendees: 2 });
    const res = await del("soon");
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/30 phút/);
    expect(bookings.map((b) => b.id)).toContain("soon");
  });
  it("trả 404 khi không tìm thấy", async () => {
    const res = await del("khong-co");
    expect(res.status).toBe(404);
  });
});
