import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { validateBooking } from "./booking";
import type { Booking, NewBooking, Room, ValidationResult } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const file = (name: string) => path.join(DATA_DIR, name);

async function readJson<T>(name: string): Promise<T> {
  return JSON.parse(await readFile(file(name), "utf8")) as T;
}

export function getRooms(): Promise<Room[]> {
  return readJson<Room[]>("rooms.json");
}

export function getBookings(): Promise<Booking[]> {
  return readJson<Booking[]>("bookings.json");
}

export async function saveBookings(bookings: Booking[]): Promise<void> {
  await writeFile(file("bookings.json"), JSON.stringify(bookings, null, 2) + "\n", "utf8");
}

/** Lượt đặt bắt đầu trong ngày `date` (YYYY-MM-DD), sắp theo giờ bắt đầu. */
export async function getBookingsByDate(date: string): Promise<Booking[]> {
  const bookings = await getBookings();
  return bookings.filter((b) => b.start.startsWith(date)).sort((a, b) => a.start.localeCompare(b.start));
}

// Các thao tác đọc-sửa-ghi chạy lần lượt để hai request cùng lúc không ghi đè nhau.
let writeQueue: Promise<unknown> = Promise.resolve();
function serialized<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => undefined);
  return run;
}

export function getRules(): Promise<string> {
  return readFile(file("rules.md"), "utf8");
}

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | Extract<ValidationResult, { ok: false }>;

/** Kiểm tra hợp lệ + trùng giờ rồi ghi vào data/bookings.json. */
export function createBooking(input: NewBooking): Promise<CreateBookingResult> {
  return serialized(async () => {
    const [rooms, bookings] = await Promise.all([getRooms(), getBookings()]);
    const result = validateBooking(input, rooms.find((r) => r.id === input.roomId), bookings);
    if (!result.ok) return result;

    const booking: Booking = { id: randomUUID(), ...input };
    await saveBookings([...bookings, booking]);
    return { ok: true, booking };
  });
}

/** Xoá lượt đặt theo id. Trả về false nếu không tìm thấy. */
export function deleteBooking(id: string): Promise<boolean> {
  return serialized(async () => {
    const bookings = await getBookings();
    const rest = bookings.filter((b) => b.id !== id);
    if (rest.length === bookings.length) return false;
    await saveBookings(rest);
    return true;
  });
}
