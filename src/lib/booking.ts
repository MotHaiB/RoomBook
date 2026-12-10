import type { Booking, NewBooking, Room, ValidationResult } from "./types";

export const OPEN_HOUR = 7;
export const CLOSE_HOUR = 21;
export const MAX_HOURS = 4;
export const CANCEL_BEFORE_MINUTES = 30;
export const TIME_ZONE = "Asia/Ho_Chi_Minh";

const toMs = (iso: string) => new Date(iso).getTime();

/** Hai khoảng [start, end) trùng nhau khi a.start < b.end && b.start < a.end. Chạm biên không tính. */
export function isOverlapping(
  a: Pick<Booking, "start" | "end">,
  b: Pick<Booking, "start" | "end">,
): boolean {
  return toMs(a.start) < toMs(b.end) && toMs(b.start) < toMs(a.end);
}

/**
 * Giờ hiện tại ở Việt Nam, dạng Date "giờ địa phương" – cùng hệ quy chiếu với chuỗi start/end
 * (vốn được parse theo giờ máy). Nhờ vậy so sánh vẫn đúng khi server chạy UTC như trên Vercel.
 */
export function vietnamNow(now: Date): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;
  return new Date(`${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}`);
}

/** Kiểm tra khung giờ: hợp lệ, tròn giờ, cùng ngày, không phải Chủ nhật, trong giờ mở cửa, tối đa MAX_HOURS tiếng. */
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
  if (start.getDay() === 0)
    return { ok: false, code: "INVALID", message: "Phòng chỉ mở cửa từ thứ Hai đến thứ Bảy, không nhận đặt Chủ nhật." };
  if (start.getHours() < OPEN_HOUR || end.getHours() > CLOSE_HOUR)
    return { ok: false, code: "INVALID", message: `Chỉ đặt trong giờ ${OPEN_HOUR}:00–${CLOSE_HOUR}:00.` };
  const hours = (end.getTime() - start.getTime()) / 3_600_000;
  if (hours > MAX_HOURS) return { ok: false, code: "INVALID", message: `Mỗi lượt tối đa ${MAX_HOURS} tiếng.` };
  return { ok: true };
}

/** Giờ bắt đầu phải ở tương lai (theo giờ Việt Nam). */
export function validateNotPast(startIso: string, now: Date): ValidationResult {
  if (new Date(startIso) <= vietnamNow(now))
    return { ok: false, code: "INVALID", message: "Không thể đặt khung giờ đã qua." };
  return { ok: true };
}

/** Chỉ được huỷ khi còn ít nhất CANCEL_BEFORE_MINUTES phút trước giờ bắt đầu. */
export function canCancel(booking: Pick<Booking, "start">, now: Date): ValidationResult {
  const minutesLeft = (new Date(booking.start).getTime() - vietnamNow(now).getTime()) / 60_000;
  if (minutesLeft < CANCEL_BEFORE_MINUTES)
    return {
      ok: false,
      code: "CONFLICT",
      message: `Chỉ được huỷ trước giờ bắt đầu ít nhất ${CANCEL_BEFORE_MINUTES} phút.`,
    };
  return { ok: true };
}

export function validateBooking(
  booking: NewBooking,
  room: Room | undefined,
  existing: Booking[],
  now: Date = new Date(),
): ValidationResult {
  if (!room) return { ok: false, code: "INVALID", message: "Phòng không tồn tại." };
  if (!booking.bookedBy?.trim()) return { ok: false, code: "INVALID", message: "Vui lòng nhập tên người đặt." };

  const timeCheck = validateTimeRange(booking.start, booking.end);
  if (!timeCheck.ok) return timeCheck;
  const pastCheck = validateNotPast(booking.start, now);
  if (!pastCheck.ok) return pastCheck;

  if (!Number.isInteger(booking.attendees) || booking.attendees < 1 || booking.attendees > room.capacity)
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
