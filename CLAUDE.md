# RoomBook – CLAUDE.md

Ứng dụng đặt phòng học/phòng lab có chatbot AI hỗ trợ người dùng. Bài tập cuối kỳ, nhóm 2 người.

## Stack
- Next.js (App Router) + TypeScript + Tailwind CSS
- Dữ liệu: file JSON trong `data/` (đọc/ghi qua `src/lib/store.ts`). Không dùng DB ngoài.
- Chatbot: Google Gemini (`@google/genai`), model flash có gói miễn phí (mặc định `gemini-3.8-flash`, đổi bằng `GEMINI_MODEL`), route `POST /api/chat`, dùng function calling
- Test: Vitest (unit, `tests/unit/`) + Playwright (E2E, `tests/e2e/`)
- Deploy: Vercel

## Cấu trúc thư mục
```
src/app/            # trang + API routes (app/api/...)
src/components/     # component UI, chỉ dùng token design system
src/lib/types.ts    # kiểu dữ liệu dùng chung – KHÔNG đổi khi chưa báo cả nhóm
src/lib/booking.ts  # logic nghiệp vụ thuần (không I/O): isOverlapping, validateBooking
src/lib/store.ts    # đọc/ghi data/*.json
src/lib/chat.ts     # chatbot: system prompt, khai báo tool, vòng lặp function calling (Gemini truyền vào để test giả lập)
src/components/ChatWidget.tsx # khung chat nổi góc dưới phải, gắn trong layout
data/rooms.json     # seed 5 phòng
data/rules.md       # nội quy phòng – tool getRoomRules đọc file này
tests/unit/         # Vitest
tests/e2e/          # Playwright
```

## Kiểu dữ liệu (nguồn chuẩn: `src/lib/types.ts`)
- `Room { id, name, capacity, amenities[] }`
- `Booking { id, roomId, bookedBy, start, end, attendees }` – `start`/`end` là chuỗi ISO giờ địa phương, ví dụ `2026-12-11T14:00`

## API
| Method | Route | Mô tả |
|---|---|---|
| GET | `/api/rooms` | Danh sách phòng |
| GET | `/api/bookings?date=YYYY-MM-DD` | Lượt đặt trong ngày |
| POST | `/api/bookings` | Tạo lượt đặt. Trả 409 nếu trùng giờ, 400 nếu dữ liệu sai |
| DELETE | `/api/bookings/:id` | Huỷ lượt đặt. 204 khi thành công, 404 nếu không tồn tại, 409 nếu còn dưới 30 phút trước giờ bắt đầu |
| POST | `/api/chat` | Chatbot (Gemini). Body `{ messages: [{ role: "user"\|"assistant", content }] }` → `{ reply, bookingCreated }`. Tools: `findAvailableRooms`, `createBooking`, `getRoomRules` |

## Quy tắc nghiệp vụ
- Giờ mở cửa 07:00–21:00, thứ Hai đến thứ Bảy (không nhận đặt Chủ nhật), đặt theo bội số 1 tiếng, tối đa 4 tiếng/lượt.
- Không đặt khung giờ đã qua. Chỉ huỷ được khi còn ít nhất 30 phút trước giờ bắt đầu.
- "Bây giờ" luôn tính theo giờ Việt Nam (`vietnamNow`), không theo múi giờ của server. Hàm nào phụ thuộc thời gian thì nhận tham số `now` để test cố định được.
- Hai lượt đặt cùng phòng **trùng** khi `a.start < b.end && b.start < a.end` (chạm biên không tính là trùng).
- `attendees` không được vượt `capacity`.
- Chatbot **phải gọi tool** để kiểm tra phòng trống trước khi trả lời; không tự bịa lịch. Trước khi `createBooking`, chatbot nhắc lại phòng + giờ và chờ người dùng xác nhận.

## Quy trình Git
- Không commit thẳng lên `main`. Mỗi tính năng một nhánh `feature/<ten>` (một worktree trong Orca).
- Commit theo Conventional Commits: `feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`.
- Trước khi tạo PR: `npm run lint && npm test` phải xanh. Dùng skill `pre-pr-review`.
- PR nhỏ, mô tả rõ làm gì và cách test.
- Cuối mỗi phiên / trước khi bàn giao: dùng skill `wrap-up` (kiểm tra, dọn, commit, cập nhật `PROJECT_STATUS.md`, soạn tin nhắn bàn giao).

## Quy tắc code
- Logic nghiệp vụ để trong `src/lib/` dưới dạng hàm thuần, có unit test (skill `write-tests`).
- UI chỉ dùng token của design system (skill `design-system`). Tailwind v4 nên token nằm trong `@theme` của `src/app/globals.css` (không có `tailwind.config`); bảng màu mặc định đã bị xoá nên chỉ dùng `bg-primary`, `text-text-muted`… Không hard-code mã màu. Quy tắc đầy đủ: `design/guideline.md`, luồng: `design/flows.md`, màn hình: `design/screens.md`, xem token tại `/styleguide`.
- Không đưa API key vào code. Đọc từ biến môi trường (`GEMINI_API_KEY`, lấy ở Google AI Studio); `.env` đã nằm trong `.gitignore`.
- Test chatbot không gọi Gemini thật: truyền client giả vào `runChat` (xem `tests/unit/chat.test.ts`).
- Giao diện và câu trả lời của chatbot bằng tiếng Việt.

## Lệnh
- `npm run dev` – chạy dev (mỗi worktree một port: `npm run dev -- -p 3001`)
- `npm test` – Vitest
- `npm run test:e2e` – Playwright
- `npm run lint`

## Phân công
- Người A – `feature/booking-ui`: design system từ Stitch, trang phòng, lịch, form đặt/huỷ, khung chat, test E2E.
- Người B – `feature/booking-api`, `feature/chatbot`: types, store, logic trùng giờ, API, chatbot, unit test.
