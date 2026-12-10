# RoomBook – Design Guideline

Nguồn nguyên tắc: *Vibe Code 101 – Bài 8: Vibe Design*. Bản thiết kế trên Stitch: project **RoomBook** (`projects/4874811476554057757`), design system "RoomBook – Calm Campus" (`assets/1880026762386015607`). File này là "nguồn chuẩn" cho mọi UI; khi sinh màn hình trên Stitch hay code component đều bám theo đây.

## 1. Ngôn ngữ thiết kế

| Thành phần | Quyết định |
|---|---|
| **Design story** | "Calm Campus" – gọn, sáng, đáng tin như bảng thông báo của trường; người dùng thấy ngay phòng nào trống, đặt trong 3 chạm. |
| **Phong cách** | Light mode, **Bento Grid** (thẻ chữ nhật bo góc, kích thước khác nhau nhưng thẳng hàng) + một chút **Glassmorphism** chỉ cho lớp nổi (thanh dưới, bottom sheet, khung chat) để tạo chiều sâu. Không dùng gradient sặc sỡ. |
| **Layout** | Mobile-first, 1 cột trên điện thoại; lưới 2–3 cột trên tablet/desktop. Lịch phòng × giờ là nội dung 2 chiều → dùng CSS Grid. |
| **Font** | `Be Vietnam Pro` (hỗ trợ tiếng Việt có dấu tốt) cho toàn bộ; số giờ dùng `tabular-nums` để thẳng cột. |
| **Hiệu ứng** | Micro-interaction ngắn 150–250 ms, ease-out; skeleton khi tải; toast tự ẩn; optimistic update khi đặt phòng. |

## 2. Màu sắc (token)

Không hard-code mã màu trong component – chỉ dùng tên token.

| Token | Hex | Dùng cho |
|---|---|---|
| `primary` | `#2F5BEA` | Nút chính, slot **đang chọn**, link, focus ring |
| `primary-strong` | `#1E40AF` | Hover/active của nút chính, chữ trên nền `primary-soft` |
| `primary-soft` | `#E8EEFF` | Nền chip được chọn, bong bóng chat của người dùng |
| `accent` | `#F59E0B` | Điểm nhấn trạng thái "hiện tại" (vạch giờ hiện tại, badge "Mới") – dùng tiết kiệm |
| `background` | `#F4F6FB` | Nền ứng dụng |
| `surface` | `#FFFFFF` | Thẻ, input, sheet, modal |
| `surface-glass` | `#FFFFFF` @ 80% + blur 16px | Bottom tab bar, thanh hành động dính đáy, header chat |
| `border` | `#E3E7EF` | Viền thẻ, đường kẻ lịch |
| `text` | `#111827` | Tiêu đề, nội dung |
| `text-muted` | `#4B5563` | Mô tả, nhãn phụ |
| `text-subtle` | `#6B7280` | Placeholder, chú thích (đạt tương phản ≥ 4.5:1 trên trắng) |
| `slot-booked` | `#E5E7EB` | Nền slot **đã đặt** (xám, theo kế hoạch) |
| `success` / `success-soft` | `#16A34A` / `#DCFCE7` | Slot trống (chấm xanh), toast thành công |
| `danger` / `danger-soft` | `#DC2626` / `#FEE2E2` | Lỗi, trùng giờ, nút huỷ |
| `warning-soft` | `#FEF3C7` | Cảnh báo gần đầy sức chứa |

**Quy tắc 60-30-10:** 60% `background`/`surface`, 30% chữ + `border`, 10% `primary`/`accent`. Mỗi màn hình **chỉ một nút `primary` đặc**.

## 3. Typography scale

| Token | Mobile | Desktop (≥1024px) | Weight | Dùng cho |
|---|---|---|---|---|
| `display` | 28/36 | 40/48 | 700 | Tiêu đề trang chủ |
| `h1` | 24/32 | 32/40 | 700 | Tiêu đề màn hình |
| `h2` | 20/28 | 24/32 | 600 | Tiêu đề section, tên phòng trong sheet |
| `h3` | 18/26 | 18/26 | 600 | Tên phòng trên thẻ |
| `body` | 16/24 | 16/24 | 400 | Nội dung, input (≥16px để iOS không tự zoom) |
| `label` | 14/20 | 14/20 | 500 | Nhãn form, chip, nút |
| `caption` | 12/16 | 12/16 | 500 | Chỉ cho meta phụ (giờ trên lịch, badge) |

Dùng `clamp()` cho `display`/`h1` để co giãn mượt giữa các breakpoint.

## 4. Spacing, bo góc, đổ bóng

- **Spacing bội số 8** (cho phép 4 cho chi tiết nhỏ): `4 · 8 · 12 · 16 · 24 · 32 · 48`.
- Lề màn hình: 16px mobile, 24px tablet, 40px desktop; `max-width` nội dung 1200px.
- Khoảng cách giữa thẻ trong lưới: 16px mobile, 24px desktop.
- **Bo góc:** thẻ/sheet `16px`, input/nút `12px`, slot `8px`, chip/avatar `9999px`.
- **Đổ bóng:** `shadow-card` = `0 1px 2px rgb(17 24 39 / 0.06), 0 4px 12px rgb(17 24 39 / 0.04)`; `shadow-float` (sheet, toast, FAB) = `0 8px 24px rgb(17 24 39 / 0.12)`.

## 5. Mobile-first rules

1. **Touch target ≥ 44×44px** (nút chính 48px cao). Slot lịch cao 56px trên mobile.
2. **Thumb zone:** hành động chính (Đặt phòng, Gửi tin nhắn) luôn ở **đáy màn hình** – thanh hành động dính đáy hoặc bottom sheet. Không đặt hành động thường xuyên ở góc trên.
3. **Một cột** trên < 768px. Không có bảng cuộn ngang trừ dải chọn ngày.
4. **Font body ≥ 16px**, tiêu đề ≥ 24px.
5. **Less is more:** thẻ phòng chỉ hiện tên, sức chứa, tối đa 3 tiện ích, tình trạng trống hôm nay. Chi tiết khác để ở màn hình lịch.
6. **Điều hướng:** bottom tab bar 3 mục (Phòng · Lịch · Trợ lý AI) trên mobile; stack navigation (nút ← quay lại) cho màn hình con.
7. **Hiệu năng:** skeleton thay spinner khi tải danh sách/lịch; không dùng ảnh nặng (icon SVG).

## 6. Responsive rules

| Breakpoint | Bố cục |
|---|---|
| `< 768px` (mobile) | 1 cột; bottom tab bar; form đặt là **bottom sheet**; chat là **tab toàn màn hình**; lịch hiển thị **1 phòng × 14 khung giờ** dạng danh sách dọc. |
| `768–1023px` (tablet) | Lưới thẻ 2 cột; top bar thay bottom bar; form là bottom sheet rộng tối đa 560px. |
| `≥ 1024px` (desktop) | Lưới thẻ 3 cột; top nav ngang; lịch dạng **lưới phòng × giờ** (cột = phòng, hàng = giờ); form là **modal** giữa màn hình; chat là **panel bên phải 400px** mở/đóng được. |

- Dùng `%`/`fr`/`minmax()` thay vì width cố định.
- Flexbox cho nội dung 1 chiều (hàng chip, header), Grid cho lưới thẻ và lịch.
- **Tương tác linh hoạt:** desktop có hover (tooltip tên người đặt trên slot đã đặt); mobile thay bằng **tap** mở sheet chi tiết.

## 7. States (trạng thái thành phần)

### Nút
| State | Primary | Secondary (viền) | Danger |
|---|---|---|---|
| default | nền `primary`, chữ trắng | viền `border`, chữ `text` | chữ `danger`, viền `danger` |
| hover | `primary-strong` | nền `background` | nền `danger-soft` |
| active (nhấn) | scale 0.98 | scale 0.98 | scale 0.98 |
| focus | ring 3px `primary` @ 40% offset 2px | như trái | ring `danger` |
| loading | spinner 16px + chữ "Đang đặt…", khoá click | – | spinner |
| disabled | nền `slot-booked`, chữ `text-subtle`, kèm lý do (tooltip/caption) | – | – |

### Input
`empty` (placeholder `text-subtle`) · `filled` · `focus` (viền `primary` 2px) · `valid` (icon ✓ `success`) · `invalid` (viền `danger` + câu lỗi tiếng Việt bên dưới, `aria-invalid`) · `disabled` · `read-only` (nền `background`, icon 🔒). Mọi input có `<label>` hiển thị.

### Slot lịch (không chỉ phân biệt bằng màu)
| State | Hình thức | Chữ / icon |
|---|---|---|
| Trống | nền `surface`, viền `border`, chấm `success` | "Trống" |
| Đã đặt | nền `slot-booked`, chữ `text-muted` | icon khoá + "Đã đặt · Tên" |
| Của tôi | nền `primary-soft`, viền trái 3px `primary` | icon người + "Của bạn" |
| Đang chọn | nền `primary`, chữ trắng | icon ✓ + giờ |
| Đã qua | nền `background`, sọc chéo mờ | "Đã qua", không bấm được |
| Hover (desktop) | viền `primary` | – |

### Loading / phản hồi
- **Skeleton** cho danh sách phòng và lịch (khối xám nhạt nhấp nháy 1.2s).
- **Dots animation** (3 chấm) cho chatbot đang trả lời.
- **Toast** góc dưới (mobile, trên tab bar) / góc trên phải (desktop), tự ẩn 4s, có nút ✕; màu theo loại: thành công / lỗi / thông tin.
- **Empty state:** icon + 1 câu giải thích + 1 hành động ("Chưa có lượt đặt nào hôm nay – Đặt phòng ngay").
- **Error state:** câu dễ hiểu + nút "Thử lại". Không hiện mã lỗi kỹ thuật.

## 8. Micro-interactions & motion

| Tương tác | Hiệu ứng | Thời lượng / easing |
|---|---|---|
| Nhấn nút | scale 0.98 + đổi màu | 150ms ease-out |
| Chọn slot | nền chuyển sang `primary` + icon ✓ hiện (scale 0.8→1) | 200ms ease-out |
| Mở bottom sheet / modal | trượt lên + fade nền mờ | 250ms ease-out; đóng 200ms ease-in |
| Toast | trượt vào + fade | 250ms vào, 200ms ra |
| Đặt thành công | **optimistic update**: slot đổi sang "Của bạn" ngay, nếu API lỗi thì hoàn lại + toast lỗi | – |
| Trùng giờ (409) | slot rung nhẹ (shake 2 lần) + viền `danger` | 300ms |
| Tin nhắn chat mới | fade + trượt lên 8px | 200ms |
| Ô lọc/tìm phòng | **debounce 300ms** | – |

- Không hiệu ứng nào > 300ms (trừ skeleton lặp).
- Tôn trọng `prefers-reduced-motion`: tắt trượt/rung, chỉ giữ đổi màu.

## 9. Ngôn ngữ & giọng văn

- Toàn bộ UI tiếng Việt có dấu, ngắn, chủ động: "Đặt phòng", "Huỷ lượt đặt", "Chọn giờ khác".
- Giờ hiển thị dạng `14:00–16:00`, ngày dạng `Thứ Sáu, 11/12`.
- Tiện ích hiển thị có icon + nhãn: `projector` → Máy chiếu, `whiteboard` → Bảng trắng, `tv` → TV, `computers` → Máy tính.

## 10. Truy cập (a11y)

- Tương phản chữ ≥ 4.5:1; focus ring luôn thấy được; thao tác được hoàn toàn bằng bàn phím (Tab, Enter, Esc đóng sheet/modal, phím mũi tên di chuyển giữa các slot).
- Slot dùng `<button>` với `aria-label` đầy đủ: "A101, 14:00 đến 15:00, trống".
- Toast dùng `role="status"`; lỗi form dùng `role="alert"`.
