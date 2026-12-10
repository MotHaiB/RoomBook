import { CLOSE_HOUR, OPEN_HOUR, isOverlapping } from "./booking";
import type { Booking } from "./types";

/** Trạng thái một khung 1 tiếng trên lịch (chưa tính "đang chọn" / "của bạn" – UI tự thêm). */
export type SlotState = "free" | "booked" | "past";

/** Các giờ bắt đầu trong ngày: 7, 8, …, 20 (14 khung). */
export const SLOT_HOURS: number[] = Array.from({ length: CLOSE_HOUR - OPEN_HOUR }, (_, i) => OPEN_HOUR + i);

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" theo giờ địa phương. */
export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-12-11", 14 → "2026-12-11T14:00" (định dạng ISO giờ địa phương như trong types.ts). */
export function slotIso(dateKey: string, hour: number): string {
  return `${dateKey}T${pad(hour)}:00`;
}

/** Trạng thái 14 khung giờ của một phòng trong một ngày. Khung đã bắt đầu (start ≤ now) tính là "past". */
export function getSlotStates(roomId: string, bookings: Booking[], dateKey: string, now: Date): SlotState[] {
  const roomBookings = bookings.filter((b) => b.roomId === roomId);
  return SLOT_HOURS.map((h) => {
    const slot = { start: slotIso(dateKey, h), end: slotIso(dateKey, h + 1) };
    if (roomBookings.some((b) => isOverlapping(b, slot))) return "booked";
    if (new Date(slot.start).getTime() <= now.getTime()) return "past";
    return "free";
  });
}

export function countFree(states: SlotState[]): number {
  return states.filter((s) => s === "free").length;
}

// ---------------------------------------------------------------------------
// S2 – Lịch theo ngày
// ---------------------------------------------------------------------------

/** "YYYY-MM-DD" → Date 00:00 giờ địa phương (tránh `new Date("YYYY-MM-DD")` bị hiểu là UTC). */
export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export type DayOption = { dateKey: string; date: Date; closed: boolean };

/** `count` ngày liên tiếp kể từ `today`; Chủ nhật đóng cửa. */
export function nextDays(today: Date, count = 7): DayOption[] {
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    return { dateKey: toDateKey(date), date, closed: date.getDay() === 0 };
  });
}

/** Khoảng giờ đang chọn: giờ bắt đầu (gồm) → giờ kết thúc (không gồm), ví dụ 14–16. */
export type Selection = { start: number; end: number };

export type SelectResult = { selection: Selection | null; error?: string };

export const MAX_HOURS_MESSAGE = "Tối đa 4 tiếng mỗi lượt";

/**
 * Chạm vào khung `hour` (luồng F1):
 * - chạm khung đang chọn → bỏ chọn;
 * - chạm khung liền kề ngay sau/trước khoảng → kéo dài (tối đa `maxHours`);
 * - chạm khung khác → bắt đầu lại từ khung đó;
 * - khung không trống thì bỏ qua.
 */
export function toggleSlot(
  selection: Selection | null,
  hour: number,
  states: SlotState[],
  maxHours: number,
): SelectResult {
  const state = states[SLOT_HOURS.indexOf(hour)];
  if (state !== "free") return { selection };

  if (selection && hour >= selection.start && hour < selection.end) return { selection: null };

  if (selection && (hour === selection.end || hour === selection.start - 1)) {
    const next = { start: Math.min(selection.start, hour), end: Math.max(selection.end, hour + 1) };
    if (next.end - next.start > maxHours) return { selection, error: MAX_HOURS_MESSAGE };
    return { selection: next };
  }

  return { selection: { start: hour, end: hour + 1 } };
}

export type SlotBlock =
  | { kind: "free"; start: number; end: number }
  | { kind: "past"; start: number; end: number }
  | { kind: "booked" | "mine"; start: number; end: number; booking: Booking };

/**
 * Các khối hiển thị trên lịch của một phòng: khung trống/đã qua là khối 1 tiếng,
 * một lượt đặt nhiều tiếng gộp thành một khối liền. `mineIds` = id lượt đặt của người dùng hiện tại.
 */
export function getSlotBlocks(
  roomId: string,
  bookings: Booking[],
  dateKey: string,
  now: Date,
  mineIds: ReadonlySet<string> = new Set(),
): SlotBlock[] {
  const dayStart = slotIso(dateKey, SLOT_HOURS[0]);
  const dayEnd = slotIso(dateKey, SLOT_HOURS.at(-1)! + 1);
  const roomBookings = bookings.filter(
    (b) => b.roomId === roomId && isOverlapping(b, { start: dayStart, end: dayEnd }),
  );

  const blocks: SlotBlock[] = [];
  for (const h of SLOT_HOURS) {
    const slot = { start: slotIso(dateKey, h), end: slotIso(dateKey, h + 1) };
    const booking = roomBookings.find((b) => isOverlapping(b, slot));
    if (booking) {
      const last = blocks.at(-1);
      if (last && "booking" in last && last.booking.id === booking.id) {
        last.end = h + 1;
      } else {
        blocks.push({ kind: mineIds.has(booking.id) ? "mine" : "booked", start: h, end: h + 1, booking });
      }
    } else {
      const past = new Date(slot.start).getTime() <= now.getTime();
      blocks.push({ kind: past ? "past" : "free", start: h, end: h + 1 });
    }
  }
  return blocks;
}
