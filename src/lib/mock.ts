import roomsJson from "../../data/rooms.json";
import type { Booking, Room } from "./types";

/** Mock data cho UI trong lúc chưa có API thật (người B). Cùng một lịch mẫu cho mọi ngày. */
export const mockRooms: Room[] = roomsJson;

const DAY_TEMPLATE: Array<[roomId: string, start: number, end: number, bookedBy: string, attendees: number]> = [
  ["A101", 8, 10, "Nguyễn Văn A", 12],
  ["A101", 17, 19, "CLB Tiếng Anh", 20],
  ["B201", 9, 12, "Nhóm đồ án K66", 6],
  ["B201", 14, 16, "Trần Thị B", 5],
  ["B201", 18, 21, "CLB Cờ vua", 8],
  ["B202", 10, 12, "Lê Minh", 4],
  ["B202", 15, 17, "Nhóm Marketing", 6],
  ["LAB1", 7, 11, "Lớp Lập trình Web", 25],
  ["LAB1", 13, 17, "Lớp Cơ sở dữ liệu", 24],
  ["LAB1", 18, 21, "Thi thử Tin học", 20],
];

const pad = (n: number) => String(n).padStart(2, "0");

export function mockBookings(dateKey: string): Booking[] {
  return DAY_TEMPLATE.map(([roomId, s, e, bookedBy, attendees], i) => ({
    id: `mock-${dateKey}-${i}`,
    roomId,
    bookedBy,
    attendees,
    start: `${dateKey}T${pad(s)}:00`,
    end: `${dateKey}T${pad(e)}:00`,
  }));
}
