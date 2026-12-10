import { getRooms } from "@/lib/store";

export async function GET() {
  return Response.json(await getRooms());
}
