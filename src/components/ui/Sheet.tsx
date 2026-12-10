"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

type Props = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Nội dung dính đáy sheet (nút hành động chính). */
  footer?: ReactNode;
  "data-testid"?: string;
};

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Bottom sheet trên mobile, modal 520px giữa màn hình từ md trở lên. Nền mờ phía sau.
 * Esc / bấm nền / nút ✕ để đóng; giữ focus trong sheet và trả focus về chỗ cũ khi đóng.
 */
export function Sheet({ title, onClose, children, footer, ...rest }: Props) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current!;
    (panel.querySelector<HTMLElement>("[data-autofocus]") ?? panel).focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
      if (e.key !== "Tab") return;
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const first = items[0];
      const last = items.at(-1)!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div aria-hidden className="absolute inset-0 animate-fade-in bg-scrim" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-testid={rest["data-testid"]}
        className="relative flex max-h-[92dvh] w-full animate-sheet-up flex-col rounded-t-card bg-surface shadow-float outline-none md:max-w-modal md:animate-fade-up md:rounded-card"
      >
        <div aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border md:hidden" />
        <header className="flex shrink-0 items-center justify-between gap-2 px-4 pt-2 pb-1 md:px-6 md:pt-5">
          <h2 id={titleId} className="text-h2">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="-mr-2 grid size-11 place-items-center rounded-full text-text-muted transition-colors duration-150 hover:bg-background hover:text-text"
          >
            <Icon name="x" size={22} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-4 pt-2 pb-4 md:px-6">{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-border px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-6 md:pb-5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
