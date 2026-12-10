import { copyFile, rm } from "node:fs/promises";
import { BACKUP_FILE, BOOKINGS_FILE } from "./data-backup";

/** Trả lại dữ liệu đặt phòng như trước khi chạy E2E. */
export default async function globalTeardown() {
  await copyFile(BACKUP_FILE, BOOKINGS_FILE);
  await rm(BACKUP_FILE, { force: true });
}
