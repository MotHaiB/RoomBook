# Trạng thái dự án RoomBook

_Cập nhật: 2026-12-10 15:21 · Mốc timeline: 0:15–1:00 (UI danh sách phòng + lịch với mock data) – **hơi chậm**: S1 xong, S2 Lịch chưa bắt đầu vì đã dành thời gian cho thiết kế (guideline, flows, screens, Stitch)._

## Người A – Frontend & Design (`feature/booking-ui`)

**Đã xong**
- `f2a8d59` Thiết kế: `design/guideline.md` (nguyên tắc Vibe Design bài 8), `design/flows.md` (7 luồng), `design/screens.md` (7 màn hình). Stitch project **RoomBook** + design system "Calm Campus"; đã sinh S2, S3, S7 (S1 bị timeout, chưa xác nhận có trên Stitch).
- `f2a8d59` Token Tailwind v4 trong `@theme` (`src/app/globals.css`), **khoá bảng màu mặc định**; font Be Vietnam Pro; trang `/styleguide`.
- `6110b31` Khung app (top nav ≥768px, bottom tab bar mobile), component `Button`, `Chip`, `Icon`, `Skeleton`, `StateMessage`; **S1 Danh sách phòng** (thẻ phòng, thanh 14 khung, lọc, skeleton/empty/error); `src/lib/schedule.ts` + `format.ts` có unit test; `src/lib/api.ts` dùng mock.
- `e0ecaef` Skill `wrap-up`.
- Đã chạy thử S1 trên Chromium (desktop): hiển thị đúng, lọc "≤ 8 người" chạy đúng. **Chưa kiểm tra khổ mobile 375px.**

**Đang làm**
- Không có việc dở.

**Tiếp theo**
1. Merge `origin/main` (PR #1 của B) vào `feature/booking-ui` và xử lý xung đột (xem Vướng mắc).
2. Tắt mock (`NEXT_PUBLIC_USE_MOCK=false`) – API thật đã có, shape khớp với `src/lib/api.ts`.
3. S2 Lịch theo ngày → S3 Form đặt phòng (Field, Sheet, Toast) → E2E Playwright (đặt thành công, đặt trùng).

**Vướng mắc / cần người B**
- Merge sẽ xung đột ở `src/app/globals.css`, `src/app/layout.tsx`, `CLAUDE.md`, `.env.example`.
- `ChatWidget.tsx` của B dùng token `bg-card`, `text-ink`, `text-muted`, `text-on-primary`, `hover:bg-primary-hover` + class mặc định `text-sm`, `shadow-xl`. Token của A đã đổi tên và xoá bảng màu mặc định → sau khi merge widget sẽ mất màu. A sẽ đổi class trong widget sang token mới (hoặc thêm alias) – **B đừng sửa widget song song để tránh xung đột**.
- Khung chat nổi `fixed bottom-4 right-4` của B **đè lên bottom tab bar** của A trên mobile, và trùng vai trò với tab "Trợ lý AI" trong thiết kế (S7). Cần chốt: (a) giữ widget nổi, bỏ tab Trợ lý AI và nâng widget lên trên tab bar; hoặc (b) mobile dùng tab S7, desktop dùng panel bên phải. A đề xuất (b) theo `design/screens.md`.

## Người B – Logic & AI (`feature/booking-api`, `feature/chatbot`)

_Mục này do A ghi lại từ lịch sử `origin/main` – B vui lòng cập nhật lại._

**Đã xong (đã merge vào `main` qua PR #1)**
- Store đọc/ghi `data/*.json` (`src/lib/store.ts`), `validateTimeRange`, chặn đặt Chủ nhật, giờ đã qua, huỷ trong vòng 30 phút.
- API: `GET /api/rooms`, `GET /api/bookings?date=`, `POST /api/bookings`, `DELETE /api/bookings/[id]` + unit test.
- Chatbot chuyển sang **Gemini** (`@google/genai`), `POST /api/chat` với function calling + `ChatWidget` nổi góc dưới phải.

## Kiểm tra gần nhất (nhánh `feature/booking-ui`, chưa merge `main`)

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | ✅ không lỗi |
| `npm test` | ✅ 20/20 (2 file) |
| `npm run build` | ✅ 5 route tĩnh: `/`, `/calendar`, `/assistant`, `/styleguide`, `/_not-found` |
| `npm run test:e2e` | chưa có test E2E |

## Thoả thuận giữa hai người

- **API (đã khớp):** `GET /api/rooms` → `Room[]`; `GET /api/bookings?date=YYYY-MM-DD` → `Booking[]` (400 nếu sai định dạng); `POST /api/bookings` → 201 `Booking` / 409 trùng giờ / 400 dữ liệu sai, body lỗi `{ error }`; `DELETE /api/bookings/:id` → 204 / 404 / 409.
- **Chat:** `POST /api/chat` body `{ messages: [{ role, content }] }` → `{ reply, bookingCreated }`. UI cần làm mới lịch khi `bookingCreated` có giá trị.
- **Biến môi trường:** `NEXT_PUBLIC_USE_MOCK` (A, mặc định `true`), `GEMINI_API_KEY`, `GEMINI_MODEL` (B). `ANTHROPIC_API_KEY` không còn dùng.
- **Design token:** chỉ dùng token trong `src/app/globals.css` (bảng màu mặc định Tailwind đã bị xoá). Danh sách token: xem `/styleguide` hoặc skill `design-system`.
- **"Của bạn":** chưa có đăng nhập → lượt đặt của người dùng hiện tại nhận diện bằng id lưu trong `localStorage` (phía UI).
