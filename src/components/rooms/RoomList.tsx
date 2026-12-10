"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getBookings, getRooms } from "@/lib/api";
import { vietnamNow } from "@/lib/booking";
import { formatLongDate } from "@/lib/format";
import { getSlotStates, toDateKey } from "@/lib/schedule";
import type { Booking, Room } from "@/lib/types";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { Icon } from "../ui/Icon";
import { Skeleton } from "../ui/Skeleton";
import { StateMessage } from "../ui/StateMessage";
import { RoomCard, RoomCardSkeleton } from "./RoomCard";

const FILTERS = [
  { id: "all", label: "Tất cả", test: () => true },
  { id: "small", label: "≤ 8 người", test: (r: Room) => r.capacity <= 8 },
  { id: "projector", label: "Có máy chiếu", test: (r: Room) => r.amenities.includes("projector") },
  { id: "lab", label: "Phòng Lab", test: (r: Room) => r.amenities.includes("computers") },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];

type Data = { rooms: Room[]; bookings: Booking[]; now: Date };
type Status = { kind: "loading" } | { kind: "error" } | { kind: "ready"; data: Data };

const QUICK_QUESTION = "Chiều nay còn phòng nào?";

/** S1 – Danh sách phòng (design/screens.md). */
export function RoomList() {
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [filter, setFilter] = useState<FilterId>("all");

  const load = useCallback(async () => {
    try {
      const now = vietnamNow(new Date());
      const [rooms, bookings] = await Promise.all([getRooms(), getBookings(toDateKey(now))]);
      setStatus({ kind: "ready", data: { rooms, bookings, now } });
    } catch {
      setStatus({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu lần đầu khi mount
    void load();
  }, [load]);

  const retry = () => {
    setStatus({ kind: "loading" });
    void load();
  };

  const visibleRooms = useMemo(() => {
    if (status.kind !== "ready") return [];
    const f = FILTERS.find((x) => x.id === filter) ?? FILTERS[0];
    return status.data.rooms.filter((r) => f.test(r));
  }, [status, filter]);

  const now = status.kind === "ready" ? status.data.now : null;
  const dateKey = now ? toDateKey(now) : "";

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-6 px-4 py-6 md:px-6 lg:px-10 lg:py-10">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1">Đặt phòng học</h1>
          {now ? (
            <p className="text-label text-text-muted">{formatLongDate(now)} · 07:00–21:00</p>
          ) : (
            <Skeleton className="h-5 w-48" />
          )}
        </div>

        <div
          role="group"
          aria-label="Lọc phòng"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0"
        >
          {FILTERS.map((f) => (
            <Chip key={f.id} selected={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </Chip>
          ))}
        </div>
      </div>

      {status.kind === "error" ? (
        <StateMessage
          icon="alert"
          tone="danger"
          title="Không tải được danh sách phòng"
          description="Kiểm tra kết nối mạng rồi thử lại nhé."
          action={
            <Button variant="secondary" onClick={retry}>
              <Icon name="refresh" size={18} />
              Thử lại
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6" aria-busy={status.kind === "loading"}>
          <li>
            <AssistantPromoCard />
          </li>

          {status.kind === "loading" &&
            Array.from({ length: 5 }, (_, i) => (
              <li key={i}>
                <RoomCardSkeleton />
              </li>
            ))}

          {status.kind === "ready" &&
            visibleRooms.map((room) => (
              <li key={room.id} className="animate-fade-up">
                <RoomCard
                  room={room}
                  dateKey={dateKey}
                  states={getSlotStates(room.id, status.data.bookings, dateKey, status.data.now)}
                />
              </li>
            ))}
        </ul>
      )}

      {status.kind === "ready" && visibleRooms.length === 0 && (
        <StateMessage
          icon="search"
          title="Không có phòng phù hợp"
          description="Thử bỏ bộ lọc để xem tất cả phòng."
          action={
            <Button variant="secondary" onClick={() => setFilter("all")}>
              Xoá bộ lọc
            </Button>
          }
        />
      )}
    </main>
  );
}

function AssistantPromoCard() {
  return (
    <section className="flex h-full flex-col gap-4 rounded-card bg-primary-soft p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-primary">
          <Icon name="sparkles" size={20} />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-h3 text-primary-strong">Cần phòng gấp?</h2>
          <p className="text-label text-text-muted">Hỏi Trợ lý AI để tìm phòng trống và đặt bằng một câu nói.</p>
        </div>
      </div>
      <Link
        href={`/assistant?q=${encodeURIComponent(QUICK_QUESTION)}`}
        className="mt-auto inline-flex h-11 w-fit items-center gap-2 rounded-full border border-primary bg-surface px-4 text-label text-primary-strong transition-colors duration-150 hover:bg-primary hover:text-white"
      >
        <Icon name="sparkles" size={16} />
        {QUICK_QUESTION}
      </Link>
    </section>
  );
}
