import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ProjectorLeaderboard } from "@/components/projector-leaderboard";
import { TrophyIcon } from "@/components/icons";

export const metadata = {
  title: "Live Leaderboard",
};

export default function PublicLeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="skeleton h-36 rounded-3xl" />
            <div className="grid gap-4 md:grid-cols-3">
              <div className="skeleton h-48 rounded-3xl" />
              <div className="skeleton h-56 rounded-3xl" />
              <div className="skeleton h-48 rounded-3xl" />
            </div>
            <div className="skeleton h-80 rounded-3xl" />
          </div>
        }
      >
        <LeaderboardLoader searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LeaderboardLoader({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  await connection();
  const { event: requestedSlug } = await searchParams;

  const { data: events, error } = await supabaseAdmin
    .from("events")
    .select("id, slug, title, status, ends_at")
    .neq("status", "draft")
    .order("title");

  if (error) throw error;

  if (!events || events.length === 0) {
    return (
      <div className="glass-card mx-auto max-w-lg rounded-3xl p-12 text-center">
        <TrophyIcon className="mx-auto h-10 w-10 text-slate-600" />
        <h1 className="mt-4 text-xl font-bold text-white">No public leaderboards</h1>
        <p className="mt-2 text-sm text-slate-400">
          Standings will appear here as soon as an event goes live.
        </p>
        <Link href="/" className="btn-primary mt-5">
          Return Home
        </Link>
      </div>
    );
  }

  const activeEvent =
    events.find((e) => e.slug === requestedSlug) ??
    events.find((e) => e.status === "live") ??
    events[0];

  return (
    <ProjectorLeaderboard
      events={events}
      activeEvent={activeEvent}
      basePath="/leaderboard"
    />
  );
}
