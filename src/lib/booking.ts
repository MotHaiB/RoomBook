import type { Booking, NewBooking, Room, ValidationResult } from "./types";

export const OPEN_HOUR = 7;
export const CLOSE_HOUR = 21;
export const MAX_HOURS = 4;

const toMs = (iso: string) => new Date(iso).getTime();

/** Hai khoảng [start, end) trùng nhau khi a.start < b.end && b.start < a.end. Chạm biên không tính. */
export function isOverlapping(
  a: Pick<Booking, "start" | "end">,
  b: Pick<Booking, "start" | "end">,
): boolean {
  return toMs(a.start) < toMs(b.end) && toMs(b.start) < toMs(a.end);
}

/** Kiểm tra khung giờ: hợp lệ, tròn giờ, cùng ngày, trong giờ mở cửa, tối đa MAX_HOURS tiếng. */
export function validateTimeRange(startIso: string, endIso: string): ValidationResult {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (isNaN(start.getTime()) || isNaN(end.getTime()))
    return { ok: false, code: "INVALID", message: "Thời gian không hợp lệ." };
  if (end <= start) return { ok: false, code: "INVALID", message: "Giờ kết thúc phải sau giờ bắt đầu." };
  if (start.getMinutes() !== 0 || end.getMinutes() !== 0)
    return { ok: false, code: "INVALID", message: "Chỉ đặt theo khung tròn giờ." };
  if (start.toDateString() !== end.toDateString())
    return { ok: false, code: "INVALID", message: "Lượt đặt phải nằm trong cùng một ngày." };
  if (start.getHours() < OPEN_HOUR || end.getHours() > CLOSE_HOUR)
    return { ok: false, code: "INVALID", message: `Chỉ đặt trong giờ ${OPEN_HOUR}:00–${CLOSE_HOUR}:00.` };
  const hours = (end.getTime() - start.getTime()) / 3_600_000;
  if (hours > MAX_HOURS) return { ok: false, code: "INVALID", message: `Mỗi lượt tối đa ${MAX_HOURS} tiếng.` };
  return { ok: true };
}

export function validateBooking(
  booking: NewBooking,
  room: Room | undefined,
  existing: Booking[],
): ValidationResult {
  if (!room) return { ok: false, code: "INVALID", message: "Phòng không tồn tại." };
  if (!booking.bookedBy?.trim()) return { ok: false, code: "INVALID", message: "Vui lòng nhập tên người đặt." };

  const timeCheck = validateTimeRange(booking.start, booking.end);
  if (!timeCheck.ok) return timeCheck;

  if (booking.attendees < 1 || booking.attendees > room.capacity)
    return { ok: false, code: "INVALID", message: `Số người phải từ 1 đến ${room.capacity}.` };

  const clash = existing.find((b) => b.roomId === booking.roomId && isOverlapping(b, booking));
  if (clash)
    return { ok: false, code: "CONFLICT", message: `Phòng đã có người đặt từ ${clash.start.slice(11)} đến ${clash.end.slice(11)}.` };

  return { ok: true };
}

/** Phòng còn trống trong khoảng thời gian, đủ chỗ cho minCapacity người. Dùng cho chatbot. */
export function findAvailableRooms(
  rooms: Room[],
  bookings: Booking[],
  start: string,
  end: string,
  minCapacity = 1,
): Room[] {
  return rooms.filter(
    (r) =>
      r.capacity >= minCapacity &&
      !bookings.some((b) => b.roomId === r.id && isOverlapping(b, { start, end })),
  );
}
