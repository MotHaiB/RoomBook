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

export function getRules(): Promise<string> {
  return readFile(file("rules.md"), "utf8");
}

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | Extract<ValidationResult, { ok: false }>;

/** Kiểm tra hợp lệ + trùng giờ rồi ghi vào data/bookings.json. */
export async function createBooking(input: NewBooking): Promise<CreateBookingResult> {
  const [rooms, bookings] = await Promise.all([getRooms(), getBookings()]);
  const result = validateBooking(input, rooms.find((r) => r.id === input.roomId), bookings);
  if (!result.ok) return result;

  const booking: Booking = { id: randomUUID(), ...input };
  await saveBookings([...bookings, booking]);
  return { ok: true, booking };
}
