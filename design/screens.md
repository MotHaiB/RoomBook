# RoomBook – Screens

Mỗi màn hình mô tả bố cục **mobile (375px)** trước, sau đó thay đổi ở **desktop (≥1024px)**. Token xem `design/guideline.md`, luồng xem `design/flows.md`. `data-testid` gợi ý để viết Playwright.

## Khung chung (App shell)

- **Mobile:** header 56px (logo chữ "RoomBook" + chip ngày hiện tại); **bottom tab bar** 64px kiểu `surface-glass` với 3 tab icon + nhãn: `Phòng` · `Lịch` · `Trợ lý AI`. Tab đang chọn: icon + chữ `primary`, chấm nhỏ trên icon.
- **Desktop:** top nav 64px: logo trái, 2 link giữa (`Phòng`, `Lịch`), nút "Trợ lý AI" bên phải mở **panel chat 400px** (S7) bên phải, đẩy nội dung sang trái.
- Toast container: mobile ở trên tab bar; desktop góc trên phải.

---

## S1 – Danh sách phòng (`/`)

**Mục tiêu:** thấy ngay 5 phòng, phòng nào còn trống hôm nay, đi tới lịch trong 1 chạm.

**Mobile (từ trên xuống):**
1. `h1` "Đặt phòng học" + caption "Thứ Năm, 10/12 · 07:00–21:00".
2. **Dải chip lọc** (cuộn ngang, có thể bỏ nếu thiếu giờ): `Tất cả` · `≤ 8 người` · `Có máy chiếu` · `Phòng Lab`.
3. **Thẻ "Gợi ý nhanh"** (bento rộng, nền `primary-soft`): "Cần phòng gấp? Hỏi Trợ lý AI" + chip "Chiều nay còn phòng nào?" → mở S7 với câu hỏi điền sẵn.
4. **Danh sách thẻ phòng** (1 cột, gap 16). Mỗi `RoomCard` (`data-testid="room-card-A101"`):
   - Hàng 1: tên `h3` "Phòng học A101" · badge mã `A101`.
   - Hàng 2: icon người + "40 người" · icon tiện ích + nhãn (tối đa 3: Máy chiếu, Bảng trắng).
   - Hàng 3: **thanh khả dụng hôm nay** – 14 ô nhỏ liền nhau (xanh = trống, xám = đã đặt) + chữ "Còn 11/14 khung trống".
   - Nút secondary full-width "Xem lịch" (48px).
   - Cả thẻ bấm được; hover desktop: nâng nhẹ `shadow-float`.

**Desktop:** lưới 3 cột (bento: thẻ "Gợi ý nhanh" chiếm 1 ô, 5 thẻ phòng điền phần còn lại); chip lọc nằm cùng hàng với tiêu đề.

**States:** loading = 5 thẻ skeleton · error = "Không tải được danh sách phòng" + "Thử lại" · empty (lọc không ra) = "Không có phòng phù hợp" + "Xoá bộ lọc".

---

## S2 – Lịch theo ngày (`/calendar?date=2026-12-11&room=A101`)

**Mục tiêu:** chọn khung giờ trống và đặt trong vùng ngón cái.

**Mobile:**
1. Header stack: nút ← · tiêu đề "Lịch đặt phòng".
2. **Dải chọn ngày** (cuộn ngang, 7 ngày tới, `data-testid="date-strip"`): mỗi ô 56×64 gồm thứ viết tắt + số ngày; ngày chọn nền `primary` chữ trắng; hôm nay có chấm `accent`; Chủ nhật disabled (đóng cửa).
3. **Chọn phòng:** dải chip phòng (`A101` · `A102` · `B201` · `B202` · `LAB1`), chip chọn nền `primary-soft`; dưới chip là dòng tóm tắt "Phòng học A101 · 40 người · Máy chiếu, Bảng trắng".
4. **Chú thích trạng thái** 1 hàng: ● Trống · 🔒 Đã đặt · 👤 Của bạn · ✓ Đang chọn.
5. **Danh sách 14 slot** 07:00 → 20:00 (`data-testid="slot-A101-14"`), mỗi hàng 56px: cột giờ `caption` tabular bên trái, khối slot bên phải theo state (xem guideline §7). Lượt đặt nhiều tiếng hiển thị thành **một khối liền** cao n×56px với "Đã đặt · Nguyễn Văn A · 3 người".
   - Vạch ngang `accent` đánh dấu giờ hiện tại (chỉ hôm nay).
6. **Thanh hành động dính đáy** (`surface-glass`, chỉ hiện khi đã chọn slot, trượt lên 250ms): trái "A101 · 14:00–16:00" + caption "2 tiếng"; phải nút primary **"Đặt phòng"** (`data-testid="open-booking-form"`).

**Desktop:** dải ngày + chú thích ở trên; bên dưới là **lưới phòng × giờ** – cột đầu là giờ, 5 cột phòng (header cột: mã + sức chứa). Chọn slot trong cột nào thì thanh hành động hiện ở đáy khung lịch. Hover slot đã đặt → tooltip người đặt + số người.

**States:** loading = lưới skeleton · ngày không còn slot = empty "A101 đã kín lịch ngày 11/12" + nút "Xem phòng khác" · ngày đã qua = toàn bộ slot "Đã qua".

---

## S3 – Form đặt phòng (bottom sheet mobile / modal desktop)

**Mục tiêu:** xác nhận và nhập 2 thông tin còn thiếu; không bắt nhập lại những gì đã chọn.

Cấu trúc (`data-testid="booking-form"`):
1. Tay nắm kéo + tiêu đề `h2` "Đặt phòng" + nút ✕ (Esc đóng).
2. **Thẻ tóm tắt** nền `background`: "Phòng học A101 · Thứ Sáu, 11/12 · 14:00–16:00 (2 tiếng)" + link "Đổi".
3. Các ô (mỗi ô có `<label>` ở trên):
   - **Phòng** – select, điền sẵn.
   - **Ngày** – date input, điền sẵn.
   - **Bắt đầu** / **Kết thúc** – 2 select cạnh nhau (07:00…20:00 / 08:00…21:00); đổi giờ bắt đầu thì danh sách giờ kết thúc chỉ còn tối đa +4 tiếng.
   - **Số người** – stepper − [ 6 ] + với caption "Tối đa 40 người"; invalid khi vượt.
   - **Tên người đặt** – text, placeholder "VD: Nguyễn Văn A", bắt buộc, 2–50 ký tự.
4. Vùng banner lỗi (ẩn mặc định, `role="alert"`): dùng cho 409/500, kèm gợi ý phòng khác (xem F2).
5. Nút primary full-width **"Xác nhận đặt phòng"** (`data-testid="submit-booking"`) ở đáy sheet; loading "Đang đặt…"; disabled khi form chưa hợp lệ.

**Desktop:** modal 520px giữa màn hình, nền mờ phía sau; Bắt đầu/Kết thúc/Số người nằm trên cùng 1 hàng.

**Lỗi tiếng Việt mẫu:**
- "Vui lòng nhập tên người đặt."
- "Giờ kết thúc phải sau giờ bắt đầu."
- "Mỗi lượt đặt tối đa 4 tiếng."
- "B201 chỉ chứa tối đa 8 người."
- "Khung 14:00–16:00 ở A101 vừa có người đặt." (409)

---

## S4 – Đặt phòng thành công

- Sheet/modal chuyển nội dung (không mở màn hình mới): icon ✓ trong vòng tròn `success-soft` (scale-in 200ms), `h2` "Đặt phòng thành công!", tóm tắt lượt đặt, caption nhắc nội quy ngắn "Nhớ tắt đèn và máy chiếu khi rời phòng".
- 1 nút primary "Xong" (đóng, quay về S2 – slot đã là "Của bạn"), 1 link "Đặt thêm phòng khác".
- Đồng thời toast thành công `data-testid="toast-success"`: "Đã đặt A101 · 14:00–16:00".

---

## S5 – Chi tiết lượt đặt (bottom sheet / popover desktop)

- `h2` tên phòng + badge "Của bạn" (nếu có).
- Danh sách thông tin dạng icon + chữ: ngày · giờ · người đặt · số người.
- Nút danger viền **"Huỷ lượt đặt"** (`data-testid="cancel-booking"`); nếu < 30 phút trước giờ bắt đầu → disabled + caption lý do.
- Desktop: popover neo vào slot, đóng khi click ra ngoài.

## S6 – Dialog xác nhận huỷ

- Modal nhỏ (mobile vẫn là dialog giữa màn hình vì là hành động phá huỷ): "Huỷ lượt đặt A101, 14:00–16:00?" + "Phòng sẽ trở lại trạng thái trống cho người khác."
- 2 nút: secondary "Giữ lại" (focus mặc định) · danger đặc "Huỷ lượt đặt".

---

## S7 – Trợ lý AI (tab toàn màn hình mobile / panel phải desktop)

**Mục tiêu:** hỏi bằng câu nói tự nhiên, nhận câu trả lời có thể bấm được.

1. **Header** `surface-glass`: avatar trợ lý (icon tia sáng trong vòng `primary-soft`) + "Trợ lý RoomBook" + caption "Tìm phòng, đặt phòng, hỏi nội quy"; desktop có nút ✕ đóng panel.
2. **Màn hình chào** (khi chưa có tin nhắn): `h2` "Mình giúp gì cho bạn?" + 3 chip gợi ý (bấm là gửi luôn):
   - "Chiều mai còn phòng nào cho 6 người?"
   - "Đặt A101 từ 14h–16h mai"
   - "Nội quy phòng lab là gì?"
3. **Danh sách tin nhắn** (`data-testid="chat-messages"`):
   - Người dùng: bong bóng phải, nền `primary`, chữ trắng, bo 16 (góc dưới phải 4).
   - Trợ lý: bong bóng trái, nền `surface`, viền `border`.
   - **Thẻ phòng trống** (rich message): mỗi phòng 1 hàng – tên, sức chứa, "Trống 13:00–17:00", 2 nút nhỏ "Xem lịch" · "Đặt".
   - **Thẻ xác nhận đặt**: viền `primary`, tóm tắt phòng/ngày/giờ/số người/tên; 2 nút "Sửa" (secondary) · "Xác nhận đặt" (primary). Sau khi xác nhận, thẻ khoá lại và đổi thành trạng thái ✓ "Đã đặt".
   - **Đang trả lời:** bong bóng trợ lý với 3 chấm nhảy.
   - **Lỗi:** bong bóng `danger-soft` "Trợ lý đang bận, bạn thử lại nhé" + nút "Gửi lại".
4. **Ô nhập dính đáy** (thumb zone, `data-testid="chat-input"`): textarea tự giãn tối đa 4 dòng, placeholder "Hỏi về phòng trống, đặt phòng…"; nút gửi tròn 48px icon ➤ (disabled khi rỗng hoặc đang chờ); Enter gửi, Shift+Enter xuống dòng.
5. Tự cuộn xuống tin mới; nếu người dùng đang cuộn lên đọc thì hiện nút "↓ Tin mới".

**Desktop:** panel 400px cao toàn màn hình dưới top nav, nền `surface`, `shadow-float` bên trái; nội dung chính vẫn dùng được song song (đặt qua chat thì lịch bên trái tự cập nhật).

---

## Component dùng lại

`AppShell` · `BottomTabBar` · `TopNav` · `RoomCard` · `AvailabilityBar` · `DateStrip` · `RoomChips` · `SlotList` (mobile) · `CalendarGrid` (desktop) · `SlotCell` · `StickyActionBar` · `Sheet` (bottom sheet ↔ modal theo breakpoint) · `BookingForm` · `Stepper` · `Field` (label + input + lỗi) · `Button` (primary/secondary/danger/ghost) · `Toast` · `Skeleton` · `EmptyState` · `ErrorState` · `ChatPanel` · `ChatBubble` · `ChatRoomResults` · `ChatConfirmCard` · `TypingDots`.

## Thứ tự làm (khớp timeline 0:15–1:30)

1. Token + `Button`, `Field`, `Sheet`, `Toast`, `Skeleton` (nền móng).
2. S1 với mock data → S2 (mobile `SlotList` trước, `CalendarGrid` desktop sau).
3. S3 + S4, nối API thật; F2/F3 xử lý lỗi.
4. S7 khung chat (UI) – nối `/api/chat` khi người B xong.
5. S5/S6 huỷ đặt nếu còn thời gian.
