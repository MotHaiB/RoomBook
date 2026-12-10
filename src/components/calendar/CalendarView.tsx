"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BOOKINGS_CHANGED_EVENT } from "@/components/ChatWidget";
import { getBookings, getRooms } from "@/lib/api";
import { DATE_RE, MAX_HOURS, vietnamNow } from "@/lib/booking";
import type { BookingFormValues } from "@/lib/bookingForm";
import { amenityLabel } from "@/lib/format";
import { getMyBookingIds } from "@/lib/myBookings";
import {
  getSlotBlocks,
  nextDays,
  parseDateKey,
  toDateKey,
  toggleSlot,
  type SlotBlock,
  type SlotState,
} from "@/lib/schedule";
import type { Booking, Room } from "@/lib/types";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { Icon } from "../ui/Icon";
import { Skeleton } from "../ui/Skeleton";
import { StateMessage } from "../ui/StateMessage";
import { Toast } from "../ui/Toast";
import { BookingSheet } from "./BookingSheet";
import { DateStrip } from "./DateStrip";
import { StickyActionBar } from "./StickyActionBar";
import { TimeGrid, TimeGridSkeleton, type RoomSelection } from "./TimeGrid";

type Status =
  { kind: "loading" } | { kind: "error" } | { kind: "ready"; rooms: Room[]; bookings: Booking[]; dateKey: string };

const blockStates = (blocks: SlotBlock[]): SlotState[] =>
  blocks.flatMap((b) =>
    Array.from({ length: b.end - b.start }, () => (b.kind === "mine" ? "booked" : b.kind) as SlotState),
  );

const freeCount = (blocks: SlotBlock[]) => blocks.filter((b) => b.kind === "free").length;

/** S2 – Lịch theo ngày (design/screens.md). Ngày + phòng nằm trên URL: /calendar?date=…&room=… */
export function CalendarView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const desktop = useMediaQuery("(min-width: 1024px)");

  const [now, setNow] = useState(() => vietnamNow(new Date()));
  const todayKey = toDateKey(now);
  const paramDate = params.get("date");
  const dateKey = paramDate && DATE_RE.test(paramDate) ? paramDate : todayKey;
  const paramRoom = params.get("room");

  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [mineIds, setMineIds] = useState<ReadonlySet<string>>(() => new Set());
  const [selection, setSelection] = useState<RoomSelection | null>(null);
  const [hint, setHint] = useState<string | undefined>();
  const [shake, setShake] = useState<{ roomId: string; hour: number } | null>(null);
  /** Form S3 đang mở: phòng + khung giờ chụp lại lúc bấm "Đặt phòng" (không phụ thuộc selection sau đó). */
  const [form, setForm] = useState<{
    rooms: Room[];
    initial: Pick<BookingFormValues, "roomId" | "dateKey" | "start" | "end">;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  // Cập nhật "bây giờ" mỗi phút để vạch giờ hiện tại và slot "Đã qua" luôn đúng.
  useEffect(() => {
    const t = setInterval(() => setNow(vietnamNow(new Date())), 60_000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async (key: string) => {
    try {
      const [rooms, bookings] = await Promise.all([getRooms(), getBookings(key)]);
      setMineIds(getMyBookingIds());
      setStatus({ kind: "ready", rooms, bookings, dateKey: key });
    } catch {
      setStatus({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải lịch khi đổi ngày
    void load(dateKey);
  }, [load, dateKey]);

  // Chatbot đặt phòng thành công → tải lại lịch.
  useEffect(() => {
    const reload = () => void load(dateKey);
    window.addEventListener(BOOKINGS_CHANGED_EVENT, reload);
    return () => window.removeEventListener(BOOKINGS_CHANGED_EVENT, reload);
  }, [load, dateKey]);

  const setParams = (next: { date?: string; room?: string }) => {
    const q = new URLSearchParams(params.toString());
    if (next.date) q.set("date", next.date);
    if (next.room) q.set("room", next.room);
    router.replace(`${pathname}?${q.toString()}`, { scroll: false });
    setSelection(null);
    setHint(undefined);
  };

  const selectDate = (key: string) => {
    if (key === dateKey) return;
    setStatus({ kind: "loading" });
    setParams({ date: key });
  };

  const ready = status.kind === "ready" && status.dateKey === dateKey ? status : null;
  const rooms = ready?.rooms ?? [];
  const room = rooms.find((r) => r.id === paramRoom) ?? rooms[0];

  const columns = useMemo(() => {
    if (!ready) return [];
    return ready.rooms.map((r) => ({
      room: r,
      blocks: getSlotBlocks(r.id, ready.bookings, dateKey, now, mineIds),
    }));
  }, [ready, dateKey, now, mineIds]);

  const roomColumn = columns.find((c) => c.room.id === room?.id);
  const visibleColumns = desktop ? columns : roomColumn ? [roomColumn] : [];

  const onToggle = (roomId: string, hour: number) => {
    const col = columns.find((c) => c.room.id === roomId);
    if (!col) return;
    const current = selection?.roomId === roomId ? selection : null;
    const result = toggleSlot(current, hour, blockStates(col.blocks), MAX_HOURS);
    setSelection(result.selection ? { ...result.selection, roomId } : null);
    setHint(result.error);
    setShake(result.error ? { roomId, hour } : null);
    if (result.error) setTimeout(() => setShake(null), 400); // rung 300ms rồi bỏ viền đỏ
  };

  const openBookingForm = () => {
    if (!selection || !ready) return;
    setForm({
      rooms: ready.rooms,
      initial: { roomId: selection.roomId, dateKey, start: selection.start, end: selection.end },
    });
  };

  const onBooked = (booking: Booking) => {
    setToast(`Đã đặt ${booking.roomId} · ${booking.start.slice(11)}–${booking.end.slice(11)}`);
    setSelection(null);
    setHint(undefined);
    void load(dateKey);
  };

  // F2: khung vừa bị người khác đặt → tải lại lịch, khung bị trùng rung nhẹ.
  const onConflict = (values: BookingFormValues) => {
    void load(dateKey);
    if (values.dateKey === dateKey) {
      setShake({ roomId: values.roomId, hour: values.start });
      setTimeout(() => setShake(null), 400);
    }
  };

  const day = parseDateKey(dateKey);
  const closed = day.getDay() === 0;
  const pastDay = dateKey < todayKey;
  const days = nextDays(parseDateKey(todayKey));
  const roomFull =
    !!roomColumn && freeCount(roomColumn.blocks) === 0 && roomColumn.blocks.some((b) => b.kind !== "past");
  const otherRoom = roomFull ? columns.find((c) => c.room.id !== room?.id && freeCount(c.blocks) > 0)?.room : undefined;

  return (
    <main
      className={`mx-auto flex w-full max-w-content flex-col gap-5 px-4 py-4 md:px-6 lg:px-10 lg:py-8 ${
        selection ? "pb-28" : ""
      }`}
    >
      <header className="flex items-center gap-2">
        <Link
          href="/"
          aria-label="Quay lại danh sách phòng"
          className="-ml-2 grid size-11 place-items-center rounded-full text-text-muted transition-colors duration-150 hover:bg-surface hover:text-text"
        >
          <Icon name="arrowLeft" size={22} />
        </Link>
        <h1 className="text-h1">Lịch đặt phòng</h1>
      </header>

      <DateStrip days={days} selected={dateKey} todayKey={todayKey} onSelect={selectDate} />

      {!desktop && (
        <section aria-label="Chọn phòng" className="flex flex-col gap-2">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
            {ready
              ? rooms.map((r) => (
                  <Chip
                    key={r.id}
                    selected={r.id === room?.id}
                    data-testid={`room-chip-${r.id}`}
                    onClick={() => r.id !== room?.id && setParams({ room: r.id })}
                  >
                    {r.id}
                  </Chip>
                ))
              : Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-11 w-20 shrink-0 rounded-full" />)}
          </div>
          {room ? (
            <p className="text-label text-text-muted">
              <span className="font-semibold text-text">{room.name}</span> · {room.capacity} người
              {room.amenities.length > 0 && ` · ${room.amenities.map(amenityLabel).join(", ")}`}
            </p>
          ) : (
            <Skeleton className="h-5 w-64" />
          )}
        </section>
      )}

      <Legend />

      {closed ? (
        <StateMessage
          icon="calendar"
          title="Chủ nhật phòng đóng cửa"
          description="Phòng mở cửa từ thứ Hai đến thứ Bảy, 07:00–21:00. Bạn chọn ngày khác nhé."
        />
      ) : status.kind === "error" ? (
        <StateMessage
          icon="alert"
          tone="danger"
          title="Không tải được lịch"
          description="Kiểm tra kết nối mạng rồi thử lại."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setStatus({ kind: "loading" });
                void load(dateKey);
              }}
            >
              <Icon name="refresh" size={18} />
              Thử lại
            </Button>
          }
        />
      ) : !ready ? (
        <TimeGridSkeleton columns={desktop ? 5 : 1} />
      ) : (
        <>
          {pastDay && <p className="text-label text-text-muted">Ngày này đã qua – không thể đặt thêm.</p>}
          {!desktop && roomFull && room && (
            <StateMessage
              icon="calendar"
              title={`${room.id} đã kín lịch ngày ${day.getDate()}/${day.getMonth() + 1}`}
              action={
                otherRoom && (
                  <Button variant="secondary" onClick={() => setParams({ room: otherRoom.id })}>
                    Xem phòng khác
                  </Button>
                )
              }
            />
          )}
          <TimeGrid
            columns={visibleColumns}
            selection={selection}
            onToggle={onToggle}
            shakeHour={shake}
            nowHour={dateKey === todayKey ? now.getHours() + now.getMinutes() / 60 : null}
          />
        </>
      )}

      {/* Giữ thanh khi form mở (nằm dưới lớp nền mờ) để đóng form thì focus quay lại nút "Đặt phòng". */}
      {selection && <StickyActionBar selection={selection} hint={hint} onBook={openBookingForm} />}

      {form && (
        <BookingSheet
          rooms={form.rooms}
          initial={form.initial}
          now={now}
          onClose={() => setForm(null)}
          onBooked={onBooked}
          onConflict={onConflict}
        />
      )}

      {toast && <Toast key={toast} message={toast} onDone={hideToast} data-testid="toast-success" />}
    </main>
  );
}

function Legend() {
  const item = "flex items-center gap-1.5";
  return (
    <ul aria-label="Chú thích" className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-text-muted">
      <li className={item}>
        <span aria-hidden className="size-2 rounded-full bg-success" />
        Trống
      </li>
      <li className={item}>
        <Icon name="lock" size={14} />
        Đã đặt
      </li>
      <li className={item}>
        <Icon name="user" size={14} className="text-primary" />
        Của bạn
      </li>
      <li className={item}>
        <span aria-hidden className="grid size-3.5 place-items-center rounded-full bg-primary text-white">
          <Icon name="check" size={10} />
        </span>
        Đang chọn
      </li>
    </ul>
  );
}
