import type { ReactNode } from "react";
import { Icon } from "../ui/Icon";

/** Header khung chat (S7 mục 1): avatar trợ lý + tên + caption; `actions` bên phải (Cuộc trò chuyện mới, ✕). */
export function ChatHeader({ actions, as: Heading = "h2" }: { actions?: ReactNode; as?: "h1" | "h2" }) {
  return (
    <header className="glass flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
          <Icon name="sparkles" size={20} />
        </span>
        <div className="min-w-0">
          <Heading className="truncate text-label font-semibold">Trợ lý RoomBook</Heading>
          <p className="truncate text-caption text-text-muted">Tìm phòng, đặt phòng, hỏi nội quy</p>
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center">{actions}</div>}
    </header>
  );
}

const iconBtn =
  "grid size-11 place-items-center rounded-full text-text-muted transition-colors duration-150 hover:bg-background hover:text-text disabled:text-text-subtle disabled:hover:bg-transparent";

export function NewChatButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Cuộc trò chuyện mới"
      title="Cuộc trò chuyện mới"
      className={iconBtn}
    >
      <Icon name="refresh" size={18} />
    </button>
  );
}

export function CloseChatButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Đóng khung chat" className={iconBtn}>
      <Icon name="x" size={20} />
    </button>
  );
}
