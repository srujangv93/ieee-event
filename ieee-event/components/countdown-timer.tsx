"use client";

import { useEffect, useState } from "react";
import { ClockIcon } from "@/components/icons";

function formatRemaining(ms: number): string {
  if (ms <= 0) return "00:00:00";
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (days > 0) return `${days}d ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

export function CountdownTimer({
  endsAt,
  status,
  compact = false,
}: {
  endsAt: string | null;
  status?: string;
  compact?: boolean;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!endsAt) return;
    const init = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(init);
      clearInterval(id);
    };
  }, [endsAt]);

  if (!endsAt) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400">
        <ClockIcon className="h-3.5 w-3.5 text-slate-500" />
        Open schedule
      </span>
    );
  }

  if (status === "ended") {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-rose-300">
        <ClockIcon className="h-3.5 w-3.5" />
        Event concluded
      </span>
    );
  }

  const target = new Date(endsAt).getTime();
  const remaining =
    now === null || Number.isNaN(target) ? null : Math.max(0, target - now);

  if (remaining === null) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400">
        <ClockIcon className="h-3.5 w-3.5" />
        --:--:--
      </span>
    );
  }

  const urgent = remaining > 0 && remaining <= 5 * 60 * 1000;
  const expired = remaining === 0;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border font-mono tabular-nums ${
        compact ? "px-2 py-0.5 text-xs" : "px-3 py-1.5 text-sm font-semibold"
      } ${
        expired
          ? "border-rose-400/35 bg-rose-500/12 text-rose-300"
          : urgent
            ? "animate-pulse border-amber-400/40 bg-amber-500/15 text-amber-300"
            : "border-cyan-400/25 bg-slate-900/80 text-cyan-200"
      }`}
    >
      <ClockIcon className={compact ? "h-3 w-3" : "h-4 w-4"} />
      {expired ? "Time up" : formatRemaining(remaining)}
    </span>
  );
}
