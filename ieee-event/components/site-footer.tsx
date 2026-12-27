"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CircuitIcon } from "@/components/icons";

export function SiteFooter() {
  const [healthy, setHealthy] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => {
        if (active) setHealthy(res.ok);
      })
      .catch(() => {
        if (active) setHealthy(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer className="mt-16 border-t border-slate-800/70 bg-[#04070e]/90">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="space-y-2.5">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                <CircuitIcon className="h-4 w-4" />
              </span>
              <span className="font-bold tracking-tight">Circuit Quest</span>
            </Link>
            <p className="max-w-sm text-sm text-slate-400">
              Real-time IEEE team competition arena powered by Next.js, Supabase
              Realtime, and server-side grading.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-400">
            <Link href="/events" className="transition hover:text-cyan-300">
              Events Hub
            </Link>
            <Link href="/leaderboard" className="transition hover:text-cyan-300">
              Live Board
            </Link>
            <Link href="/login" className="transition hover:text-cyan-300">
              Participant Login
            </Link>
            <Link href="/admin" className="transition hover:text-cyan-300">
              Organiser Console
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-slate-800/60 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>Built for IEEE student chapters &amp; engineering competitions.</p>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1 font-mono text-[11px]">
            <span
              className={`h-2 w-2 rounded-full ${
                healthy === null
                  ? "animate-pulse bg-slate-400"
                  : healthy
                    ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
                    : "bg-rose-400"
              }`}
            />
            <span className="text-slate-300">
              {healthy === null
                ? "Checking systems..."
                : healthy
                  ? "All systems operational"
                  : "API degraded"}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
