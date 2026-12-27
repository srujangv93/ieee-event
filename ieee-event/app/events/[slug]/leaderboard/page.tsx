import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProjectorLeaderboard } from "@/components/projector-leaderboard";

export const metadata = {
  title: "Event Leaderboard",
};

export default function EventLeaderboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="skeleton h-96 rounded-3xl" />}>
        <EventBoardContent params={params} />
      </Suspense>
    </main>
  );
}

async function EventBoardContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: events, error } = await supabase
    .from("events")
    .select("id, slug, title, status, ends_at")
    .order("title");

  if (error) throw error;
  const activeEvent = (events ?? []).find((e) => e.slug === slug);
  if (!activeEvent) notFound();

  return (
    <ProjectorLeaderboard
      events={events ?? [activeEvent]}
      activeEvent={activeEvent}
      basePath="/leaderboard"
    />
  );
}
