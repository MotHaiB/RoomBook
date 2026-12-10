"use client";

import { useEffect } from "react";
import { formatHour } from "@/lib/format";
import { Button } from "../ui/Button";
import type { RoomSelection } from "./TimeGrid";

type Props = { selection: RoomSelection; hint?: string; onBook: () => void };

/** Khoảng trống cần chừa cho thanh này (nút chat nổi và cuối danh sách slot). */
const BAR_SPACE = "5.5rem";

/**
 * Thanh hành động dính đáy (thumb zone): mobile nằm ngay trên bottom tab bar, tablet/desktop ở đáy màn hình.
 * Khi hiện, nâng nút chat nổi lên qua biến --chat-lift để không che nút "Đặt phòng".
 */
export function StickyActionBar({ selection, hint, onBook }: Props) {
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--chat-lift", BAR_SPACE);
    return () => {
      root.style.removeProperty("--chat-lift");
    };
  }, []);

  const hours = selection.end - selection.start;

  return (
    <div
      data-testid="sticky-action-bar"
      className="glass fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 animate-sheet-up border-t border-border shadow-float md:bottom-0 md:pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex w-full max-w-content items-center justify-between gap-4 px-4 py-3 md:px-6 lg:px-10">
        <div className="min-w-0">
          <p className="truncate text-label font-semibold tabular-nums">
            {selection.roomId} · {formatHour(selection.start)}–{formatHour(selection.end)}
          </p>
          <p role="status" className={`text-caption ${hint ? "text-danger" : "text-text-muted"}`}>
            {hint ?? `${hours} tiếng`}
          </p>
        </div>
        <Button data-testid="open-booking-form" onClick={onBook} className="shrink-0">
          Đặt phòng
        </Button>
      </div>
    </div>
  );
}
