---
name: design-system
description: Áp dụng design system lấy từ Google Stitch khi làm hoặc sửa giao diện. Dùng cho mọi việc liên quan UI, component, màu sắc, layout.
---

# Design system RoomBook

## Lấy design từ Stitch
1. Dùng Stitch MCP đọc project thiết kế (màn hình, component, màu, font).
2. Ghi token vào `tailwind.config.ts` dưới `theme.extend`: `colors.primary/secondary/surface/danger/success`, `fontFamily`, `borderRadius`.
3. Nếu chưa kết nối được Stitch, dùng tạm: primary `#2563EB`, surface `#F8FAFC`, danger `#DC2626`, success `#16A34A`, font Inter, bo góc `0.75rem`.

## Tiêu chí khi làm UI
- **Nhất quán**: chỉ dùng token, không hard-code màu; spacing theo thang 4/8/12/16/24.
- **Phân cấp rõ**: mỗi màn hình một hành động chính (nút primary duy nhất).
- **Trạng thái**: slot trống / đã đặt / đang chọn phải khác nhau rõ, không chỉ bằng màu (thêm chữ hoặc icon).
- **Phản hồi**: có loading, thông báo thành công, thông báo lỗi dễ hiểu bằng tiếng Việt.
- **Truy cập**: tương phản đủ, input có `<label>`, dùng được bằng bàn phím.
- **Responsive**: hiển thị tốt từ 375px (điện thoại) đến desktop.
