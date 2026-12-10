import { describe, it, expect } from "vitest";
import { canCancel, findAvailableRooms, isOverlapping, validateBooking, vietnamNow } from "../../src/lib/booking";
import type { Booking, Room } from "../../src/lib/types";

const rooms: Room[] = [
  { id: "A101", name: "A101", capacity: 40, amenities: [] },
  { id: "B202", name: "B202", capacity: 6, amenities: [] },
];
const existing: Booking[] = [
  { id: "1", roomId: "A101", bookedBy: "Nam", start: "2026-12-11T10:00", end: "2026-12-11T12:00", attendees: 10 },
];
const base = { roomId: "A101", bookedBy: "Lan", attendees: 5 };
// Thứ Năm 10/12/2026, 09:00 giờ Việt Nam – cố định để test không phụ thuộc ngày chạy.
const NOW = new Date("2026-12-10T02:00:00Z");

describe("isOverlapping", () => {
  it("chạm biên không tính là trùng", () => {
    expect(isOverlapping({ start: "2026-12-11T10:00", end: "2026-12-11T11:00" }, { start: "2026-12-11T11:00", end: "2026-12-11T12:00" })).toBe(false);
  });
  it("lượt nằm gọn trong lượt khác là trùng", () => {
    expect(isOverlapping({ start: "2026-12-11T09:00", end: "2026-12-11T13:00" }, { start: "2026-12-11T10:00", end: "2026-12-11T11:00" })).toBe(true);
  });
  it("giao nhau một phần là trùng", () => {
    expect(isOverlapping({ start: "2026-12-11T10:00", end: "2026-12-11T12:00" }, { start: "2026-12-11T11:00", end: "2026-12-11T13:00" })).toBe(true);
  });
});

describe("validateBooking", () => {
  const room = rooms[0];
  it("cho phép lượt đặt hợp lệ", () => {
    expect(validateBooking({ ...base, start: "2026-12-11T13:00", end: "2026-12-11T15:00" }, room, existing, NOW)).toEqual({ ok: true });
  });
  it("chặn đặt trùng giờ cùng phòng", () => {
    const r = validateBooking({ ...base, start: "2026-12-11T11:00", end: "2026-12-11T13:00" }, room, existing, NOW);
    expect(r.ok === false && r.code).toBe("CONFLICT");
  });
  it("cho phép cùng giờ nhưng khác phòng", () => {
    const r = validateBooking({ ...base, roomId: "B202", start: "2026-12-11T10:00", end: "2026-12-11T12:00" }, rooms[1], existing, NOW);
    expect(r.ok).toBe(true);
  });
  it.each([
    ["giờ kết thúc trước giờ bắt đầu", "2026-12-11T15:00", "2026-12-11T14:00"],
    ["ngoài giờ mở cửa", "2026-12-11T06:00", "2026-12-11T08:00"],
    ["quá 4 tiếng", "2026-12-11T13:00", "2026-12-11T18:00"],
    ["không tròn giờ", "2026-12-11T13:30", "2026-12-11T14:30"],
  ])("báo lỗi khi %s", (_, start, end) => {
    const r = validateBooking({ ...base, start, end }, room, existing, NOW);
    expect(r.ok === false && r.code).toBe("INVALID");
  });
  it("báo lỗi khi vượt sức chứa", () => {
    const r = validateBooking({ ...base, roomId: "B202", attendees: 7, start: "2026-12-11T13:00", end: "2026-12-11T14:00" }, rooms[1], [], NOW);
    expect(r.ok).toBe(false);
  });
  it.each([NaN, 0, 2.5])("báo lỗi khi số người không hợp lệ (%s)", (attendees) => {
    const r = validateBooking({ ...base, attendees, start: "2026-12-11T13:00", end: "2026-12-11T14:00" }, room, [], NOW);
    expect(r.ok).toBe(false);
  });
  it("báo lỗi khi phòng không tồn tại", () => {
    expect(validateBooking({ ...base, start: "2026-12-11T13:00", end: "2026-12-11T14:00" }, undefined, [], NOW).ok).toBe(false);
  });
});

describe("validateBooking – ngày mở cửa và giờ đã qua", () => {
  const room = rooms[0];
  it("chặn đặt vào Chủ nhật", () => {
    const r = validateBooking({ ...base, start: "2026-12-13T09:00", end: "2026-12-13T10:00" }, room, [], NOW);
    expect(r.ok === false && r.message).toMatch(/Chủ nhật/);
  });
  it("cho phép đặt thứ Bảy", () => {
    expect(validateBooking({ ...base, start: "2026-12-12T09:00", end: "2026-12-12T10:00" }, room, [], NOW).ok).toBe(true);
  });
  it("chặn đặt khung giờ đã qua", () => {
    const r = validateBooking({ ...base, start: "2026-12-10T08:00", end: "2026-12-10T09:00" }, room, [], NOW);
    expect(r.ok === false && r.message).toMatch(/đã qua/);
  });
  it("chặn đặt khung bắt đầu đúng bây giờ", () => {
    expect(validateBooking({ ...base, start: "2026-12-10T09:00", end: "2026-12-10T10:00" }, room, [], NOW).ok).toBe(false);
  });
  it("cho phép đặt giờ tiếp theo trong hôm nay", () => {
    expect(validateBooking({ ...base, start: "2026-12-10T10:00", end: "2026-12-10T11:00" }, room, [], NOW).ok).toBe(true);
  });
});

describe("vietnamNow", () => {
  it("đổi thời điểm UTC sang giờ Việt Nam (UTC+7)", () => {
    const vn = vietnamNow(new Date("2026-12-09T23:30:00Z"));
    expect([vn.getDate(), vn.getHours(), vn.getMinutes()]).toEqual([10, 6, 30]);
  });
});

describe("canCancel", () => {
  const booking = { start: "2026-12-10T10:00" };
  const at = (vnTime: string) => new Date(`2026-12-10T${vnTime}:00+07:00`);
  it("cho huỷ khi còn hơn 30 phút", () => {
    expect(canCancel(booking, at("09:00")).ok).toBe(true);
  });
  it("cho huỷ khi còn đúng 30 phút", () => {
    expect(canCancel(booking, at("09:30")).ok).toBe(true);
  });
  it("không cho huỷ khi còn dưới 30 phút", () => {
    const r = canCancel(booking, at("09:31"));
    expect(r.ok === false && r.message).toMatch(/30 phút/);
  });
  it("không cho huỷ lượt đã bắt đầu", () => {
    expect(canCancel(booking, at("10:15")).ok).toBe(false);
  });
});

describe("findAvailableRooms", () => {
  it("loại phòng đã đặt và phòng không đủ chỗ", () => {
    const free = findAvailableRooms(rooms, existing, "2026-12-11T10:00", "2026-12-11T11:00", 5);
    expect(free.map((r) => r.id)).toEqual(["B202"]);
    expect(findAvailableRooms(rooms, existing, "2026-12-11T10:00", "2026-12-11T11:00", 10)).toEqual([]);
  });
});
