import Link from "next/link";
import { amenityLabel } from "@/lib/format";
import type { SlotState } from "@/lib/schedule";
import type { Room } from "@/lib/types";
import { buttonClass } from "../ui/Button";
import { Icon, amenityIcon } from "../ui/Icon";
import { Skeleton } from "../ui/Skeleton";
import { AvailabilityBar } from "./AvailabilityBar";

type Props = { room: Room; states: SlotState[]; dateKey: string };

export function RoomCard({ room, states, dateKey }: Props) {
  const href = `/calendar?room=${encodeURIComponent(room.id)}&date=${dateKey}`;

  return (
    <article
      data-testid={`room-card-${room.id}`}
      className="group relative flex h-full flex-col gap-4 rounded-card border border-border bg-surface p-4 shadow-card transition-shadow duration-200 ease-out-soft hover:shadow-float"
    >
      <header className="flex items-start justify-between gap-3">
        <h2 className="text-h3">{room.name}</h2>
        <span className="shrink-0 rounded-full bg-background px-2.5 py-1 text-caption text-text-muted">{room.id}</span>
      </header>

      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-label text-text-muted">
        <li className="flex items-center gap-1.5">
          <Icon name="users" size={18} />
          {room.capacity} người
        </li>
        {room.amenities.slice(0, 3).map((a) => (
          <li key={a} className="flex items-center gap-1.5">
            <Icon name={amenityIcon(a)} size={18} />
            {amenityLabel(a)}
          </li>
        ))}
      </ul>

      <AvailabilityBar states={states} />

      {/* after:absolute after:inset-0 → cả thẻ bấm được nhưng chỉ có một phần tử tương tác */}
      <Link
        href={href}
        aria-label={`Xem lịch ${room.name}`}
        className={buttonClass({
          variant: "secondary",
          fullWidth: true,
          className: "mt-auto after:absolute after:inset-0 after:rounded-card",
        })}
      >
        Xem lịch
        <Icon name="arrowRight" size={18} />
      </Link>
    </article>
  );
}

export function RoomCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4 shadow-card">
      <div className="flex justify-between gap-3">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-6 w-12 rounded-full" />
      </div>
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-2 w-full rounded-full" />
      <Skeleton className="h-12 w-full rounded-control" />
    </div>
  );
}
