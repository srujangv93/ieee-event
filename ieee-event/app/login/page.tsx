import { Suspense } from "react";
import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import {
  CircuitIcon,
  LockIcon,
  RadioIcon,
  ShieldCheckIcon,
  TrophyIcon,
} from "@/components/icons";

export const metadata = {
  title: "Participant Login",
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main className="relative mx-auto flex min-h-[calc(100vh-10rem)] max-w-6xl items-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid w-full items-stretch gap-8 lg:grid-cols-2">
        {/* Left showcase */}
        <section className="glass-card relative hidden flex-col justify-between overflow-hidden rounded-3xl p-8 lg:flex">
          <div className="circuit-grid pointer-events-none absolute inset-0 opacity-45" />
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />

          <div className="relative">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-300 shadow-[0_0_24px_-6px_rgba(34,211,238,0.55)]">
              <CircuitIcon className="h-6 w-6" />
            </span>
            <h1 className="mt-6 text-3xl font-bold tracking-tight text-white">
              Welcome to the Circuit Quest Arena
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Sign in with the team credentials provided by your event organisers
              to access live questions, collaborate with teammates, and track your
              real-time ranking.
            </p>
          </div>

          <div className="relative mt-8 space-y-3.5">
            {[
              {
                icon: RadioIcon,
                title: "Instant live event updates",
                desc: "Round starts, pauses, and extensions push straight to your screen.",
              },
              {
                icon: LockIcon,
                title: "Atomic team locking",
                desc: "One submission per team per question—fast, fair, and conflict-free.",
              },
              {
                icon: ShieldCheckIcon,
                title: "Protected server-side grading",
                desc: "Your score updates immediately without ever exposing answer keys.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/55 p-3.5"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/12 text-cyan-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-slate-400">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="relative mt-6 flex items-center justify-between border-t border-slate-800/70 pt-5 text-xs text-slate-400">
            <span>Just watching from the audience?</span>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-1.5 font-semibold text-cyan-300 transition hover:text-cyan-200"
            >
              <TrophyIcon className="h-3.5 w-3.5 text-amber-400" />
              Open Live Board
            </Link>
          </div>
        </section>

        {/* Right login card */}
        <section className="flex items-center justify-center">
          <div className="glass-card-strong w-full max-w-md rounded-3xl p-7 sm:p-8">
            <div className="mb-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-cyan-400">
                Secure Sign In
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                Participant &amp; Organiser Login
              </h2>
              <p className="mt-1.5 text-sm text-slate-400">
                Enter the email and password issued by your IEEE coordinator.
              </p>
            </div>

            <Suspense
              fallback={
                <div className="space-y-3">
                  <div className="skeleton h-11" />
                  <div className="skeleton h-11" />
                  <div className="skeleton h-11" />
                </div>
              }
            >
              <LoginFormLoader searchParams={searchParams} />
            </Suspense>

            <div className="mt-6 border-t border-slate-800/80 pt-5 text-center text-xs text-slate-500">
              Having trouble signing in? Contact your venue organiser to verify your
              account registration.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

async function LoginFormLoader({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <LoginForm nextPath={next} />;
}
