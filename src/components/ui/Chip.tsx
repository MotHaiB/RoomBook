import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean };

/** Chip chọn (lọc, chọn phòng). Trạng thái chọn có cả màu nền lẫn dấu ✓ – không chỉ dựa vào màu. */
export function Chip({ selected = false, className = "", children, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={[
        "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-label",
        "transition-colors duration-150 ease-out-soft active:scale-[0.98]",
        selected
          ? "border-primary-soft bg-primary-soft text-primary-strong"
          : "border-border bg-surface text-text-muted hover:border-primary hover:text-text",
        className,
      ].join(" ")}
      {...rest}
    >
      {selected && <span aria-hidden>✓</span>}
      {children}
    </button>
  );
}
