import Link from "next/link";
import { Suspense } from "react";
import { CircuitIcon } from "@/components/icons";
import { HeaderUserNav } from "@/components/header-user-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#050811]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-slate-100 transition hover:text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/35 bg-gradient-to-br from-sky-600/30 to-cyan-500/20 text-cyan-300 shadow-[0_0_20px_-6px_rgba(34,211,238,0.65)] transition group-hover:scale-105">
              <CircuitIcon className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-bold tracking-tight text-white">
                Circuit Quest
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-400/90">
                IEEE Event Platform
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 md:flex"
          >
            <Link
              href="/events"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/70 hover:text-white"
            >
              Events
            </Link>
            <Link
              href="/leaderboard"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/70 hover:text-white"
            >
              Live Board
            </Link>
            <Link
              href="/#how-it-works"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/70 hover:text-white"
            >
              How It Works
            </Link>
            <Link
              href="/#faq"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/70 hover:text-white"
            >
              FAQ
            </Link>
          </nav>
        </div>

        <Suspense
          fallback={
            <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-800/60" />
          }
        >
          <HeaderUserNav />
        </Suspense>
      </div>
    </header>
  );
}
