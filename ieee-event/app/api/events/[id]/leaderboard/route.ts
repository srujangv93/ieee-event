import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    return Response.json({ error: "Bad event id" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .rpc("leaderboard", { p_event: id });
  if (error) {
    console.error("leaderboard failed", error.code, error.message);
    return Response.json({ error: "Try again" }, { status: 503 });
  }

  return Response.json(data, {
    // The CDN may reuse this answer for 10 seconds for everybody.
    headers: {
      "Cache-Control": "public, s-maxage=10, stale-while-revalidate=20",
    },
  });
}
