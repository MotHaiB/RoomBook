import { CLOSE_HOUR, MAX_HOURS, OPEN_HOUR, findAvailableRooms } from "./booking";
import { formatHour } from "./format";
import { parseDateKey, slotIso } from "./schedule";
import type { Booking, NewBooking, Room } from "./types";

/** Giá trị form S3 – Đặt phòng. Giờ là số nguyên (14 = 14:00). */
export type BookingFormValues = {
  roomId: string;
  dateKey: string;
  start: number;
  end: number;
  attendees: number;
  bookedBy: string;
};

export type BookingFormField = "roomId" | "dateKey" | "start" | "end" | "attendees" | "bookedBy";
export type BookingFormErrors = Partial<Record<BookingFormField, string>>;

export const NAME_MIN = 2;
export const NAME_MAX = 50;

/** Giờ bắt đầu chọn được: 07…20. */
export const START_HOURS: number[] = Array.from({ length: CLOSE_HOUR - OPEN_HOUR }, (_, i) => OPEN_HOUR + i);

/** Giờ kết thúc chọn được khi bắt đầu lúc `start`: start+1 … min(start+4, 21). */
export function endHourOptions(start: number): number[] {
  const last = Math.min(start + MAX_HOURS, CLOSE_HOUR);
  return Array.from({ length: Math.max(0, last - start) }, (_, i) => start + 1 + i);
}

/** Đổi giờ bắt đầu: giữ số tiếng cũ nếu còn hợp lệ, không thì cắt về giờ hợp lệ gần nhất. */
export function changeStart(values: BookingFormValues, start: number): BookingFormValues {
  const options = endHourOptions(start);
  const wanted = start + Math.max(1, values.end - values.start);
  const end = options.includes(wanted) ? wanted : options.at(-1)!;
  return { ...values, start, end };
}

/** Kiểm tra form phía client (cùng quy tắc với server, thông báo theo design/screens.md). */
export function validateBookingForm(values: BookingFormValues, room: Room | undefined, now: Date): BookingFormErrors {
  const errors: BookingFormErrors = {};

  if (!room) errors.roomId = "Vui lòng chọn phòng.";

  const day = parseDateKey(values.dateKey);
  if (isNaN(day.getTime())) errors.dateKey = "Vui lòng chọn ngày.";
  else if (day.getDay() === 0) errors.dateKey = "Chủ nhật phòng đóng cửa.";

  if (values.start < OPEN_HOUR || values.start >= CLOSE_HOUR) errors.start = "Giờ mở cửa 07:00–21:00.";
  if (values.end <= values.start) errors.end = "Giờ kết thúc phải sau giờ bắt đầu.";
  else if (values.end - values.start > MAX_HOURS) errors.end = "Mỗi lượt đặt tối đa 4 tiếng.";
  else if (values.end > CLOSE_HOUR) errors.end = "Phòng đóng cửa lúc 21:00.";

  if (!errors.dateKey && !errors.start) {
    const startAt = new Date(slotIso(values.dateKey, values.start));
    if (startAt.getTime() <= now.getTime()) errors.start = "Khung giờ này đã qua.";
  }

  if (!Number.isInteger(values.attendees) || values.attendees < 1) errors.attendees = "Số người tối thiểu là 1.";
  else if (room && values.attendees > room.capacity)
    errors.attendees = `${room.id} chỉ chứa tối đa ${room.capacity} người.`;

  const name = values.bookedBy.trim();
  if (!name) errors.bookedBy = "Vui lòng nhập tên người đặt.";
  else if (name.length < NAME_MIN || name.length > NAME_MAX)
    errors.bookedBy = `Tên người đặt dài ${NAME_MIN}–${NAME_MAX} ký tự.`;

  return errors;
}

export function hasErrors(errors: BookingFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function toNewBooking(values: BookingFormValues): NewBooking {
  return {
    roomId: values.roomId,
    bookedBy: values.bookedBy.trim(),
    start: slotIso(values.dateKey, values.start),
    end: slotIso(values.dateKey, values.end),
    attendees: values.attendees,
  };
}

/** "14:00–16:00" */
export function formatRange(start: number, end: number): string {
  return `${formatHour(start)}–${formatHour(end)}`;
}

/** F3 – phòng khác đủ chỗ cho `attendees` người, sức chứa nhỏ dần. */
export function roomsWithCapacity(rooms: Room[], attendees: number, excludeId?: string): Room[] {
  return rooms
    .filter((r) => r.id !== excludeId && r.capacity >= attendees)
    .sort((a, b) => b.capacity - a.capacity);
}

/** F2 – phòng khác còn trống đúng khung giờ đã chọn và đủ chỗ (dựa trên lịch vừa tải lại). */
export function conflictAlternatives(rooms: Room[], bookings: Booking[], values: BookingFormValues): Room[] {
  const { start, end } = toNewBooking(values);
  return findAvailableRooms(rooms, bookings, start, end, values.attendees).filter((r) => r.id !== values.roomId);
}
