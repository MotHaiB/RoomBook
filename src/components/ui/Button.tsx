import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "md" | "sm";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-control text-label whitespace-nowrap select-none " +
  "transition-[background-color,border-color,color,transform] duration-150 ease-out-soft active:scale-[0.98] " +
  "disabled:cursor-not-allowed disabled:active:scale-100";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-strong disabled:bg-slot-booked disabled:text-text-subtle",
  secondary:
    "border border-border bg-surface text-text hover:bg-background disabled:text-text-subtle disabled:hover:bg-surface",
  danger:
    "border border-danger bg-surface text-danger hover:bg-danger-soft disabled:border-border disabled:text-text-subtle disabled:hover:bg-surface",
  ghost: "text-primary hover:bg-primary-soft disabled:text-text-subtle disabled:hover:bg-transparent",
};

const SIZES: Record<ButtonSize, string> = {
  md: "h-12 px-6", // 48px – nút chính, vùng chạm thoải mái
  sm: "h-10 px-4", // 40px – nút phụ trong thẻ (vùng chạm vẫn ≥ 44px nhờ padding thẻ)
};

/** Dùng cho cả <button> lẫn <Link>: `className={buttonClass({ variant: "secondary" })}` */
export function buttonClass({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
}: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean; className?: string } = {}) {
  return [BASE, VARIANTS[variant], SIZES[size], fullWidth ? "w-full" : "", className].filter(Boolean).join(" ");
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  loadingText?: string;
};

export function Button({
  variant,
  size,
  fullWidth,
  loading = false,
  loadingText,
  className,
  disabled,
  children,
  type = "button",
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, fullWidth, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <Spinner />}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`size-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}
