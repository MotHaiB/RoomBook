import { describe, it, expect } from "vitest";
import {
  MAX_HOURS_MESSAGE,
  SLOT_HOURS,
  getSlotBlocks,
  getSlotStates,
  nextDays,
  parseDateKey,
  toggleSlot,
  type SlotState,
} from "../../src/lib/schedule";
import type { Booking } from "../../src/lib/types";

const date = "2026-12-11"; // Thứ Sáu
const dayBefore = new Date("2026-12-10T12:00");
const allFree: SlotState[] = SLOT_HOURS.map(() => "free");

const booking = (id: string, roomId: string, s: number, e: number): Booking => ({
  id,
  roomId,
  bookedBy: `Người ${id}`,
  start: `${date}T${String(s).padStart(2, "0")}:00`,
  end: `${date}T${String(e).padStart(2, "0")}:00`,
  attendees: 3,
});

describe("parseDateKey", () => {
  it("trả về 00:00 giờ địa phương đúng ngày", () => {
    const d = parseDateKey("2026-12-11");
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 11, 0]);
  });
});

describe("nextDays", () => {
  it("trả 7 ngày liên tiếp, Chủ nhật đóng cửa", () => {
    const days = nextDays(new Date("2026-12-10T15:30"));
    expect(days.map((d) => d.dateKey)).toEqual([
      "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16",
    ]);
    expect(days.filter((d) => d.closed).map((d) => d.dateKey)).toEqual(["2026-12-13"]);
  });

  it("qua tháng/năm đúng", () => {
    const days = nextDays(new Date("2026-12-30T08:00"), 3);
    expect(days.map((d) => d.dateKey)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
  });
});

describe("toggleSlot", () => {
  it("chạm khung trống đầu tiên → chọn 1 tiếng", () => {
    expect(toggleSlot(null, 14, allFree, 4)).toEqual({ selection: { start: 14, end: 15 } });
  });

  it("chạm khung liền kề sau → kéo dài", () => {
    expect(toggleSlot({ start: 14, end: 15 }, 15, allFree, 4)).toEqual({ selection: { start: 14, end: 16 } });
  });

  it("chạm khung liền kề trước → kéo dài về trước", () => {
    expect(toggleSlot({ start: 14, end: 16 }, 13, allFree, 4)).toEqual({ selection: { start: 13, end: 16 } });
  });

  it("vượt 4 tiếng → giữ nguyên và báo lỗi", () => {
    expect(toggleSlot({ start: 14, end: 18 }, 18, allFree, 4)).toEqual({
      selection: { start: 14, end: 18 },
      error: MAX_HOURS_MESSAGE,
    });
  });

  it("chạm khung không liền kề → bắt đầu lại", () => {
    expect(toggleSlot({ start: 8, end: 10 }, 14, allFree, 4)).toEqual({ selection: { start: 14, end: 15 } });
  });

  it("chạm lại khung đang chọn → bỏ chọn", () => {
    expect(toggleSlot({ start: 14, end: 16 }, 15, allFree, 4)).toEqual({ selection: null });
  });

  it("khung đã đặt / đã qua không bấm được", () => {
    const states = [...allFree];
    states[SLOT_HOURS.indexOf(15)] = "booked";
    states[0] = "past";
    expect(toggleSlot({ start: 14, end: 15 }, 15, states, 4)).toEqual({ selection: { start: 14, end: 15 } });
    expect(toggleSlot(null, 7, states, 4)).toEqual({ selection: null });
  });
});

describe("getSlotBlocks", () => {
  const bookings = [booking("1", "A101", 8, 11), booking("2", "A101", 11, 12), booking("3", "B201", 14, 16)];

  it("gộp lượt đặt nhiều tiếng thành một khối, chạm biên là 2 khối riêng", () => {
    const blocks = getSlotBlocks("A101", bookings, date, dayBefore);
    expect(blocks.map((b) => [b.kind, b.start, b.end])).toEqual([
      ["free", 7, 8],
      ["booked", 8, 11],
      ["booked", 11, 12],
      ...[12, 13, 14, 15, 16, 17, 18, 19, 20].map((h) => ["free", h, h + 1]),
    ]);
  });

  it("tổng số giờ của các khối luôn là 14", () => {
    const blocks = getSlotBlocks("A101", bookings, date, dayBefore);
    expect(blocks.reduce((n, b) => n + b.end - b.start, 0)).toBe(14);
  });

  it("lượt đặt có id trong mineIds là 'mine'", () => {
    const blocks = getSlotBlocks("A101", bookings, date, dayBefore, new Set(["2"]));
    expect(blocks.find((b) => b.start === 11)?.kind).toBe("mine");
    expect(blocks.find((b) => b.start === 8)?.kind).toBe("booked");
  });

  it("khung đã bắt đầu là 'past', khớp getSlotStates", () => {
    const now = new Date(`${date}T13:30`);
    const blocks = getSlotBlocks("B201", bookings, date, now);
    const states = getSlotStates("B201", bookings, date, now);
    for (const b of blocks) {
      for (let h = b.start; h < b.end; h++) {
        const s = states[SLOT_HOURS.indexOf(h)];
        expect(b.kind === "mine" ? "booked" : b.kind).toBe(s);
      }
    }
    expect(blocks.find((b) => b.start === 13)?.kind).toBe("past");
    expect(blocks.find((b) => b.start === 14)?.kind).toBe("booked");
  });
});
