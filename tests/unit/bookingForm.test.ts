import { describe, it, expect } from "vitest";
import {
  START_HOURS,
  changeStart,
  conflictAlternatives,
  endHourOptions,
  formatRange,
  hasErrors,
  roomsWithCapacity,
  toNewBooking,
  validateBookingForm,
  type BookingFormValues,
} from "../../src/lib/bookingForm";
import type { Booking, Room } from "../../src/lib/types";

const rooms: Room[] = [
  { id: "A101", name: "Phòng học A101", capacity: 40, amenities: [] },
  { id: "A102", name: "Phòng học A102", capacity: 30, amenities: [] },
  { id: "B201", name: "Phòng họp nhóm B201", capacity: 8, amenities: [] },
  { id: "B202", name: "Phòng họp nhóm B202", capacity: 6, amenities: [] },
];
const [A101, , B201] = rooms;
const now = new Date("2026-12-10T12:00"); // Thứ Năm
const valid: BookingFormValues = {
  roomId: "A101",
  dateKey: "2026-12-11", // Thứ Sáu
  start: 14,
  end: 16,
  attendees: 6,
  bookedBy: "Nguyễn Văn A",
};

describe("endHourOptions", () => {
  it("cho tối đa 4 tiếng sau giờ bắt đầu", () => {
    expect(endHourOptions(14)).toEqual([15, 16, 17, 18]);
  });
  it("không vượt giờ đóng cửa 21:00", () => {
    expect(endHourOptions(19)).toEqual([20, 21]);
    expect(endHourOptions(20)).toEqual([21]);
  });
  it("giờ bắt đầu là 07…20", () => {
    expect(START_HOURS[0]).toBe(7);
    expect(START_HOURS.at(-1)).toBe(20);
  });
});

describe("changeStart", () => {
  it("giữ nguyên số tiếng khi còn hợp lệ", () => {
    expect(changeStart(valid, 9)).toMatchObject({ start: 9, end: 11 });
  });
  it("cắt giờ kết thúc về 21:00 khi vượt giờ đóng cửa", () => {
    expect(changeStart({ ...valid, start: 14, end: 18 }, 19)).toMatchObject({ start: 19, end: 21 });
  });
});

describe("validateBookingForm", () => {
  it("form hợp lệ không có lỗi", () => {
    expect(hasErrors(validateBookingForm(valid, A101, now))).toBe(false);
  });
  it("bắt buộc tên người đặt", () => {
    expect(validateBookingForm({ ...valid, bookedBy: "   " }, A101, now).bookedBy).toBe("Vui lòng nhập tên người đặt.");
  });
  it("tên phải dài 2–50 ký tự", () => {
    expect(validateBookingForm({ ...valid, bookedBy: "A" }, A101, now).bookedBy).toBeDefined();
    expect(validateBookingForm({ ...valid, bookedBy: "x".repeat(51) }, A101, now).bookedBy).toBeDefined();
    expect(validateBookingForm({ ...valid, bookedBy: "x".repeat(50) }, A101, now).bookedBy).toBeUndefined();
  });
  it("giờ kết thúc phải sau giờ bắt đầu", () => {
    expect(validateBookingForm({ ...valid, end: 14 }, A101, now).end).toBe("Giờ kết thúc phải sau giờ bắt đầu.");
  });
  it("tối đa 4 tiếng", () => {
    expect(validateBookingForm({ ...valid, start: 9, end: 14 }, A101, now).end).toBe("Mỗi lượt đặt tối đa 4 tiếng.");
  });
  it("số người vượt sức chứa báo theo mã phòng (F3)", () => {
    const errors = validateBookingForm({ ...valid, roomId: "B201", attendees: 12 }, B201, now);
    expect(errors.attendees).toBe("B201 chỉ chứa tối đa 8 người.");
  });
  it("đúng bằng sức chứa là hợp lệ", () => {
    expect(validateBookingForm({ ...valid, roomId: "B201", attendees: 8 }, B201, now).attendees).toBeUndefined();
  });
  it("số người tối thiểu 1", () => {
    expect(validateBookingForm({ ...valid, attendees: 0 }, A101, now).attendees).toBeDefined();
  });
  it("chặn Chủ nhật", () => {
    expect(validateBookingForm({ ...valid, dateKey: "2026-12-13" }, A101, now).dateKey).toBe("Chủ nhật phòng đóng cửa.");
  });
  it("chặn khung giờ đã qua, kể cả khung đang diễn ra", () => {
    const today = { ...valid, dateKey: "2026-12-10" };
    expect(validateBookingForm({ ...today, start: 11, end: 12 }, A101, now).start).toBe("Khung giờ này đã qua.");
    expect(validateBookingForm({ ...today, start: 12, end: 13 }, A101, now).start).toBe("Khung giờ này đã qua.");
    expect(validateBookingForm({ ...today, start: 13, end: 14 }, A101, now).start).toBeUndefined();
  });
  it("báo lỗi khi không có phòng", () => {
    expect(validateBookingForm(valid, undefined, now).roomId).toBeDefined();
  });
});

describe("toNewBooking", () => {
  it("đổi giờ sang ISO giờ địa phương và cắt khoảng trắng tên", () => {
    expect(toNewBooking({ ...valid, bookedBy: "  Lan  " })).toEqual({
      roomId: "A101",
      bookedBy: "Lan",
      start: "2026-12-11T14:00",
      end: "2026-12-11T16:00",
      attendees: 6,
    });
  });
});

describe("formatRange", () => {
  it("định dạng HH:00–HH:00", () => {
    expect(formatRange(7, 9)).toBe("07:00–09:00");
  });
});

describe("roomsWithCapacity (F3)", () => {
  it("chỉ gợi ý phòng khác đủ chỗ, lớn trước", () => {
    expect(roomsWithCapacity(rooms, 12, "B201").map((r) => r.id)).toEqual(["A101", "A102"]);
  });
});

describe("conflictAlternatives (F2)", () => {
  const b = (roomId: string, s: string, e: string): Booking => ({
    id: roomId + s,
    roomId,
    bookedBy: "X",
    start: `2026-12-11T${s}`,
    end: `2026-12-11T${e}`,
    attendees: 2,
  });
  it("gợi ý phòng khác còn trống và đủ chỗ, bỏ phòng đang chọn", () => {
    const bookings = [b("A101", "14:00", "16:00"), b("A102", "15:00", "16:00")];
    // 6 người: B201 (8) đủ, B202 (6) đủ, A102 bận
    expect(conflictAlternatives(rooms, bookings, valid).map((r) => r.id)).toEqual(["B201", "B202"]);
  });
  it("chạm biên không tính là trùng", () => {
    const bookings = [b("A102", "12:00", "14:00"), b("A102", "16:00", "17:00")];
    expect(conflictAlternatives(rooms, bookings, valid).map((r) => r.id)).toContain("A102");
  });
});
