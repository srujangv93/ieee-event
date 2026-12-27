import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { CircuitHeroBg } from "@/components/circuit-hero-bg";
import { FaqAccordion } from "@/components/faq-accordion";
import { StatusBadge } from "@/components/status-badge";
import { CountdownTimer } from "@/components/countdown-timer";
import {
  ActivityIcon,
  ArrowRightIcon,
  ClockIcon,
  LockIcon,
  RadioIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TerminalIcon,
  TrophyIcon,
  UsersIcon,
  ZapIcon,
} from "@/components/icons";

type PublicEventSummary = {
  id: string;
  slug: string;
  title: string;
  status: string;
  ends_at: string | null;
  teamCount: number;
  questionCount: number;
  submissionCount: number;
};

async function loadLandingData(): Promise<{
  events: PublicEventSummary[];
  totals: { events: number; live: number; teams: number; questions: number; submissions: number };
}> {
  await connection();
  try {
    const { data: events, error } = await supabaseAdmin
      .from("events")
      .select("id, slug, title, status, ends_at")
      .neq("status", "draft")
      .order("title");

    if (error || !events) {
      return {
        events: [],
        totals: { events: 0, live: 0, teams: 0, questions: 0, submissions: 0 },
      };
    }

    const headCount = { count: "exact" as const, head: true };
    const enriched = await Promise.all(
      events.map(async (e) => {
        const [teams, questions, subs] = await Promise.all([
          supabaseAdmin.from("teams").select("*", headCount).eq("event_id", e.id),
          supabaseAdmin.from("questions").select("*", headCount).eq("event_id", e.id),
          supabaseAdmin.from("submissions").select("*", headCount).eq("event_id", e.id),
        ]);
        return {
          ...e,
          teamCount: teams.count ?? 0,
          questionCount: questions.count ?? 0,
          submissionCount: subs.count ?? 0,
        };
      }),
    );

    return {
      events: enriched,
      totals: {
        events: enriched.length,
        live: enriched.filter((e) => e.status === "live").length,
        teams: enriched.reduce((sum, e) => sum + e.teamCount, 0),
        questions: enriched.reduce((sum, e) => sum + e.questionCount, 0),
        submissions: enriched.reduce((sum, e) => sum + e.submissionCount, 0),
      },
    };
  } catch {
    return {
      events: [],
      totals: { events: 0, live: 0, teams: 0, questions: 0, submissions: 0 },
    };
  }
}

export default function Home() {
  return (
    <main className="relative">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-slate-800/60 pb-20 pt-16 sm:pb-28 sm:pt-24">
        <CircuitHeroBg />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Suspense
              fallback={
                <div className="mx-auto mb-6 inline-flex h-8 w-52 animate-pulse rounded-full bg-slate-800/70" />
              }
            >
              <LiveHeroPill />
            </Suspense>

            <h1 className="text-balance text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
              Decode Circuits.{" "}
              <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                Outthink Every Team.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-balance text-base leading-relaxed text-slate-300 sm:text-lg">
              The official real-time competition platform for IEEE events. Collaborate
              with your team, lock in answers under pressure, watch live status
              broadcasts, and climb the auditorium leaderboard in real time.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link href="/login" className="btn-primary !px-6 !py-3 !text-base">
                <ZapIcon className="h-4 w-4" />
                Enter Arena
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link href="/leaderboard" className="btn-secondary !px-6 !py-3 !text-base">
                <TrophyIcon className="h-4 w-4 text-amber-400" />
                Live Leaderboard
              </Link>
              <Link href="/events" className="btn-secondary !px-5 !py-3 !text-base">
                Browse Events
              </Link>
            </div>
          </div>

          {/* Live Telemetry Strip */}
          <Suspense
            fallback={
              <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-24 rounded-2xl" />
                ))}
              </div>
            }
          >
            <TelemetryAndEvents />
          </Suspense>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            Competition Flow
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Built for high-stakes live rounds
          </h2>
          <p className="mt-3 text-slate-400">
            From check-in to final podium, every step is synchronized across the room.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Sign In & Auto Check-In",
              desc: "Use the credentials issued by your IEEE chapter. Opening your event automatically checks you in and links you to your team.",
              icon: UsersIcon,
              accent: "from-sky-500/20 to-cyan-500/5 text-sky-300 border-sky-400/25",
            },
            {
              step: "02",
              title: "Solve & Lock Team Answers",
              desc: "Tackle timed circuit, logic, and engineering challenges. Answers are graded atomically inside Postgres—one locked attempt per team.",
              icon: LockIcon,
              accent: "from-cyan-500/20 to-teal-500/5 text-cyan-300 border-cyan-400/25",
            },
            {
              step: "03",
              title: "Climb the Live Leaderboard",
              desc: "Track points, solved counts, and tie-break times with instant standings updates and a dedicated big-screen projector mode.",
              icon: TrophyIcon,
              accent: "from-amber-500/20 to-orange-500/5 text-amber-300 border-amber-400/25",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="glass-card group relative overflow-hidden rounded-2xl p-6 transition hover:-translate-y-1 hover:border-cyan-400/35"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border bg-gradient-to-br ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-2xl font-bold text-slate-700 transition group-hover:text-cyan-400/50">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FEATURES BENTO */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Engineered for scale &amp; fairness
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-400">
            Zero leaks, zero duplicate submissions, and millisecond-fast live broadcasts
            across hundreds of concurrent participants.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: RadioIcon,
              title: "Realtime Status Broadcasts",
              desc: "Start, pause, extend timers, or end rounds once—every connected participant browser reacts instantly over Supabase Realtime.",
              color: "text-emerald-300",
            },
            {
              icon: ShieldCheckIcon,
              title: "Private Answer Vault",
              desc: "Answer keys stay locked inside a non-exposed private Postgres schema. Clients can never inspect or leak solutions.",
              color: "text-cyan-300",
            },
            {
              icon: ActivityIcon,
              title: "Atomic Race Protection",
              desc: "Database row locks and unique team constraints eliminate double submissions even when teammates press Submit together.",
              color: "text-sky-300",
            },
            {
              icon: ClockIcon,
              title: "Live Countdown Sync",
              desc: "Server-authoritative round deadlines with dynamic warning states and instant +5/+15/+30 min organiser extensions.",
              color: "text-amber-300",
            },
            {
              icon: TerminalIcon,
              title: "Full Organiser Console",
              desc: "Create events, manage questions, import teams via CSV, inspect submissions, override points, and export final results.",
              color: "text-purple-300",
            },
            {
              icon: SparklesIcon,
              title: "Venue Projector Mode",
              desc: "Launch a full-screen, auditorium-ready podium and live standings board with jittered CDN-cached refreshes.",
              color: "text-rose-300",
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="glass-card rounded-2xl p-5 transition hover:border-slate-600/80"
              >
                <Icon className={`h-5 w-5 ${f.color}`} />
                <h3 className="mt-3.5 text-base font-semibold text-white">
                  {f.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <div className="mb-8 text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            FAQ
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
            Frequently asked questions
          </h2>
        </div>
        <FaqAccordion />
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
        <div className="glass-card-strong glow-cyan relative overflow-hidden rounded-3xl px-6 py-12 text-center sm:px-12">
          <div className="circuit-grid pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to take the floor?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
              Log in with your team account to unlock your live challenges, track
              teammates, and fight for the #1 spot on the podium.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/login" className="btn-primary !px-6 !py-3">
                Participant Login
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link href="/leaderboard" className="btn-secondary !px-6 !py-3">
                View Live Board
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

async function LiveHeroPill() {
  const { totals } = await loadLandingData();
  const hasLive = totals.live > 0;
  return (
    <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-cyan-400/25 bg-slate-900/75 px-4 py-1.5 text-xs font-medium text-slate-200 shadow-lg backdrop-blur">
      <span className="relative flex h-2 w-2">
        {hasLive && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            hasLive ? "bg-emerald-400" : "bg-cyan-400"
          }`}
        />
      </span>
      <span className="font-mono uppercase tracking-wider text-cyan-300">
        {hasLive
          ? `${totals.live} Live Event${totals.live > 1 ? "s" : ""} Running Now`
          : "IEEE Live Competition Arena"}
      </span>
    </div>
  );
}

async function TelemetryAndEvents() {
  const { events, totals } = await loadLandingData();

  return (
    <>
      <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Published Events", value: totals.events, accent: "text-sky-300" },
          { label: "Registered Teams", value: totals.teams, accent: "text-cyan-300" },
          { label: "Active Challenges", value: totals.questions, accent: "text-emerald-300" },
          { label: "Submissions Logged", value: totals.submissions, accent: "text-amber-300" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="glass-card rounded-2xl px-4 py-5 text-center"
          >
            <p className={`font-mono text-3xl font-bold tabular-nums ${stat.accent}`}>
              {stat.value}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-400">{stat.label}</p>
          </div>
        ))}
      </div>

      {events.length > 0 && (
        <div className="mx-auto mt-14 max-w-5xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Active &amp; Recent Events
            </h2>
            <Link
              href="/events"
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 transition hover:text-cyan-300"
            >
              Open Events Hub
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {events.slice(0, 4).map((ev) => (
              <div
                key={ev.id}
                className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-5 transition hover:border-cyan-400/35"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-white">{ev.title}</h3>
                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                      /{ev.slug}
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

                <div className="flex items-center gap-2.5 pt-1">
                  <Link
                    href={`/events/${ev.slug}`}
                    className="btn-primary flex-1 !py-2 !text-xs"
                  >
                    Enter Arena
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/events/${ev.slug}/leaderboard`}
                    className="btn-secondary !px-3.5 !py-2 !text-xs"
                  >
                    <TrophyIcon className="h-3.5 w-3.5 text-amber-400" />
                    Board
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
