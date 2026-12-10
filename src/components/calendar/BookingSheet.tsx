"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ApiError, createBooking, getBookings } from "@/lib/api";
import {
  START_HOURS,
  changeStart,
  conflictAlternatives,
  endHourOptions,
  formatRange,
  hasErrors,
  roomsWithCapacity,
  toNewBooking,
  validateBookingForm,
  type BookingFormField,
  type BookingFormValues,
} from "@/lib/bookingForm";
import { formatHour, formatLongDate } from "@/lib/format";
import { addMyBookingId, getLastBookerName, setLastBookerName } from "@/lib/myBookings";
import { parseDateKey, toDateKey } from "@/lib/schedule";
import type { Booking, Room } from "@/lib/types";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { Field, controlClass, fieldAria } from "../ui/Field";
import { Icon } from "../ui/Icon";
import { Sheet } from "../ui/Sheet";
import { Stepper } from "../ui/Stepper";

type Props = {
  rooms: Room[];
  initial: Pick<BookingFormValues, "roomId" | "dateKey" | "start" | "end">;
  now: Date;
  onClose: () => void;
  /** Đặt thành công (S4). */
  onBooked: (booking: Booking) => void;
  /** Lịch trên server đã đổi (409) → S2 tải lại, rung khung bị trùng. */
  onConflict: (values: BookingFormValues) => void;
};

type Banner = { message: string; alternatives: Room[]; conflict: boolean };

/** S3 – Form đặt phòng + S4 – Đặt thành công (design/screens.md, luồng F2/F3 trong design/flows.md). */
export function BookingSheet({ rooms, initial, now, onClose, onBooked, onConflict }: Props) {
  const [values, setValues] = useState<BookingFormValues>(() => ({
    ...initial,
    attendees: 1,
    bookedBy: getLastBookerName(),
  }));
  const [touched, setTouched] = useState<ReadonlySet<BookingFormField>>(() => new Set());
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [booked, setBooked] = useState<Booking | null>(null);

  const room = rooms.find((r) => r.id === values.roomId);
  const errors = useMemo(() => validateBookingForm(values, room, now), [values, room, now]);
  const shown = (f: BookingFormField) => (touched.has(f) ? errors[f] : undefined);
  const touch = (f: BookingFormField) => setTouched((t) => (t.has(f) ? t : new Set(t).add(f)));

  const update = (patch: Partial<BookingFormValues>, field?: BookingFormField) => {
    setValues((v) => ({ ...v, ...patch }));
    setBanner(null);
    if (field) touch(field);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (hasErrors(errors) || submitting) return;
    setSubmitting(true);
    setBanner(null);
    try {
      const booking = await createBooking(toNewBooking(values));
      addMyBookingId(booking.id);
      setLastBookerName(booking.bookedBy);
      setBooked(booking);
      onBooked(booking);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // F2: lịch đã đổi → tải lại ngày đó để gợi ý phòng khác còn trống.
        const fresh = await getBookings(values.dateKey).catch(() => [] as Booking[]);
        setBanner({
          message: `Khung ${formatRange(values.start, values.end)} ở ${values.roomId} vừa có người đặt.`,
          alternatives: conflictAlternatives(rooms, fresh, values),
          conflict: true,
        });
        onConflict(values);
      } else {
        setBanner({
          message:
            err instanceof ApiError && err.status === 400 ? err.message : "Không đặt được phòng. Vui lòng thử lại.",
          alternatives: [],
          conflict: false,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const day = parseDateKey(values.dateKey);
  const hours = values.end - values.start;
  const capacityAlternatives =
    shown("attendees") && room && values.attendees > room.capacity
      ? roomsWithCapacity(rooms, values.attendees, room.id)
      : [];

  return (
    <Sheet
      title="Đặt phòng"
      onClose={onClose}
      data-testid="booking-form"
      footer={
        booked ? (
          <div className="flex flex-col items-center gap-2">
            <Button fullWidth onClick={onClose}>
              Xong
            </Button>
            <button type="button" onClick={onClose} className="h-11 text-label text-primary hover:underline">
              Đặt thêm phòng khác
            </button>
          </div>
        ) : (
          <Button
            type="submit"
            form="booking-form-el"
            fullWidth
            data-testid="submit-booking"
            disabled={hasErrors(errors)}
            loading={submitting}
            loadingText="Đang đặt…"
          >
            Xác nhận đặt phòng
          </Button>
        )
      }
    >
      {booked ? (
        <BookedView booking={booked} room={room} />
      ) : (
        <form id="booking-form-el" noValidate onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3 rounded-control bg-background p-3">
            <p className="text-label tabular-nums">
              <span className="font-semibold">{room?.name ?? values.roomId}</span>
              <br />
              <span className="text-text-muted">
                {isNaN(day.getTime()) ? "Chưa chọn ngày" : formatLongDate(day)} ·{" "}
                {formatRange(values.start, values.end)} ({hours} tiếng)
              </span>
            </p>
            <button type="button" onClick={onClose} className="shrink-0 text-label text-primary hover:underline">
              Đổi
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field id="bf-room" label="Phòng" error={shown("roomId")}>
              <select
                {...fieldAria("bf-room", shown("roomId"))}
                value={values.roomId}
                onChange={(e) => update({ roomId: e.target.value }, "roomId")}
                className={controlClass(!!shown("roomId"))}
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} · {r.capacity} người
                  </option>
                ))}
              </select>
            </Field>
            <Field id="bf-date" label="Ngày" error={shown("dateKey")}>
              <input
                type="date"
                {...fieldAria("bf-date", shown("dateKey"))}
                min={toDateKey(now)}
                value={values.dateKey}
                onChange={(e) => update({ dateKey: e.target.value }, "dateKey")}
                className={controlClass(!!shown("dateKey"))}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-3">
            <Field id="bf-start" label="Bắt đầu" error={shown("start")}>
              <select
                {...fieldAria("bf-start", shown("start"))}
                value={values.start}
                onChange={(e) => {
                  setValues((v) => changeStart(v, Number(e.target.value)));
                  setBanner(null);
                  touch("start");
                }}
                className={controlClass(!!shown("start"), "tabular-nums")}
              >
                {START_HOURS.map((h) => (
                  <option key={h} value={h}>
                    {formatHour(h)}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="bf-end" label="Kết thúc" error={shown("end")}>
              <select
                {...fieldAria("bf-end", shown("end"))}
                value={values.end}
                onChange={(e) => update({ end: Number(e.target.value) }, "end")}
                className={controlClass(!!shown("end"), "tabular-nums")}
              >
                {endHourOptions(values.start).map((h) => (
                  <option key={h} value={h}>
                    {formatHour(h)}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              id="bf-attendees"
              label="Số người"
              error={shown("attendees")}
              caption={room && `Tối đa ${room.capacity} người`}
              className="col-span-2 md:col-span-1"
            >
              <Stepper
                {...fieldAria("bf-attendees", shown("attendees"), !!room)}
                value={values.attendees}
                max={room?.capacity ?? 1}
                invalid={!!shown("attendees")}
                onChange={(n) => update({ attendees: n }, "attendees")}
                onBlur={() => touch("attendees")}
                data-testid="attendees-input"
              />
            </Field>
          </div>

          {capacityAlternatives.length > 0 && (
            <SuggestionChips
              label="Phòng đủ chỗ:"
              rooms={capacityAlternatives}
              onPick={(r) => update({ roomId: r.id }, "roomId")}
            />
          )}

          <Field id="bf-name" label="Tên người đặt" error={shown("bookedBy")}>
            <input
              type="text"
              {...fieldAria("bf-name", shown("bookedBy"))}
              data-autofocus
              data-testid="booked-by-input"
              autoComplete="name"
              maxLength={60}
              placeholder="VD: Nguyễn Văn A"
              value={values.bookedBy}
              onChange={(e) => update({ bookedBy: e.target.value })}
              onBlur={() => touch("bookedBy")}
              className={controlClass(!!shown("bookedBy"))}
            />
          </Field>

          {banner && (
            <div
              role="alert"
              data-testid="booking-error"
              className="flex animate-fade-up flex-col gap-3 rounded-control border border-danger bg-danger-soft p-3 text-label text-danger"
            >
              <p className="flex items-start gap-2">
                <Icon name="alert" size={18} className="mt-px shrink-0" />
                {banner.message}
              </p>
              {banner.alternatives.length > 0 && (
                <SuggestionChips
                  label="Phòng khác còn trống giờ này:"
                  rooms={banner.alternatives}
                  onPick={(r) => update({ roomId: r.id }, "roomId")}
                />
              )}
              {banner.conflict && (
                <Button variant="secondary" size="sm" className="self-start" onClick={onClose}>
                  Chọn giờ khác
                </Button>
              )}
            </div>
          )}
        </form>
      )}
    </Sheet>
  );
}

function SuggestionChips({ label, rooms, onPick }: { label: string; rooms: Room[]; onPick: (r: Room) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-caption text-text-muted">{label}</p>
      <div className="flex flex-wrap gap-2">
        {rooms.map((r) => (
          <Chip key={r.id} data-testid={`suggest-${r.id}`} onClick={() => onPick(r)}>
            {r.id} ({r.capacity})
          </Chip>
        ))}
      </div>
    </div>
  );
}

const hourOf = (iso: string) => Number(iso.slice(11, 13));

/** S4 – nội dung sheet chuyển sang trạng thái thành công. */
function BookedView({ booking, room }: { booking: Booking; room?: Room }) {
  const day = parseDateKey(booking.start.slice(0, 10));
  return (
    <div data-testid="booking-success" className="flex flex-col items-center gap-3 py-4 text-center">
      <span className="grid size-16 animate-scale-in place-items-center rounded-full bg-success-soft text-success">
        <Icon name="check" size={32} />
      </span>
      <h3 role="status" className="text-h2">
        Đặt phòng thành công!
      </h3>
      <p className="text-body tabular-nums">
        <span className="font-semibold">{room?.name ?? booking.roomId}</span>
        <br />
        <span className="text-text-muted">
          {formatLongDate(day)} · {formatRange(hourOf(booking.start), hourOf(booking.end))} · {booking.attendees} người
        </span>
      </p>
      <p className="text-caption text-text-muted">Người đặt: {booking.bookedBy}</p>
      <p className="rounded-control bg-warning-soft px-3 py-2 text-caption text-text">
        Nhớ tắt đèn và máy chiếu khi rời phòng.
      </p>
    </div>
  );
}
