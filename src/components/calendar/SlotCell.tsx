import type { CSSProperties } from "react";
import { formatHour } from "@/lib/format";
import type { SlotBlock } from "@/lib/schedule";
import { Icon } from "../ui/Icon";

type Props = {
  block: SlotBlock;
  roomId: string;
  selected: boolean;
  onToggle: (hour: number) => void;
  /** Bản desktop gọn hơn: không hiện chữ "Trống" ở mỗi ô. */
  compact?: boolean;
  shake?: boolean;
  style?: CSSProperties;
};

const range = (b: SlotBlock) => `${formatHour(b.start)}–${formatHour(b.end)}`;

/** Một khối trên lịch theo guideline §7 – mỗi trạng thái có chữ/icon riêng, không chỉ dựa vào màu. */
export function SlotCell({ block, roomId, selected, onToggle, compact = false, shake = false, style }: Props) {
  const base = "flex min-w-0 items-center gap-2 rounded-slot px-3 text-label";
  const spoken = `${roomId}, ${formatHour(block.start)} đến ${formatHour(block.end)}`;

  if (block.kind === "free") {
    return (
      <button
        type="button"
        style={style}
        data-testid={`slot-${roomId}-${block.start}`}
        aria-pressed={selected}
        aria-label={`${spoken}, ${selected ? "đang chọn" : "trống"}`}
        onClick={() => onToggle(block.start)}
        className={[
          base,
          "transition-[background-color,border-color,color,transform] duration-200 ease-out-soft active:scale-[0.98]",
          selected
            ? "border border-primary bg-primary text-white"
            : "border border-border bg-surface text-text-muted hover:border-primary hover:text-text",
          shake ? "animate-shake border-danger" : "",
        ].join(" ")}
      >
        {selected ? (
          <>
            <Icon name="check" size={16} className="shrink-0 animate-scale-in" />
            <span className="tabular-nums">{formatHour(block.start)}</span>
          </>
        ) : (
          <>
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-success" />
            {!compact && <span>Trống</span>}
          </>
        )}
      </button>
    );
  }

  if (block.kind === "past") {
    return (
      <div
        style={style}
        data-testid={`slot-${roomId}-${block.start}`}
        aria-label={`${spoken}, đã qua`}
        className={`${base} stripes text-text-subtle`}
      >
        {!compact && "Đã qua"}
      </div>
    );
  }

  const { booking } = block;
  const mine = block.kind === "mine";
  const detail = `${booking.bookedBy} · ${booking.attendees} người`;
  return (
    <div
      style={style}
      data-testid={`slot-${roomId}-${block.start}`}
      title={`${mine ? "Của bạn" : "Đã đặt"} · ${range(block)} · ${detail}`}
      aria-label={`${spoken}, ${mine ? "của bạn" : `đã đặt bởi ${booking.bookedBy}, ${booking.attendees} người`}`}
      className={[
        base,
        "items-start py-2",
        mine ? "border-l-[3px] border-primary bg-primary-soft text-primary-strong" : "bg-slot-booked text-text-muted",
      ].join(" ")}
    >
      <Icon name={mine ? "user" : "lock"} size={16} className="mt-0.5 shrink-0" />
      <span className="min-w-0">
        <span className="block truncate">{mine ? "Của bạn" : `Đã đặt · ${booking.bookedBy}`}</span>
        {block.end - block.start > 1 || !compact ? (
          <span className="block truncate text-caption">
            {mine ? detail : `${booking.attendees} người`} · <span className="tabular-nums">{range(block)}</span>
          </span>
        ) : null}
      </span>
    </div>
  );
}
