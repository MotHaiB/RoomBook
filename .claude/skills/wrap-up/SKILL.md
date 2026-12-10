---
name: wrap-up
description: Tổng kết và bàn giao cuối một phiên làm việc. Kiểm tra lint/test/build, dọn file rác, commit phần còn dở, cập nhật PROJECT_STATUS.md và soạn tin nhắn bàn giao cho người còn lại. Dùng khi người dùng nói "wrap up", "tổng kết", "kết thúc phiên", "bàn giao", "lưu tiến độ", "hết giờ", hoặc trước khi đổi worktree/nghỉ.
---

# Wrap-up phiên làm việc RoomBook

Mục tiêu: khi rời máy, nhánh luôn ở trạng thái **sạch – xanh – có ghi chú**, để người kia (hoặc agent phiên sau) đọc `PROJECT_STATUS.md` là làm tiếp được ngay.

Skill này **không** push và **không** tạo PR. Khi một tính năng đã xong hẳn, gợi ý dùng skill `pre-pr-review`.

## 1. Thu thập trạng thái (chỉ đọc)

```bash
git branch --show-current
git status --short
git log --oneline main..HEAD
git diff --stat main...HEAD
```

Ghi lại: nhánh hiện tại, các commit của phiên, file chưa commit, file lạ chưa track.

## 2. Kiểm tra chất lượng

Chạy lần lượt và **ghi lại kết quả thật** (số test qua/lỗi, lỗi lint, build có lỗi không):

```bash
npm run lint
npm test
npm run build      # bỏ qua nếu phiên chỉ sửa tài liệu
```

- Lỗi nhỏ do chính phiên này gây ra (lint, import thừa…) → sửa luôn rồi chạy lại.
- Lỗi lớn hoặc không rõ nguyên nhân → **không cố sửa vội**; ghi vào mục "Vướng mắc" ở bước 5.
- `npm run test:e2e` chỉ chạy nếu phiên có đụng tới `tests/e2e/` hoặc luồng đặt phòng.

## 3. Dọn dẹp

Không đưa vào commit:
- File rác do công cụ sinh ra: ảnh chụp màn hình ở gốc repo (`*.png` của Maestro/Playwright), `test-results/`, file tạm. **Xoá nếu chính phiên này tạo ra**, còn không rõ nguồn gốc thì hỏi người dùng.
- `.env`, khoá API, token, file > 5MB (PDF bài giảng, `.docx` kế hoạch).
- `next-env.d.ts`, `package-lock.json` nếu chỉ thay đổi do `next dev` / `npm install` mà phiên không chủ ý thêm package.

Rà nhanh diff còn lại: `console.log` thừa, code chết, mã màu hard-code (UI chỉ dùng token trong `src/app/globals.css`).

## 4. Commit phần còn dở

- Chỉ `git add` **từng đường dẫn cụ thể**, không dùng `git add -A` / `git add .`.
- Conventional Commits, mô tả tiếng Việt: `feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`.
- Việc làm dở nhưng code vẫn build được → commit với tiền tố `wip:` trong tiêu đề phụ hoặc ghi rõ trong thân commit.
- Code đang hỏng (build đỏ) → **không commit**, hỏi người dùng muốn `git stash` hay commit kèm ghi chú.
- Không bao giờ commit thẳng lên `main`.

## 5. Cập nhật `PROJECT_STATUS.md` (gốc repo)

Tạo file nếu chưa có. Mỗi người một mục; **chỉ sửa mục của người đang làm** (A – Frontend & Design hoặc B – Logic & AI, xem `CLAUDE.md`), giữ nguyên mục của người kia.

```markdown
# Trạng thái dự án RoomBook

_Cập nhật: <YYYY-MM-DD HH:mm> · Mốc timeline: <ví dụ 1:00–1:30 Form đặt phòng>_

## Người A – Frontend & Design (`feature/booking-ui`)
**Đã xong**
- …(kèm hash commit ngắn)
**Đang làm**
- …(file nào, làm tới đâu)
**Tiếp theo**
1. …
**Vướng mắc / cần người B**
- …

## Người B – Logic & AI (`feature/booking-api`, `feature/chatbot`)
…

## Kiểm tra gần nhất
| Lệnh | Kết quả |
|---|---|
| `npm run lint` | ✅ / ❌ … |
| `npm test` | ✅ 20/20 … |
| `npm run build` | ✅ / ❌ / bỏ qua |

## Thoả thuận giữa hai người
- Hợp đồng API, thay đổi `src/lib/types.ts`, biến môi trường mới (ví dụ `NEXT_PUBLIC_USE_MOCK`)…
```

Quy tắc khi viết:
- Viết sự thật đã kiểm chứng ở bước 2, không viết "chắc là chạy".
- So tiến độ với timeline trong `RoomBook_Ke_hoach.docx` (mục 5); nếu chậm thì ghi rõ và đề xuất việc cắt theo mục 10 (bỏ huỷ đặt → lọc tiện ích → deploy).
- Mục "Thoả thuận" là nơi duy nhất ghi thay đổi ảnh hưởng tới người kia: route API, kiểu trả về, `types.ts`, biến môi trường.

Commit file này riêng: `docs: cập nhật PROJECT_STATUS`.

## 6. Báo cáo cho người dùng

Trả lời ngắn, tiếng Việt, theo đúng thứ tự:
1. **Nhánh & commit** của phiên (hash + tiêu đề).
2. **Kết quả kiểm tra** (lint / test / build), nêu thẳng nếu có lỗi.
3. **Còn lại chưa commit** và lý do (nếu có).
4. **Bước tiếp theo** – 1 việc cụ thể nhất.
5. **Tin nhắn bàn giao** cho người kia, trong khối code để copy dán vào chat nhóm, tối đa 5 dòng:

```text
[RoomBook · A → B] <ngày giờ>
Xong: …
Cần B: …
Lưu ý: …
Chi tiết: PROJECT_STATUS.md trên nhánh feature/booking-ui
```

Nếu phiên đã hoàn thành trọn một tính năng: hỏi người dùng có muốn chạy `pre-pr-review` để tạo PR không.
