# RoomBook – User Flows

Bám theo `CLAUDE.md` (quy tắc nghiệp vụ, API) và `design/guideline.md`. Mã màn hình (S1, S2…) xem trong `design/screens.md`.

**Quy tắc nghiệp vụ ảnh hưởng UI:** mở cửa 07:00–21:00 · đặt theo khung tròn giờ, 1–4 tiếng/lượt · chạm biên không tính trùng · `attendees ≤ capacity` · huỷ trước giờ bắt đầu ≥ 30 phút · chatbot phải xác nhận trước khi đặt.

## Sơ đồ điều hướng

```mermaid
flowchart LR
  Tab1[S1 Danh sách phòng] -->|Xem lịch| S2[S2 Lịch theo ngày]
  Tab2[Tab Lịch] --> S2
  S2 -->|Chọn slot → Đặt phòng| S3[S3 Form đặt phòng]
  S3 -->|Thành công| S4[S4 Đặt thành công]
  S4 -->|Xem trên lịch| S2
  S2 -->|Chạm slot 'Của bạn'| S5[S5 Chi tiết lượt đặt]
  S5 -->|Huỷ lượt đặt| S6[S6 Xác nhận huỷ]
  Tab3[S7 Trợ lý AI] -->|Thẻ phòng → Xem lịch| S2
```

## F1 – Đặt phòng từ giao diện (luồng chính, có E2E test)

```mermaid
flowchart TD
  A[S1: Xem danh sách phòng] --> B[Bấm 'Xem lịch' trên thẻ A101]
  B --> C[S2: Lịch hôm nay của A101]
  C --> D{Đổi ngày?}
  D -->|Có| E[Chọn ngày trên dải ngày] --> C
  D -->|Không| F[Chạm slot trống 14:00]
  F --> G[Chạm slot 15:00 → chọn 14:00–16:00]
  G --> H[Thanh dính đáy: 'A101 · 14:00–16:00 · 2 tiếng' + nút Đặt phòng]
  H --> I[S3: Form đã điền sẵn phòng/ngày/giờ]
  I --> J[Nhập tên + số người]
  J --> K{Hợp lệ ở client?}
  K -->|Không| L[Báo lỗi inline từng ô] --> J
  K -->|Có| M[POST /api/bookings · nút loading]
  M -->|201| N[S4: Toast + sheet 'Đặt phòng thành công' · slot đổi sang 'Của bạn']
  M -->|409| F2[[F2 Trùng giờ]]
  M -->|400/500| O[Banner lỗi trong form + 'Thử lại'] --> J
```

**Cách chọn khoảng giờ:** chạm slot thứ nhất = giờ bắt đầu (1 tiếng); chạm slot liền kề tiếp theo = kéo dài khoảng (tối đa 4). Chạm slot không liền kề = bắt đầu lại. Chạm lại slot đang chọn = bỏ chọn. Slot đã đặt/đã qua không bấm được. Nếu kéo vượt 4 tiếng → caption "Tối đa 4 tiếng mỗi lượt".

## F2 – Trùng giờ (có E2E test)

```mermaid
flowchart TD
  A[POST /api/bookings trả 409] --> B[Hoàn lại optimistic update]
  B --> C[Banner đỏ trong form: 'Khung 14:00–16:00 ở A101 vừa có người đặt.']
  C --> D[Tải lại lịch ngày đó · slot bị trùng rung nhẹ + chuyển 'Đã đặt']
  D --> E[Gợi ý: 'Phòng khác còn trống giờ này: A102, B201' · nút 'Chọn giờ khác']
  E -->|Chọn phòng gợi ý| F[Form cập nhật phòng mới] --> G[Gửi lại]
  E -->|Chọn giờ khác| H[Đóng form, quay lại S2]
```

Gợi ý phòng lấy từ dữ liệu lịch đã tải (`findAvailableRooms` logic); nếu không có phòng nào → chỉ hiện "Chọn giờ khác".

## F3 – Vượt sức chứa

```mermaid
flowchart TD
  A[S3: nhập Số người = 12 cho B201 sức chứa 8] --> B[Ô Số người chuyển invalid ngay khi blur]
  B --> C["Lỗi: 'B201 chỉ chứa tối đa 8 người.'"]
  C --> D[Gợi ý chip: 'Phòng đủ chỗ: A101 (40), A102 (30)']
  D --> E[Nút Đặt phòng disabled cho đến khi hợp lệ]
```

Stepper Số người có `max = capacity`; vẫn cho gõ tay nhưng chặn bằng validate.

## F4 – Huỷ lượt đặt (làm sau cùng, có thể bỏ)

```mermaid
flowchart TD
  A[S2: chạm slot 'Của bạn' hoặc 'Đã đặt'] --> B[S5: sheet chi tiết: phòng, giờ, người đặt, số người]
  B --> C{Còn ≥ 30 phút trước giờ bắt đầu?}
  C -->|Không| D[Nút 'Huỷ lượt đặt' disabled + caption 'Chỉ huỷ được trước giờ bắt đầu 30 phút']
  C -->|Có| E[Bấm 'Huỷ lượt đặt'] --> F[S6: dialog xác nhận]
  F -->|Giữ lại| B
  F -->|Huỷ lượt đặt| G[DELETE /api/bookings/:id]
  G -->|OK| H[Đóng sheet · slot về 'Trống' · toast 'Đã huỷ lượt đặt']
  G -->|Lỗi| I[Toast lỗi · giữ nguyên slot]
```

> MVP chưa có đăng nhập nên mọi lượt đặt đều huỷ được; "Của bạn" = các lượt đặt tạo từ trình duyệt này (lưu id trong `localStorage`).

## F5 – Chatbot tìm phòng trống

```mermaid
flowchart TD
  A[S7: màn hình chào + 3 chip gợi ý] --> B[Người dùng: 'Chiều mai còn phòng nào cho 6 người?']
  B --> C[Bong bóng người dùng hiện ngay · bot hiện 3 chấm]
  C --> D[POST /api/chat → tool findAvailableRooms]
  D --> E[Bot trả lời + danh sách thẻ phòng thu gọn: tên, sức chứa, khung trống]
  E --> F{Người dùng chọn?}
  F -->|Bấm 'Đặt' trên thẻ| G[[F6]]
  F -->|Bấm 'Xem lịch'| H[S2 của phòng đó, ngày đó]
```

## F6 – Chatbot đặt phòng bằng câu nói

```mermaid
flowchart TD
  A[Người dùng: 'Đặt A101 từ 14h–16h mai'] --> B[Bot gọi tool kiểm tra phòng trống]
  B -->|Trống| C[Thẻ xác nhận: A101 · Thứ Sáu 11/12 · 14:00–16:00 · hỏi tên + số người nếu thiếu]
  B -->|Trùng| D[Bot báo trùng + gợi ý giờ/phòng khác dạng chip]
  C --> E{Người dùng}
  E -->|Bấm 'Xác nhận đặt' hoặc gõ 'ok'| F[Bot gọi createBooking]
  E -->|Bấm 'Sửa'| G[Bot hỏi lại thông tin cần sửa]
  F -->|Thành công| H[Thẻ thành công ✓ + link 'Xem trên lịch' · lịch S2 cập nhật]
  F -->|409| D
```

Bot **không bao giờ** tự đặt khi chưa có xác nhận; thẻ xác nhận là bắt buộc.

## F7 – Hỏi nội quy

Người dùng hỏi "Nội quy phòng lab là gì?" → bot gọi `getRoomRules` → trả lời dạng danh sách gạch đầu dòng ngắn, kèm chip "Tìm phòng lab trống hôm nay".

## Trạng thái hệ thống áp dụng cho mọi flow

| Tình huống | UI |
|---|---|
| Đang tải danh sách/lịch | Skeleton (S1, S2) |
| Mất mạng / API 500 | Error state + "Thử lại" |
| Không có phòng trống ngày đó | Empty state + "Xem ngày mai" |
| Bot lỗi / hết thời gian | Bong bóng lỗi "Trợ lý đang bận, bạn thử lại nhé" + nút "Gửi lại" |
