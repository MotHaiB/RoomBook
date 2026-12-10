"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "../ui/Icon";
import { NAV_ITEMS, isActive } from "./nav";

/** Chỉ hiện trên mobile (<768px): 3 tab trong vùng ngón cái. */
export function BottomTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Điều hướng chính"
      className="glass fixed inset-x-0 bottom-0 z-30 border-t border-border pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-16 grid-cols-3">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href} className="flex">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-1 flex-col items-center justify-center gap-1 text-caption transition-colors duration-150 ${
                  active ? "text-primary" : "text-text-muted"
                }`}
              >
                <span
                  className={`grid h-7 w-14 place-items-center rounded-full transition-colors duration-200 ${
                    active ? "bg-primary-soft" : ""
                  }`}
                >
                  <Icon name={item.icon} size={20} />
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
