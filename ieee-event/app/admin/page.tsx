import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setStatus } from "./actions";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const { data: me } = await supabase
    .from("profiles").select("role")
    .eq("id", claims?.claims.sub ?? "").maybeSingle();
  if (me?.role !== "admin") notFound();

  const { data: events, error } = await supabase
    .from("events").select("id, title, status").order("title");
  if (error) throw error;

  const cards = await Promise.all(events.map(async (e) => {
    // head: true asks the database for the count only, not the rows.
    const count = { count: "exact" as const, head: true };
    const [registered, here, answers] = await Promise.all([
      supabase.from("team_members").select("*", count).eq("event_id", e.id),
      supabase.from("team_members").select("*", count).eq("event_id", e.id)
        .not("joined_at", "is", null),
      supabase.from("submissions").select("*", count).eq("event_id", e.id),
    ]);
    return { ...e, registered: registered.count, here: here.count,
             answers: answers.count };
  }));

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Admin dashboard</h1>
      {cards.map((e) => (
        <section key={e.id} className="rounded border p-4">
          <h2 className="font-semibold">{e.title} ({e.status})</h2>
          <p>
            Registered {e.registered}, joined {e.here}, submissions {e.answers}
          </p>
          <form action={setStatus} className="mt-2 flex gap-2">
            <input type="hidden" name="eventId" value={e.id} />
            {["live", "paused", "ended"].map((s) => (
              <button key={s} name="status" value={s}
                      className="rounded border px-3 py-1">{s}</button>
            ))}
          </form>
        </section>
      ))}
    </main>
  );
}
