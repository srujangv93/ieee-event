import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/auth";
import { LiveStatus } from "@/components/live-status";
import { Leaderboard } from "@/components/leaderboard";
import { QuestionArena } from "@/components/question-arena";
import { initials, isEventCurrentlyLive } from "@/lib/format";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  MaximizeIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@/components/icons";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return {
    title: slug
      .split("-")
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(" "),
  };
}

export default function EventPage({ params }: Props) {
  return (
    <Suspense fallback={<EventArenaSkeleton />}>
      <EventContent params={params} />
    </Suspense>
  );
}

function EventArenaSkeleton() {
  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="skeleton h-32 rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="skeleton h-28 rounded-2xl" />
          <div className="skeleton h-44 rounded-2xl" />
          <div className="skeleton h-44 rounded-2xl" />
        </div>
        <div className="space-y-4 lg:col-span-4">
          <div className="skeleton h-44 rounded-2xl" />
          <div className="skeleton h-72 rounded-2xl" />
        </div>
      </div>
    </main>
  );
}

async function EventContent({ params }: Props) {
  const { slug } = await params;
  const [supabase, user] = await Promise.all([createClient(), getSessionUser()]);

  const { data: event, error } = await supabase
    .from("events")
    .select("id, slug, title, status, ends_at")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!event) notFound();

  const [joined, questions, submissions, myMembership] = await Promise.all([
    supabase.rpc("join_event", { p_event: event.id }),
    supabase
      .from("questions")
      .select("id, position, prompt, points")
      .eq("event_id", event.id)
      .order("position"),
    supabase
      .from("submissions")
      .select("question_id, answer, points_awarded, created_at, submitted_by")
      .eq("event_id", event.id),
    user
      ? supabase
          .from("team_members")
          .select("team_id, teams(name)")
          .eq("event_id", event.id)
          .eq("user_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  const failed =
    joined.error ?? questions.error ?? submissions.error ?? myMembership.error;
  if (failed) throw failed;

  if (joined.data === "not_registered") {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center px-4 py-16">
        <div className="glass-card-strong w-full rounded-3xl p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/12 text-amber-300">
            <AlertTriangleIcon className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-white">Not registered</h1>
          <p className="mt-2 text-sm text-slate-400">
            Your account isn&apos;t assigned to a team in{" "}
            <strong className="text-white">{event.title}</strong>. Contact an event
            organiser if this is a mistake.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href={`/events/${event.slug}/leaderboard`} className="btn-primary">
              Watch Live Board
            </Link>
            <Link href="/events" className="btn-secondary">
              Back to Events
            </Link>
            {user?.role === "admin" && (
              <Link href="/admin" className="btn-secondary">
                <ShieldCheckIcon className="h-4 w-4 text-cyan-300" />
                Admin Console
              </Link>
            )}
          </div>
        </div>
      </main>
    );
  }

  const teamRel = myMembership.data?.teams as
    | { name: string }
    | { name: string }[]
    | null
    | undefined;
  const teamId = myMembership.data?.team_id ?? null;
  const teamName =
    (Array.isArray(teamRel) ? teamRel[0]?.name : teamRel?.name) ?? "Your Team";

  // After confirming membership above via RLS, read ONLY this user's own teammates' display names.
  let teammates: { userId: string; fullName: string; joinedAt: string | null }[] = [];
  const nameByUserId = new Map<string, string>();
  if (teamId) {
    const { data: members } = await supabase
      .from("team_members")
      .select("user_id, joined_at")
      .eq("event_id", event.id)
      .eq("team_id", teamId);

    const ids = (members ?? []).map((m) => m.user_id);
    if (ids.length > 0) {
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name")
        .in("id", ids);
      for (const p of profiles ?? []) {
        nameByUserId.set(p.id, p.full_name);
      }
    }

    teammates = (members ?? []).map((m) => ({
      userId: m.user_id,
      fullName: nameByUserId.get(m.user_id) ?? "Teammate",
      joinedAt: m.joined_at,
    }));
  }

  const subByQuestion = new Map(
    (submissions.data ?? []).map((s) => [s.question_id, s]),
  );

  const arenaQuestions = (questions.data ?? []).map((q) => {
    const s = subByQuestion.get(q.id);
    return {
      ...q,
      submission: s
        ? {
            answer: s.answer,
            pointsAwarded: s.points_awarded,
            createdAt: s.created_at,
            submittedByName: nameByUserId.get(s.submitted_by) ?? "Teammate",
          }
        : null,
    };
  });

  const eventLive = isEventCurrentlyLive(event.status, event.ends_at);

  const checkedInCount = teammates.filter((t) => t.joinedAt !== null).length;

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Event Header */}
      <section className="glass-card-strong relative overflow-hidden rounded-3xl p-6 sm:p-7">
        <div className="circuit-grid pointer-events-none absolute inset-0 opacity-35" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <Link href="/events" className="transition hover:text-cyan-300">
                Events
              </Link>
              <span>/</span>
              <span className="font-mono text-slate-300">{event.slug}</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              {event.title}
            </h1>
            <LiveStatus
              eventId={event.id}
              initialStatus={event.status}
              initialEndsAt={event.ends_at}
              showBanner
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/events/${event.slug}/leaderboard`}
              className="btn-secondary"
            >
              <MaximizeIcon className="h-4 w-4 text-cyan-300" />
              Projector Board
            </Link>
            {user?.role === "admin" && (
              <Link href="/admin" className="btn-secondary">
                <ShieldCheckIcon className="h-4 w-4 text-cyan-300" />
                Organiser
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Main Arena Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Questions */}
        <section className="lg:col-span-8">
          <QuestionArena questions={arenaQuestions} eventLive={eventLive} />
        </section>

        {/* Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Team Card */}
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UsersIcon className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Your Team
                </h2>
              </div>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                {checkedInCount}/{teammates.length} here
              </span>
            </div>

            <p className="mt-2.5 text-xl font-bold text-white">{teamName}</p>

            <ul className="mt-4 space-y-2">
              {teammates.map((m) => {
                const isMe = m.userId === user?.id;
                return (
                  <li
                    key={m.userId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-900/60 px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-sky-500/30 to-cyan-400/30 font-mono text-[10px] font-bold text-cyan-200">
                        {initials(m.fullName)}
                      </span>
                      <span className="truncate font-medium text-slate-200">
                        {m.fullName}
                        {isMe && (
                          <span className="ml-1.5 text-[10px] text-cyan-400">
                            (you)
                          </span>
                        )}
                      </span>
                    </div>
                    {m.joinedAt ? (
                      <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-slate-600" />
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Live Leaderboard */}
          <div className="glass-card rounded-2xl p-5">
            <Leaderboard
              eventId={event.id}
              highlightTeam={teamName}
              compact
            />
            <Link
              href={`/events/${event.slug}/leaderboard`}
              className="mt-4 flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 py-2 text-xs font-medium text-cyan-300 transition hover:border-cyan-400/35 hover:bg-slate-800/80"
            >
              Open Fullscreen Standings
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
