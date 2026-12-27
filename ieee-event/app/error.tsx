"use client";

import Link from "next/link";
import { AlertTriangleIcon, RefreshIcon } from "@/components/icons";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center px-4 py-16">
      <div className="glass-card-strong w-full rounded-3xl p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/12 text-rose-300">
          <AlertTriangleIcon className="h-6 w-6" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-white">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-400">
          Don&apos;t worry — any answers your team already submitted are safely stored
          in Supabase.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-[11px] text-slate-500">
            Error ref: {error.digest}
          </p>
        )}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            <RefreshIcon className="h-4 w-4" />
            Try again
          </button>
          <Link href="/" className="btn-secondary">
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
