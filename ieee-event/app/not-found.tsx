import Link from "next/link";
import { CircuitIcon, ArrowRightIcon } from "@/components/icons";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center px-4 py-16">
      <div className="glass-card-strong w-full rounded-3xl p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-300">
          <CircuitIcon className="h-6 w-6" />
        </span>
        <p className="mt-5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
          404 · Signal Lost
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white">Page not found</h1>
        <p className="mt-2 text-sm text-slate-400">
          The event or page you&apos;re looking for doesn&apos;t exist, or you may
          not have permission to view it.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link href="/events" className="btn-primary">
            Events Hub
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
          <Link href="/" className="btn-secondary">
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
