import { mockBookings, mockRooms } from "./mock";
import type { Booking, Room } from "./types";

/**
 * Lớp gọi API phía client. Mặc định dùng mock để làm UI song song với người B.
 * Khi API thật đã merge: đặt NEXT_PUBLIC_USE_MOCK=false trong .env (hoặc xoá nhánh mock).
 */
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
const MOCK_DELAY_MS = 400;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new ApiError(`Yêu cầu thất bại (${res.status})`, res.status);
  return res.json() as Promise<T>;
}

export async function getRooms(): Promise<Room[]> {
  if (USE_MOCK) {
    await wait(MOCK_DELAY_MS);
    return mockRooms;
  }
  return getJson<Room[]>("/api/rooms");
}

/** Lượt đặt trong ngày `dateKey` (YYYY-MM-DD). */
export async function getBookings(dateKey: string): Promise<Booking[]> {
  if (USE_MOCK) {
    await wait(MOCK_DELAY_MS);
    return mockBookings(dateKey);
  }
  return getJson<Booking[]>(`/api/bookings?date=${encodeURIComponent(dateKey)}`);
}
