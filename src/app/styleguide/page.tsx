import type { Metadata } from "next";

export const metadata: Metadata = { title: "Design tokens – RoomBook" };

const colors = [
  ["primary", "bg-primary", "Nút chính, slot đang chọn"],
  ["primary-strong", "bg-primary-strong", "Hover nút chính"],
  ["primary-soft", "bg-primary-soft", "Chip được chọn, slot của bạn"],
  ["accent", "bg-accent", "Giờ hiện tại, hôm nay"],
  ["background", "bg-background", "Nền ứng dụng"],
  ["surface", "bg-surface", "Thẻ, input, sheet"],
  ["border", "bg-border", "Viền"],
  ["text", "bg-text", "Chữ chính"],
  ["text-muted", "bg-text-muted", "Chữ phụ"],
  ["text-subtle", "bg-text-subtle", "Placeholder"],
  ["slot-booked", "bg-slot-booked", "Slot đã đặt"],
  ["success", "bg-success", "Trống, thành công"],
  ["success-soft", "bg-success-soft", "Nền thành công"],
  ["danger", "bg-danger", "Lỗi, huỷ"],
  ["danger-soft", "bg-danger-soft", "Nền lỗi"],
  ["warning-soft", "bg-warning-soft", "Cảnh báo"],
] as const;

const type = [
  ["text-display", "Đặt phòng học"],
  ["text-h1", "Lịch đặt phòng"],
  ["text-h2", "Phòng học A101"],
  ["text-h3", "Phòng họp nhóm B201"],
  ["text-body", "Nội dung văn bản dễ đọc trên điện thoại (16px)."],
  ["text-label", "Nhãn form · Chip · Nút"],
  ["text-caption", "07:00 · Chú thích phụ"],
] as const;

export default function StyleguidePage() {
  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-8 px-4 py-8 md:px-6 lg:px-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">Design tokens</h1>
        <p className="text-text-muted">
          RoomBook – Calm Campus. Nguồn: <code>design/guideline.md</code>, token trong{" "}
          <code>src/app/globals.css</code>.
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-h2">Màu</h2>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {colors.map(([name, bg, use]) => (
            <li key={name} className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
              <div className={`h-16 ${bg}`} />
              <div className="flex flex-col gap-1 p-3">
                <span className="text-label">{name}</span>
                <span className="text-caption text-text-subtle">{use}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h2">Typography – Be Vietnam Pro</h2>
        <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card">
          {type.map(([cls, sample]) => (
            <div key={cls} className="flex flex-col gap-1 md:flex-row md:items-baseline md:gap-6">
              <code className="w-32 shrink-0 text-caption text-text-subtle">{cls}</code>
              <span className={cls}>{sample}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h2">Nút</h2>
        <div className="flex flex-wrap gap-3">
          <button className="h-12 rounded-control bg-primary px-6 text-label text-white transition-colors duration-150 ease-out-soft hover:bg-primary-strong active:scale-[0.98]">
            Đặt phòng
          </button>
          <button className="h-12 rounded-control border border-border bg-surface px-6 text-label text-text transition-colors duration-150 hover:bg-background active:scale-[0.98]">
            Xem lịch
          </button>
          <button className="h-12 rounded-control border border-danger bg-surface px-6 text-label text-danger transition-colors duration-150 hover:bg-danger-soft active:scale-[0.98]">
            Huỷ lượt đặt
          </button>
          <button disabled className="h-12 cursor-not-allowed rounded-control bg-slot-booked px-6 text-label text-text-subtle">
            Đặt phòng
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h2">Slot lịch</h2>
        <div className="flex max-w-md flex-col gap-2">
          <div className="flex h-14 items-center gap-2 rounded-slot border border-border bg-surface px-4">
            <span className="size-2 rounded-full bg-success" aria-hidden /> Trống
          </div>
          <div className="flex h-14 items-center gap-2 rounded-slot bg-slot-booked px-4 text-text-muted">
            🔒 Đã đặt · Nguyễn Văn A
          </div>
          <div className="flex h-14 items-center gap-2 rounded-slot border-l-[3px] border-primary bg-primary-soft px-4 text-primary-strong">
            👤 Của bạn
          </div>
          <div className="flex h-14 animate-scale-in items-center gap-2 rounded-slot bg-primary px-4 text-white">
            ✓ 14:00–16:00
          </div>
          <div className="stripes flex h-14 items-center rounded-slot px-4 text-text-subtle">Đã qua</div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h2">Trạng thái phản hồi</h2>
        <div className="flex max-w-md flex-col gap-3">
          <div role="status" className="rounded-control bg-success-soft px-4 py-3 text-label text-success">
            Đã đặt A101 · 14:00–16:00
          </div>
          <div role="alert" className="rounded-control bg-danger-soft px-4 py-3 text-label text-danger">
            Khung 14:00–16:00 ở A101 vừa có người đặt.
          </div>
          <div className="flex w-fit gap-1 rounded-card border border-border bg-surface px-4 py-3" aria-label="Đang trả lời">
            {[0, 150, 300].map((d) => (
              <span key={d} className="size-2 animate-typing rounded-full bg-text-subtle" style={{ animationDelay: `${d}ms` }} />
            ))}
          </div>
          <div className="h-16 animate-pulse rounded-card bg-slot-booked" aria-hidden />
        </div>
      </section>
    </main>
  );
}
