import { DATE_RE, parseNewBooking } from "@/lib/booking";
import { createBooking, getBookingsByDate } from "@/lib/store";

export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date") ?? "";
  if (!DATE_RE.test(date) || isNaN(new Date(date).getTime()))
    return Response.json({ error: "Tham số date phải có dạng YYYY-MM-DD." }, { status: 400 });
  return Response.json(await getBookingsByDate(date));
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = parseNewBooking(body);
  if (!parsed.ok) return Response.json({ error: parsed.message }, { status: 400 });

  const result = await createBooking(parsed.booking);
  if (!result.ok) return Response.json({ error: result.message }, { status: result.code === "CONFLICT" ? 409 : 400 });
  return Response.json(result.booking, { status: 201 });
}
