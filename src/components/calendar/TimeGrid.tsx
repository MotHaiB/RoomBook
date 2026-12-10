import { OPEN_HOUR } from "@/lib/booking";
import { formatHour } from "@/lib/format";
import { SLOT_HOURS, type SlotBlock, type Selection } from "@/lib/schedule";
import type { Room } from "@/lib/types";
import { Icon } from "../ui/Icon";
import { Skeleton } from "../ui/Skeleton";
import { SlotCell } from "./SlotCell";

export type RoomSelection = Selection & { roomId: string };

type Props = {
  /** 1 phòng = danh sách dọc (mobile); nhiều phòng = lưới phòng × giờ (desktop). */
  columns: Array<{ room: Room; blocks: SlotBlock[] }>;
  selection: RoomSelection | null;
  onToggle: (roomId: string, hour: number) => void;
  /** Giờ hiện tại (số thập phân, vd. 15.5) nếu đang xem hôm nay – vẽ vạch `accent`. */
  nowHour: number | null;
  shakeHour?: { roomId: string; hour: number } | null;
};

const isSelected = (sel: RoomSelection | null, roomId: string, hour: number) =>
  !!sel && sel.roomId === roomId && hour >= sel.start && hour < sel.end;

/** Lưới giờ dùng chung cho SlotList (mobile, hàng 56px) và CalendarGrid (desktop, hàng 48px). */
export function TimeGrid({ columns, selection, onToggle, nowHour, shakeHour }: Props) {
  const multi = columns.length > 1;
  const rowH = multi ? 48 : 56;
  const template = `3.5rem repeat(${columns.length}, minmax(0, 1fr))`;

  return (
    <div className={multi ? "rounded-card border border-border bg-surface p-3 shadow-card" : ""}>
      {multi && (
        <div className="grid gap-x-2 border-b border-border pb-2" style={{ gridTemplateColumns: template }}>
          <span />
          {columns.map(({ room }) => (
            <div key={room.id} className="flex flex-col px-1">
              <span className="text-label font-semibold">{room.id}</span>
              <span className="flex items-center gap-1 text-caption text-text-muted">
                <Icon name="users" size={14} />
                {room.capacity} người
              </span>
            </div>
          ))}
        </div>
      )}

      <div
        role="group"
        aria-label="Khung giờ"
        className="relative grid gap-x-2 pt-2"
        style={{ gridTemplateColumns: template, gridTemplateRows: `repeat(${SLOT_HOURS.length}, ${rowH}px)` }}
      >
        {SLOT_HOURS.map((h, i) => (
          <span
            key={h}
            className="pt-1 text-caption text-text-subtle tabular-nums"
            style={{ gridColumn: 1, gridRow: i + 1 }}
          >
            {formatHour(h)}
          </span>
        ))}

        {columns.map(({ room, blocks }, c) =>
          blocks.map((b) => (
            <SlotCell
              key={`${room.id}-${b.start}`}
              block={b}
              roomId={room.id}
              compact={multi}
              selected={isSelected(selection, room.id, b.start)}
              shake={shakeHour?.roomId === room.id && shakeHour.hour === b.start}
              onToggle={(hour) => onToggle(room.id, hour)}
              style={{
                gridColumn: c + 2,
                gridRow: `${b.start - OPEN_HOUR + 1} / span ${b.end - b.start}`,
                margin: "2px 0",
              }}
            />
          )),
        )}

        {nowHour !== null && nowHour >= OPEN_HOUR && nowHour <= OPEN_HOUR + SLOT_HOURS.length && (
          <div
            aria-hidden
            data-testid="now-line"
            className="pointer-events-none absolute right-0 left-12 flex items-center"
            style={{ top: `calc(0.5rem + ${(nowHour - OPEN_HOUR) * rowH}px - 1px)` }}
          >
            <span className="size-2 -translate-x-1 rounded-full bg-accent" />
            <span className="h-0.5 flex-1 bg-accent" />
          </div>
        )}
      </div>
    </div>
  );
}

export function TimeGridSkeleton({ columns }: { columns: number }) {
  const multi = columns > 1;
  return (
    <div
      aria-hidden
      className={`grid gap-x-2 gap-y-1 ${multi ? "rounded-card border border-border bg-surface p-3" : ""}`}
      style={{ gridTemplateColumns: `3.5rem repeat(${columns}, minmax(0, 1fr))` }}
    >
      {SLOT_HOURS.map((h) => (
        <div key={h} className="contents">
          <Skeleton className="mt-1 h-4 w-10" />
          {Array.from({ length: columns }, (_, c) => (
            <Skeleton key={c} className={multi ? "h-11" : "h-[52px]"} />
          ))}
        </div>
      ))}
    </div>
  );
}
