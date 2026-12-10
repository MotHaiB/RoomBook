import type { ReactNode } from "react";
import { Icon } from "./Icon";

/** Lớp dùng chung cho input / select: cao 48px, viền chuyển đỏ khi invalid. */
export function controlClass(invalid = false, className = "") {
  return [
    "h-12 w-full rounded-control border bg-surface px-3 text-body text-text",
    "transition-colors duration-150 placeholder:text-text-subtle",
    "focus:outline-2 focus:outline-offset-1 focus:outline-primary",
    "disabled:bg-background disabled:text-text-subtle",
    invalid ? "border-danger" : "border-border hover:border-text-subtle",
    className,
  ].join(" ");
}

type Props = {
  id: string;
  label: string;
  error?: string;
  caption?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Ô form: label ở trên, ô nhập, rồi lỗi (đỏ + icon) hoặc caption. Lỗi có id `${id}-error` để gắn aria-describedby. */
export function Field({ id, label, error, caption, className = "", children }: Props) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-label text-text">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-start gap-1 text-caption text-danger">
          <Icon name="alert" size={14} className="mt-px shrink-0" />
          {error}
        </p>
      ) : (
        caption && (
          <p id={`${id}-caption`} className="text-caption text-text-muted">
            {caption}
          </p>
        )
      )}
    </div>
  );
}

/** aria-* cho ô nhập nằm trong Field. */
export function fieldAria(id: string, error?: string, hasCaption = false) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : hasCaption ? `${id}-caption` : undefined,
  } as const;
}
