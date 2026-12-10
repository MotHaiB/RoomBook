import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { BACKUP_FILE, BOOKINGS_FILE } from "./data-backup";

/** Sao lưu dữ liệu đặt phòng thật rồi bắt đầu E2E với lịch trống. */
export default async function globalSetup() {
  await mkdir(path.dirname(BACKUP_FILE), { recursive: true });
  await copyFile(BOOKINGS_FILE, BACKUP_FILE);
  await writeFile(BOOKINGS_FILE, "[]\n");
}
