import { access, copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { BACKUP_FILE, BOOKINGS_FILE } from "./data-backup";

/** Sao lưu dữ liệu đặt phòng thật rồi bắt đầu E2E với lịch trống. */
export default async function globalSetup() {
  await mkdir(path.dirname(BACKUP_FILE), { recursive: true });
  // Còn bản sao lưu từ lượt chạy trước bị ngắt giữa chừng (teardown chưa chạy) → đó mới là dữ liệu thật,
  // không được ghi đè bằng file đang rỗng.
  const leftover = await access(BACKUP_FILE).then(
    () => true,
    () => false,
  );
  if (!leftover) await copyFile(BOOKINGS_FILE, BACKUP_FILE);
  await writeFile(BOOKINGS_FILE, "[]\n");
}
