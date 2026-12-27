"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/format";
import {
  ChevronDownIcon,
  LogOutIcon,
  ShieldCheckIcon,
  TrophyIcon,
  ZapIcon,
} from "@/components/icons";

export function UserMenuClient({
  fullName,
  email,
  role,
}: {
  fullName: string;
  email: string | null;
  role: "participant" | "admin";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2" ref={ref}>
      {role === "admin" && (
        <Link
          href="/admin"
          className="hidden items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 sm:inline-flex"
        >
          <ShieldCheckIcon className="h-3.5 w-3.5" />
          Admin
        </Link>
      )}

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/80 py-1.5 pl-1.5 pr-2.5 text-sm text-slate-100 transition hover:border-cyan-400/40 hover:bg-slate-800/80"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-cyan-400 text-xs font-bold text-slate-950">
            {initials(fullName)}
          </span>
          <span className="hidden max-w-[120px] truncate text-xs font-medium sm:inline">
            {fullName}
          </span>
          <ChevronDownIcon className="h-3.5 w-3.5 text-slate-400" />
        </button>

        {open && (
          <div
            role="menu"
            className="glass-card-strong absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl p-1.5"
          >
            <div className="border-b border-slate-800 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-white">
                  {fullName}
                </p>
                <span
                  className={
                    role === "admin"
                      ? "rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan-300"
                      : "rounded-full border border-slate-600/60 bg-slate-800 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-300"
                  }
                >
                  {role}
                </span>
              </div>
              {email && (
                <p className="mt-0.5 truncate text-xs text-slate-400">{email}</p>
              )}
            </div>

            <div className="py-1">
              <Link
                href="/events"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-800/80 hover:text-white"
              >
                <ZapIcon className="h-4 w-4 text-cyan-400" />
                Events Hub
              </Link>
              <Link
                href="/leaderboard"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-800/80 hover:text-white"
              >
                <TrophyIcon className="h-4 w-4 text-amber-400" />
                Live Leaderboard
              </Link>
              {role === "admin" && (
                <Link
                  href="/admin"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-cyan-300 transition hover:bg-cyan-500/15"
                >
                  <ShieldCheckIcon className="h-4 w-4" />
                  Admin Console
                </Link>
              )}
            </div>

            <div className="border-t border-slate-800 pt-1">
              <button
                type="button"
                role="menuitem"
                disabled={signingOut}
                onClick={handleSignOut}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-rose-300 transition hover:bg-rose-500/15 disabled:opacity-50"
              >
                <LogOutIcon className="h-4 w-4" />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
