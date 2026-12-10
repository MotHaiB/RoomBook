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

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Kiểm tra kiểu dữ liệu body của POST /api/bookings. Quy tắc nghiệp vụ do validateBooking xử lý. */
export function parseNewBooking(body: unknown): { ok: true; booking: NewBooking } | { ok: false; message: string } {
  if (!body || typeof body !== "object") return { ok: false, message: "Dữ liệu gửi lên không hợp lệ." };
  const b = body as Record<string, unknown>;
  if (typeof b.roomId !== "string" || !b.roomId.trim()) return { ok: false, message: "Thiếu mã phòng." };
  if (typeof b.bookedBy !== "string") return { ok: false, message: "Vui lòng nhập tên người đặt." };
  if (typeof b.start !== "string" || typeof b.end !== "string" || !LOCAL_ISO_RE.test(b.start) || !LOCAL_ISO_RE.test(b.end))
    return { ok: false, message: "Thời gian phải có dạng YYYY-MM-DDTHH:mm." };
  if (typeof b.attendees !== "number" || !Number.isInteger(b.attendees))
    return { ok: false, message: "Số người phải là số nguyên." };
  return {
    ok: true,
    booking: { roomId: b.roomId.trim(), bookedBy: b.bookedBy.trim(), start: b.start, end: b.end, attendees: b.attendees },
  };
}
