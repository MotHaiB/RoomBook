---
name: design-system
description: Áp dụng design system lấy từ Google Stitch khi làm hoặc sửa giao diện. Dùng cho mọi việc liên quan UI, component, màu sắc, layout.
---

# Design system RoomBook

## Lấy design từ Stitch
1. Dùng Stitch MCP đọc project thiết kế (màn hình, component, màu, font).
2. Ghi token vào `@theme` trong `src/app/globals.css` (Tailwind v4, không có `tailwind.config`). Đã có: màu `primary`, `primary-strong`, `primary-soft`, `accent`, `background`, `surface`, `border`, `text`, `text-muted`, `text-subtle`, `slot-booked`, `success(-soft)`, `danger(-soft)`, `warning-soft`; cỡ chữ `text-display/h1/h2/h3/body/label/caption`; bo góc `rounded-card/control/slot`; `shadow-card/float`; animation `animate-fade-up/sheet-up/scale-in/shake/typing`; utility `glass`, `stripes`. Bảng màu mặc định bị xoá nên class như `bg-blue-500` không hoạt động.
   Stitch project: `projects/4874811476554057757`, design system `assets/1880026762386015607`. Quy tắc chi tiết: `design/guideline.md`.
3. Nếu chưa kết nối được Stitch, dùng tạm: primary `#2563EB`, surface `#F8FAFC`, danger `#DC2626`, success `#16A34A`, font Inter, bo góc `0.75rem`.

## Tiêu chí khi làm UI
- **Nhất quán**: chỉ dùng token, không hard-code màu; spacing theo thang 4/8/12/16/24.
- **Phân cấp rõ**: mỗi màn hình một hành động chính (nút primary duy nhất).
- **Trạng thái**: slot trống / đã đặt / đang chọn phải khác nhau rõ, không chỉ bằng màu (thêm chữ hoặc icon).
- **Phản hồi**: có loading, thông báo thành công, thông báo lỗi dễ hiểu bằng tiếng Việt.
- **Truy cập**: tương phản đủ, input có `<label>`, dùng được bằng bàn phím.
- **Responsive**: hiển thị tốt từ 375px (điện thoại) đến desktop.
