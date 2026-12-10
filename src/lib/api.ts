import { mockBookings, mockRooms } from "./mock";
import type { Booking, NewBooking, Room } from "./types";

/**
 * Lớp gọi API phía client. Mặc định gọi API thật (/api/...).
 * Đặt NEXT_PUBLIC_USE_MOCK=true trong .env để dùng mock data (src/lib/mock.ts) khi cần làm UI offline.
 */
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";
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

let mockSeq = 0;

/** POST /api/bookings. Lỗi 400/409 ném ApiError kèm thông báo tiếng Việt từ server. */
export async function createBooking(input: NewBooking): Promise<Booking> {
  if (USE_MOCK) {
    await wait(MOCK_DELAY_MS);
    return { ...input, id: `mock-new-${++mockSeq}` };
  }
  const res = await fetch("/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
    const message = typeof body?.error === "string" ? body.error : `Yêu cầu thất bại (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return res.json() as Promise<Booking>;
}
