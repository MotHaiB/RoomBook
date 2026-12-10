---
name: pre-pr-review
description: Tự review code trước khi tạo Pull Request lên main. Dùng khi người dùng nói "tạo PR", "xong rồi", "review giúp" hoặc trước khi merge.
---

# Checklist trước khi tạo PR

1. `git diff main...HEAD` – đọc toàn bộ thay đổi.
2. Kiểm tra:
   - [ ] Không có API key, token, `.env` trong diff
   - [ ] Không sửa `src/lib/types.ts` mà không ghi rõ trong mô tả PR
   - [ ] Logic mới trong `src/lib/` có unit test
   - [ ] UI không hard-code màu, chỉ dùng token design system
   - [ ] Không còn `console.log` thừa, code chết, TODO bỏ quên
3. Chạy `npm run lint && npm test`. Sửa đến khi xanh.
4. Commit theo Conventional Commits.
5. Tạo PR (dùng GitHub MCP hoặc `gh pr create`) với mô tả:
   - **Làm gì**: 1–3 gạch đầu dòng
   - **Cách test**: lệnh hoặc các bước bấm
   - **Ảnh chụp** nếu có thay đổi UI
6. Báo lại link PR cho người dùng.
