import { connectDB } from "@/lib/db/mongodb";
import Event from "@/models/events";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const conn = await connectDB();
  if (!conn) {
    return new Response(JSON.stringify({ error: "Event not found" }), { status: 404 });
  }
  const { id } = await params;
  const event = await Event.findById(id);
  if (!event) {
    return new Response(JSON.stringify({ error: "Event not found" }), { status: 404 });
  }
  return new Response(JSON.stringify(event), { status: 200 });
}
