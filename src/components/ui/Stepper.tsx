"use client";

import type { InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  invalid?: boolean;
};

const btn =
  "grid size-12 shrink-0 place-items-center text-h3 text-text-muted transition-colors duration-150 " +
  "hover:bg-background hover:text-text disabled:text-text-subtle disabled:hover:bg-transparent";

/** − [ 6 ] +  Nút chặn ở min/max nhưng vẫn cho gõ tay (validate báo lỗi khi vượt). */
export function Stepper({ value, onChange, min = 1, max, invalid = false, ...rest }: Props) {
  return (
    <div
      className={`flex h-12 w-full items-center overflow-hidden rounded-control border bg-surface focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-primary ${
        invalid ? "border-danger" : "border-border"
      }`}
    >
      <button
        type="button"
        className={btn}
        aria-label="Bớt 1 người"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Math.trunc(Number(e.target.value)))}
        className="h-full min-w-0 flex-1 bg-transparent text-center text-body font-semibold tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        {...rest}
      />
      <button
        type="button"
        className={btn}
        aria-label="Thêm 1 người"
        disabled={value >= max}
        onClick={() => onChange((Number.isNaN(value) ? 0 : value) + 1)}
      >
        +
      </button>
    </div>
  );
}
