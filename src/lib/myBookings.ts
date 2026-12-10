/**
 * "Của bạn": chưa có đăng nhập nên id các lượt đặt do người dùng này tạo được lưu trong localStorage
 * (thoả thuận trong PROJECT_STATUS.md). Chỉ gọi ở phía client.
 */
const KEY = "roombook:my-bookings";

export function getMyBookingIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(KEY);
    const ids: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function addMyBookingId(id: string): void {
  const ids = getMyBookingIds();
  ids.add(id);
  try {
    window.localStorage.setItem(KEY, JSON.stringify([...ids]));
  } catch {
    // localStorage bị chặn (chế độ riêng tư) → bỏ qua, chỉ mất nhãn "Của bạn".
  }
}
