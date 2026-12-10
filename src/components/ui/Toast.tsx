"use client";

import { useEffect } from "react";
import { Icon } from "./Icon";

type Props = { message: string; onDone: () => void; duration?: number; "data-testid"?: string };

/** Toast thành công ở đỉnh màn hình, tự ẩn sau `duration` ms. */
export function Toast({ message, onDone, duration = 3500, ...rest }: Props) {
  useEffect(() => {
    const t = setTimeout(onDone, duration);
    return () => clearTimeout(t);
  }, [onDone, duration]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
      <div
        role="status"
        data-testid={rest["data-testid"]}
        className="pointer-events-auto flex animate-fade-up items-center gap-2 rounded-full border border-border bg-surface py-2 pr-4 pl-2 text-label shadow-float"
      >
        <span className="grid size-6 place-items-center rounded-full bg-success-soft text-success">
          <Icon name="check" size={14} />
        </span>
        {message}
      </div>
    </div>
  );
}
