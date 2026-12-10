import { formatLongDate } from "@/lib/format";
import type { DayOption } from "@/lib/schedule";

const SHORT_WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

type Props = { days: DayOption[]; selected: string; todayKey: string; onSelect: (dateKey: string) => void };

/** Dải chọn ngày cuộn ngang (7 ngày tới). Chủ nhật đóng cửa → disabled. */
export function DateStrip({ days, selected, todayKey, onSelect }: Props) {
  return (
    <div
      role="group"
      aria-label="Chọn ngày"
      data-testid="date-strip"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0"
    >
      {days.map((d) => {
        const active = d.dateKey === selected;
        const today = d.dateKey === todayKey;
        return (
          <button
            key={d.dateKey}
            type="button"
            disabled={d.closed}
            aria-pressed={active}
            aria-label={`${formatLongDate(d.date)}${today ? " (hôm nay)" : ""}${d.closed ? " – đóng cửa" : ""}`}
            data-testid={`date-${d.dateKey}`}
            onClick={() => onSelect(d.dateKey)}
            className={[
              "relative flex h-16 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-control border",
              "transition-[background-color,border-color,color,transform] duration-150 ease-out-soft",
              active
                ? "border-primary bg-primary text-white"
                : "border-border bg-surface text-text hover:border-primary active:scale-[0.98]",
              d.closed ? "cursor-not-allowed border-border bg-background text-text-subtle hover:border-border" : "",
            ].join(" ")}
          >
            <span className={`text-caption ${active ? "text-white" : "text-text-muted"}`}>
              {SHORT_WEEKDAYS[d.date.getDay()]}
            </span>
            <span className="text-h3 tabular-nums">{d.date.getDate()}</span>
            {today && <span aria-hidden className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent" />}
          </button>
        );
      })}
    </div>
  );
}
