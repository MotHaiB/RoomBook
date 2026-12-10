"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "../ui/Icon";
import { NAV_ITEMS, isActive } from "./nav";

/** Mobile: header gọn (logo). Tablet/desktop (≥768px): thanh điều hướng ngang. */
export function TopNav() {
  const pathname = usePathname();

  return (
    <header className="glass sticky top-0 z-30 border-b border-border">
      <div className="mx-auto flex h-14 w-full max-w-content items-center justify-between px-4 md:h-16 md:px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-2 text-h3 text-primary-strong">
          <Icon name="door" size={22} />
          RoomBook
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-11 items-center gap-2 rounded-control px-4 text-label transition-colors duration-150 ${
                  active ? "bg-primary-soft text-primary-strong" : "text-text-muted hover:bg-background hover:text-text"
                }`}
              >
                <Icon name={item.icon} size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
