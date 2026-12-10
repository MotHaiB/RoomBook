// Kiểu dữ liệu dùng chung – nguồn chuẩn cho cả nhóm. Đổi gì phải báo người còn lại.

export type Room = {
  id: string; // "A101"
  name: string;
  capacity: number;
  amenities: string[]; // ["projector", "whiteboard"]
};

export type Booking = {
  id: string;
  roomId: string;
  bookedBy: string;
  start: string; // ISO giờ địa phương, ví dụ "2026-12-11T14:00"
  end: string;
  attendees: number;
};

export type NewBooking = Omit<Booking, "id">;

export type ValidationResult =
  | { ok: true }
  | { ok: false; code: "INVALID" | "CONFLICT"; message: string };
