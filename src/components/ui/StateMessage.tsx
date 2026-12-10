import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

type Props = {
  icon: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
  tone?: "neutral" | "danger";
};

/** Empty state / error state: icon + 1 câu + 1 hành động. */
export function StateMessage({ icon, title, description, action, tone = "neutral" }: Props) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className="flex flex-col items-center gap-3 rounded-card border border-border bg-surface px-6 py-10 text-center shadow-card"
    >
      <span
        className={`grid size-12 place-items-center rounded-full ${
          tone === "danger" ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary"
        }`}
      >
        <Icon name={icon} size={24} />
      </span>
      <p className="text-h3">{title}</p>
      {description && <p className="max-w-sm text-text-muted">{description}</p>}
      {action}
    </div>
  );
}
