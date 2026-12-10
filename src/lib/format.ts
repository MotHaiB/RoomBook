const WEEKDAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

/** Date → "Thứ Năm, 10/12" */
export function formatLongDate(d: Date): string {
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`;
}

/** 14 → "14:00" */
export function formatHour(h: number): string {
  return `${String(h).padStart(2, "0")}:00`;
}

export const AMENITY_LABELS: Record<string, string> = {
  projector: "Máy chiếu",
  whiteboard: "Bảng trắng",
  tv: "TV",
  computers: "Máy tính",
};

export function amenityLabel(key: string): string {
  return AMENITY_LABELS[key] ?? key;
}
