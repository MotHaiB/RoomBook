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
