import { deleteBooking } from "@/lib/store";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/bookings/[id]">) {
  const { id } = await ctx.params;
  const result = await deleteBooking(id);
  if (!result.ok) return Response.json({ error: result.message }, { status: result.code === "NOT_FOUND" ? 404 : 409 });
  return new Response(null, { status: 204 });
}
