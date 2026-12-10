import path from "node:path";

export const BOOKINGS_FILE = path.join(process.cwd(), "data", "bookings.json");
export const BACKUP_FILE = path.join(process.cwd(), "test-results", "bookings.backup.json");
