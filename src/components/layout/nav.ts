import type { IconName } from "../ui/Icon";

export const NAV_ITEMS: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/", label: "Phòng", icon: "door" },
  { href: "/calendar", label: "Lịch", icon: "calendar" },
  { href: "/assistant", label: "Trợ lý AI", icon: "bot" },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
