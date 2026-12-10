import { countFree, type SlotState } from "@/lib/schedule";

const SEGMENT: Record<SlotState, string> = {
  free: "bg-success",
  booked: "bg-text-subtle/60",
  past: "bg-border",
};

/** Thanh 14 ô: tình trạng các khung giờ trong ngày. Có chữ đi kèm, không chỉ dựa vào màu. */
export function AvailabilityBar({ states }: { states: SlotState[] }) {
  const free = countFree(states);
  const total = states.length;
  const summary =
    free === 0 ? "Đã kín lịch hôm nay" : `Còn ${free}/${total} khung trống`;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-2 gap-0.5" role="img" aria-label={`${summary} (xanh: trống, xám đậm: đã đặt, xám nhạt: đã qua)`}>
        {states.map((s, i) => (
          <span key={i} className={`flex-1 rounded-full ${SEGMENT[s]}`} />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-caption ${free === 0 ? "text-danger" : "text-text-muted"}`}>{summary}</span>
        {free > 0 && free <= 3 && (
          <span className="rounded-full bg-warning-soft px-2 py-0.5 text-caption text-text">Sắp kín</span>
        )}
      </div>
    </div>
  );
}
