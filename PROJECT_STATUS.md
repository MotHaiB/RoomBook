# Trạng thái dự án RoomBook

_Cập nhật: 2026-12-10 16:20 · Đã xong S1, S2, S3, S4, S7 (bản text) + E2E. Còn lại: tạo PR → (nếu còn giờ) thẻ rich message trong chat (cần B), S5/S6 huỷ đặt → lọc tiện ích → deploy._

## Người A – Frontend & Design (`feature/booking-ui`)

**Đã xong**
- `f2a8d59` Thiết kế: `design/guideline.md`, `design/flows.md`, `design/screens.md`; Stitch project **RoomBook** + design system "Calm Campus".
- `f2a8d59` Token Tailwind v4 trong `@theme` (`src/app/globals.css`), khoá bảng màu mặc định; font Be Vietnam Pro; trang `/styleguide`.
- `6110b31` Khung app (top nav, bottom tab bar), `Button`, `Chip`, `Icon`, `Skeleton`, `StateMessage`; **S1 Danh sách phòng**.
- `6ed4953` **Merge `origin/main` (PR #1 của B)**: giữ token Calm Campus; `ChatWidget` đã đổi sang token mới + icon SVG; trên mobile nút chat nằm trên bottom tab bar; `api.ts` **mặc định gọi API thật** (mock chỉ bật khi `NEXT_PUBLIC_USE_MOCK=true`); S1 tính "hôm nay" bằng `vietnamNow`.
- `152594e` **S2 Lịch theo ngày** (`/calendar?date=&room=`): dải 7 ngày (CN khoá), chip phòng, chú thích, 14 slot (mobile/tablet) hoặc lưới phòng × giờ (≥1024px), khối liền cho lượt nhiều tiếng, "Của bạn", vạch giờ hiện tại, chọn 1–4 tiếng liền kề, thanh hành động dính đáy; skeleton / lỗi + Thử lại / CN đóng cửa / phòng kín lịch / ngày đã qua; tự tải lại khi chatbot đặt phòng. Logic thuần `nextDays`, `toggleSlot`, `getSlotBlocks` trong `src/lib/schedule.ts` + 14 unit test.
- Đã chạy thử trên Chromium với API thật ở 375 / 768 / 1280px: S1 tải đúng, khung chat không đè tab bar, S2 hiển thị và chọn slot đúng, giới hạn 4 tiếng báo lỗi đúng, POST trùng giờ trả 409.
- `bc7607e` **S3 Form đặt phòng + S4 thành công**: `BookingSheet` (bottom sheet mobile / modal 520px desktop) điền sẵn phòng/ngày/giờ từ S2; stepper Số người; tên người đặt nhớ lần trước (`roombook:last-name`); S4 đổi nội dung trong cùng sheet + toast `toast-success`; lưu id vào "Của bạn". **F2** 409 → banner + gợi ý phòng trống + "Chọn giờ khác", lịch tải lại và rung khung trùng. **F3** vượt sức chứa → lỗi + chip phòng đủ chỗ. Component nền mới: `Sheet`, `Field`, `Stepper`, `Toast`. Logic thuần `src/lib/bookingForm.ts` + 21 unit test.
- `bc7607e` **E2E Playwright** (`playwright.config.ts`, desktop 1280 + Pixel 7): đặt thành công, vượt sức chứa, trùng giờ. Chạy trên `next build && next start -p 3100` (không đụng `next dev`); global-setup sao lưu + làm rỗng `data/bookings.json`, teardown khôi phục. Máy mới cần `npx playwright install chromium`.
- `950bf07` **S7 Trợ lý AI** (`/assistant`): khung chat chiếm trọn màn giữa top nav và tab bar (desktop: cột 720px); màn chào + 3 chip gợi ý (bấm là gửi), bong bóng, 3 chấm đang trả lời, lỗi "Trợ lý đang bận…" + **Gửi lại**, ô nhập tự giãn tối đa 4 dòng (Enter gửi, Shift+Enter xuống dòng), nút "↓ Tin mới", nút "Cuộc trò chuyện mới". **Hội thoại dùng chung** giữa tab và nút chat nổi (`src/lib/chatStore.ts` + `components/chat/useChat.ts`, lưu `sessionStorage` key `roombook:chat`); nút nổi ẩn trên `/assistant`. `BOOKINGS_CHANGED_EVENT` giờ định nghĩa ở `components/chat/useChat.ts` (`ChatWidget` vẫn re-export). 10 unit test store + 4 E2E (giả lập `/api/chat`).
- Nhánh đã push lên `origin/feature/booking-ui` (chưa tạo PR).

**Đang làm**
- Không có việc dở. Đã mở **PR #2** `feature/booking-ui` → `main` (https://github.com/MotHaiB/RoomBook/pull/2), chờ B review; còn thiếu ảnh chụp trong mô tả PR.

**Tiếp theo**
1. B review + merge PR #2; A bổ sung ảnh chụp vào mô tả PR.
2. Thẻ rich message trong chat (thẻ phòng trống "Xem lịch"/"Đặt", thẻ xác nhận đặt) – **chờ B** trả dữ liệu có cấu trúc.
3. Nếu còn giờ: S5/S6 huỷ đặt, lọc tiện ích, deploy Vercel.

**Vướng mắc / cần người B**
- `ChatWidget.tsx` đã được A sửa class/vị trí (commit `6ed4953`) – B **pull nhánh này trước khi sửa widget** để tránh xung đột.
- **S7 thẻ rich message cần B:** `/api/chat` hiện chỉ trả text. Đề xuất thêm field tuỳ chọn `cards` vào response, ví dụ `{ type: "rooms", date, start, end, rooms: Room[] }` (từ kết quả `findAvailableRooms`) và `{ type: "confirm", booking: NewBooking }` (khi chatbot hỏi xác nhận trước `createBooking`); và `bookingCreated` trả `Booking` thay vì `true` để A lưu id "Của bạn". A sẽ vẽ thẻ khi có field này.
- Chưa thử chatbot thật vì máy A chưa có `GEMINI_API_KEY` trong `.env`.

## Người B – Logic & AI (`feature/booking-api`, `feature/chatbot`)

_Mục này do A ghi lại từ lịch sử `origin/main` – B vui lòng cập nhật lại._

**Đã xong (đã merge vào `main` qua PR #1)**
- Store đọc/ghi `data/*.json` (`src/lib/store.ts`), `validateTimeRange`, chặn đặt Chủ nhật, giờ đã qua, huỷ trong vòng 30 phút.
- API: `GET /api/rooms`, `GET /api/bookings?date=`, `POST /api/bookings`, `DELETE /api/bookings/[id]` + unit test.
- Chatbot chuyển sang **Gemini** (`@google/genai`), `POST /api/chat` với function calling + `ChatWidget` nổi góc dưới phải.

## Kiểm tra gần nhất (nhánh `feature/booking-ui`, commit `950bf07`)

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | ✅ không lỗi |
| `npm test` | ✅ 136/136 (7 file) |
| `npm run build` | ✅ (chạy trong `test:e2e`) |
| `npm run test:e2e` | ✅ 14/14 (7 test × desktop + mobile) |

## Thoả thuận giữa hai người

- **API (đã khớp):** `GET /api/rooms` → `Room[]`; `GET /api/bookings?date=YYYY-MM-DD` → `Booking[]` (400 nếu sai định dạng); `POST /api/bookings` → 201 `Booking` / 409 trùng giờ / 400 dữ liệu sai, body lỗi `{ error }`; `DELETE /api/bookings/:id` → 204 / 404 / 409.
- **Chat:** `POST /api/chat` body `{ messages: [{ role, content }] }` → `{ reply, bookingCreated }`. Khi `bookingCreated` có giá trị, `ChatWidget` phát sự kiện `roombook:bookings-changed` (`BOOKINGS_CHANGED_EVENT`); S2 nghe sự kiện này để tải lại lịch.
- **Giao diện chat (đã chốt): giữ cả hai** – nút chat nổi trên mọi trang **và** tab "Trợ lý AI" (S7 toàn màn hình). Trang có thanh dính đáy đặt biến CSS `--chat-lift` trên `<html>` để nâng nút chat.
- **Biến môi trường:** `NEXT_PUBLIC_USE_MOCK` (A, **mặc định `false`** = API thật; `true` = mock), `GEMINI_API_KEY`, `GEMINI_MODEL` (B). `ANTHROPIC_API_KEY` không còn dùng.
- **Design token:** chỉ dùng token trong `src/app/globals.css` (bảng màu mặc định Tailwind đã bị xoá). Danh sách token: xem `/styleguide` hoặc skill `design-system`.
- **"Của bạn":** chưa có đăng nhập → id lượt đặt của người dùng lưu trong `localStorage` key `roombook:my-bookings` (`src/lib/myBookings.ts`). Chatbot đặt phòng hiện **chưa** được đánh dấu "Của bạn" vì `/api/chat` chưa trả id – nếu B trả `bookingCreated` là `Booking` thì A sẽ lưu id.
