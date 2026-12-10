---
name: write-tests
description: Viết unit test Vitest cho logic trong src/lib hoặc test E2E Playwright cho luồng người dùng. Dùng khi thêm/sửa logic nghiệp vụ hoặc khi được yêu cầu viết test.
---

# Viết test cho RoomBook

## Unit test (Vitest) – `tests/unit/*.test.ts`
1. Chỉ test hàm thuần trong `src/lib/` (không gọi mạng, không đọc file thật).
2. Mỗi hàm có ít nhất: 1 case hợp lệ, 1 case lỗi, các case biên.
3. Case biên bắt buộc cho logic đặt phòng:
   - Hai lượt chạm biên (10:00–11:00 và 11:00–12:00) → KHÔNG trùng
   - Lượt nằm gọn trong lượt khác → trùng
   - Khác phòng cùng giờ → không trùng
   - Ngoài giờ 07:00–21:00, quá 4 tiếng, `end <= start`, vượt sức chứa → lỗi
4. Tên test bằng tiếng Việt, mô tả hành vi: `it("chặn đặt trùng giờ cùng phòng", ...)`.

## E2E (Playwright) – `tests/e2e/*.spec.ts`
1. Luồng chính: mở trang → chọn phòng → đặt → thấy slot chuyển màu xám.
2. Luồng lỗi: đặt trùng → thấy thông báo lỗi.
3. Dùng `getByRole` / `getByLabel`, tránh selector CSS.
4. Reset `data/bookings.json` trước mỗi test.

## Sau khi viết
Chạy `npm test` (và `npm run test:e2e` nếu có E2E). Chỉ báo xong khi tất cả xanh.
