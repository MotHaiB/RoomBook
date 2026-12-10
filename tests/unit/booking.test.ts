import { describe, it, expect } from "vitest";
import { isOverlapping, validateBooking, findAvailableRooms } from "../../src/lib/booking";
import type { Booking, Room } from "../../src/lib/types";

const rooms: Room[] = [
  { id: "A101", name: "A101", capacity: 40, amenities: [] },
  { id: "B202", name: "B202", capacity: 6, amenities: [] },
];
const existing: Booking[] = [
  { id: "1", roomId: "A101", bookedBy: "Nam", start: "2026-12-11T10:00", end: "2026-12-11T12:00", attendees: 10 },
];
const base = { roomId: "A101", bookedBy: "Lan", attendees: 5 };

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
    expect(validateBooking({ ...base, start: "2026-12-11T13:00", end: "2026-12-11T15:00" }, room, existing)).toEqual({ ok: true });
  });
  it("chặn đặt trùng giờ cùng phòng", () => {
    const r = validateBooking({ ...base, start: "2026-12-11T11:00", end: "2026-12-11T13:00" }, room, existing);
    expect(r.ok === false && r.code).toBe("CONFLICT");
  });
  it("cho phép cùng giờ nhưng khác phòng", () => {
    const r = validateBooking({ ...base, roomId: "B202", start: "2026-12-11T10:00", end: "2026-12-11T12:00" }, rooms[1], existing);
    expect(r.ok).toBe(true);
  });
  it.each([
    ["giờ kết thúc trước giờ bắt đầu", "2026-12-11T15:00", "2026-12-11T14:00"],
    ["ngoài giờ mở cửa", "2026-12-11T06:00", "2026-12-11T08:00"],
    ["quá 4 tiếng", "2026-12-11T13:00", "2026-12-11T18:00"],
    ["không tròn giờ", "2026-12-11T13:30", "2026-12-11T14:30"],
  ])("báo lỗi khi %s", (_, start, end) => {
    const r = validateBooking({ ...base, start, end }, room, existing);
    expect(r.ok === false && r.code).toBe("INVALID");
  });
  it("báo lỗi khi vượt sức chứa", () => {
    const r = validateBooking({ ...base, roomId: "B202", attendees: 7, start: "2026-12-11T13:00", end: "2026-12-11T14:00" }, rooms[1], []);
    expect(r.ok).toBe(false);
  });
  it("báo lỗi khi phòng không tồn tại", () => {
    expect(validateBooking({ ...base, start: "2026-12-11T13:00", end: "2026-12-11T14:00" }, undefined, []).ok).toBe(false);
  });
});

describe("findAvailableRooms", () => {
  it("loại phòng đã đặt và phòng không đủ chỗ", () => {
    const free = findAvailableRooms(rooms, existing, "2026-12-11T10:00", "2026-12-11T11:00", 5);
    expect(free.map((r) => r.id)).toEqual(["B202"]);
    expect(findAvailableRooms(rooms, existing, "2026-12-11T10:00", "2026-12-11T11:00", 10)).toEqual([]);
  });
});
