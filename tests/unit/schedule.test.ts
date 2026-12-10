import { describe, it, expect } from "vitest";
import { SLOT_HOURS, countFree, getSlotStates, slotIso, toDateKey } from "../../src/lib/schedule";
import { formatLongDate, amenityLabel } from "../../src/lib/format";
import type { Booking } from "../../src/lib/types";

const date = "2026-12-11";
const bookings: Booking[] = [
  { id: "1", roomId: "A101", bookedBy: "Nam", start: "2026-12-11T08:00", end: "2026-12-11T10:00", attendees: 10 },
  { id: "2", roomId: "B201", bookedBy: "Lan", start: "2026-12-11T14:00", end: "2026-12-11T16:00", attendees: 5 },
];
const dayBefore = new Date("2026-12-10T12:00");

describe("SLOT_HOURS", () => {
  it("có 14 khung từ 07:00 đến 20:00", () => {
    expect(SLOT_HOURS).toHaveLength(14);
    expect(SLOT_HOURS[0]).toBe(7);
    expect(SLOT_HOURS.at(-1)).toBe(20);
  });
});

describe("getSlotStates", () => {
  it("đánh dấu đúng các khung bị đặt của phòng, bỏ qua phòng khác", () => {
    const s = getSlotStates("A101", bookings, date, dayBefore);
    expect(s[0]).toBe("free"); // 07:00
    expect(s[1]).toBe("booked"); // 08:00
    expect(s[2]).toBe("booked"); // 09:00
    expect(s[3]).toBe("free"); // 10:00 – chạm biên không tính trùng
    expect(s[7]).toBe("free"); // 14:00 – B201 đặt, không ảnh hưởng A101
    expect(countFree(s)).toBe(12);
  });

  it("khung đã bắt đầu trong hôm nay là 'past'", () => {
    const s = getSlotStates("A102", [], date, new Date("2026-12-11T09:30"));
    expect(s.slice(0, 3)).toEqual(["past", "past", "past"]); // 07, 08, 09
    expect(s[3]).toBe("free"); // 10:00
  });

  it("ngày đã qua: mọi khung chưa đặt đều 'past'", () => {
    const s = getSlotStates("A101", bookings, date, new Date("2026-12-12T07:00"));
    expect(countFree(s)).toBe(0);
    expect(s[1]).toBe("booked");
  });
});

describe("format", () => {
  it("toDateKey và slotIso theo giờ địa phương", () => {
    expect(toDateKey(new Date(2026, 11, 1))).toBe("2026-12-01");
    expect(slotIso("2026-12-01", 7)).toBe("2026-12-01T07:00");
  });
  it("formatLongDate tiếng Việt", () => {
    expect(formatLongDate(new Date(2026, 11, 10))).toBe("Thứ Năm, 10/12");
  });
  it("amenityLabel dịch tiện ích, giữ nguyên key lạ", () => {
    expect(amenityLabel("projector")).toBe("Máy chiếu");
    expect(amenityLabel("sofa")).toBe("sofa");
  });
});
