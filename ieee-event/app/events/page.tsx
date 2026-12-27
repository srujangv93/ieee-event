import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/auth";
import { StatusBadge } from "@/components/status-badge";
import { CountdownTimer } from "@/components/countdown-timer";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  TrophyIcon,
  UsersIcon,
  ZapIcon,
} from "@/components/icons";

export const metadata = {
  title: "Events Hub",
};

export default function EventsPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            Competition Hub
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Your Events
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Pick an active event to check in with your team and start solving.
          </p>
        </div>
        <Link href="/leaderboard" className="btn-secondary !self-start sm:!self-auto">
          <TrophyIcon className="h-4 w-4 text-amber-400" />
          Live Leaderboard
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-5 md:grid-cols-2">
            <div className="skeleton h-52 rounded-2xl" />
            <div className="skeleton h-52 rounded-2xl" />
          </div>
        }
      >
        <EventsList />
      </Suspense>
    </main>
  );
}

async function EventsList() {
  const user = await getSessionUser();
  const supabase = await createClient();

  const { data: events, error } = await supabase
    .from("events")
    .select("id, slug, title, status, ends_at")
    .order("title");

  if (error) throw error;

  if (!events || events.length === 0) {
    return (
      <div className="glass-card rounded-3xl p-12 text-center">
        <ZapIcon className="mx-auto h-10 w-10 text-slate-600" />
        <h2 className="mt-4 text-xl font-bold text-white">No events published yet</h2>
        <p className="mt-2 text-sm text-slate-400">
          When the organisers publish an event, it will appear right here.
        </p>
        {user?.role === "admin" && (
          <Link href="/admin" className="btn-primary mt-5">
            <ShieldCheckIcon className="h-4 w-4" />
            Create Event in Admin Console
          </Link>
        )}
      </div>
    );
  }

  const membershipsRes = user
    ? await supabase
        .from("team_members")
        .select("event_id, team_id, joined_at, teams(name)")
        .eq("user_id", user.id)
    : { data: [] };

  const memberByEvent = new Map<
    string,
    { teamId: string; teamName: string; joinedAt: string | null }
  >();
  for (const row of membershipsRes.data ?? []) {
    const teamRel = Array.isArray(row.teams) ? row.teams[0] : row.teams;
    memberByEvent.set(row.event_id, {
      teamId: row.team_id,
      teamName: teamRel?.name ?? "Assigned Team",
      joinedAt: row.joined_at,
    });
  }

  const headCount = { count: "exact" as const, head: true };
  const enriched = await Promise.all(
    events.map(async (ev) => {
      const member = memberByEvent.get(ev.id) ?? null;
      const [qCount, teamCount, mySubs] = await Promise.all([
        supabaseAdmin.from("questions").select("*", headCount).eq("event_id", ev.id),
        supabaseAdmin.from("teams").select("*", headCount).eq("event_id", ev.id),
        member
          ? supabase
              .from("submissions")
              .select("points_awarded")
              .eq("event_id", ev.id)
              .eq("team_id", member.teamId)
          : Promise.resolve({ data: [] }),
      ]);

      const solvedCount = (mySubs.data ?? []).length;
      const points = (mySubs.data ?? []).reduce(
        (sum, s) => sum + (s.points_awarded ?? 0),
        0,
      );

      return {
        ...ev,
        member,
        questionCount: qCount.count ?? 0,
        teamCount: teamCount.count ?? 0,
        solvedCount,
        points,
      };
    }),
  );

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {enriched.map((ev) => {
        const progress =
          ev.questionCount > 0
            ? Math.round((ev.solvedCount / ev.questionCount) * 100)
            : 0;

        return (
          <article
            key={ev.id}
            className="glass-card flex flex-col justify-between gap-5 rounded-3xl p-6 transition hover:border-cyan-400/35"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">{ev.title}</h2>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">
                    /events/{ev.slug}
                  </p>
                </div>
                <StatusBadge status={ev.status} />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <UsersIcon className="h-3.5 w-3.5 text-sky-400" />
                  {ev.teamCount} teams
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ZapIcon className="h-3.5 w-3.5 text-cyan-400" />
                  {ev.questionCount} questions
                </span>
                <CountdownTimer endsAt={ev.ends_at} status={ev.status} compact />
              </div>

              {ev.member ? (
                <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">
                      Team: <span className="text-cyan-300">{ev.member.teamName}</span>
                    </span>
                    {ev.member.joinedAt ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <CheckCircleIcon className="h-3.5 w-3.5" />
                        Checked in
                      </span>
                    ) : (
                      <span className="text-slate-400">Not checked in yet</span>
                    )}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Progress: {ev.solvedCount} / {ev.questionCount} answered
                    </span>
                    <span className="font-mono font-semibold text-amber-300">
                      {ev.points} pts
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/35 px-3.5 py-2.5 text-xs text-slate-400">
                  {user?.role === "admin"
                    ? "Organiser view — manage this event in the Admin Console."
                    : "You are not registered on a team for this event."}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/events/${ev.slug}`}
                className="btn-primary flex-1 !py-2.5"
              >
                {ev.member ? "Enter Arena" : "Preview Event"}
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href={`/events/${ev.slug}/leaderboard`}
                className="btn-secondary !py-2.5"
              >
                <TrophyIcon className="h-4 w-4 text-amber-400" />
                Board
              </Link>
              {user?.role === "admin" && (
                <Link href="/admin" className="btn-secondary !py-2.5">
                  <ShieldCheckIcon className="h-4 w-4 text-cyan-300" />
                  Manage
                </Link>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
