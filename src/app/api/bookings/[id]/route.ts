import { deleteBooking } from "@/lib/store";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/bookings/[id]">) {
  const { id } = await ctx.params;
  if (!(await deleteBooking(id))) return Response.json({ error: "Không tìm thấy lượt đặt." }, { status: 404 });
  return new Response(null, { status: 204 });
}
