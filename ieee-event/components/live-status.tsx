"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/status-badge";
import { CountdownTimer } from "@/components/countdown-timer";
import { AlertTriangleIcon, PauseIcon, RadioIcon, TrophyIcon } from "@/components/icons";

export function LiveStatus({
  eventId,
  initialStatus,
  initialEndsAt,
  onStatusChange,
  showBanner = false,
}: {
  eventId: string;
  initialStatus: string;
  initialEndsAt: string | null;
  onStatusChange?: (status: string, endsAt: string | null) => void;
  showBanner?: boolean;
}) {
  const router = useRouter();
  const baseKey = `${initialStatus}|${initialEndsAt ?? ""}`;
  const [liveOverride, setLiveOverride] = useState<{
    baseKey: string;
    status: string;
    endsAt: string | null;
  } | null>(null);
  const [online, setOnline] = useState(false);

  const status =
    liveOverride && liveOverride.baseKey === baseKey
      ? liveOverride.status
      : initialStatus;
  const endsAt =
    liveOverride && liveOverride.baseKey === baseKey
      ? liveOverride.endsAt
      : initialEndsAt;

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let closed = false;

    const channel = supabase
      .channel(`event:${eventId}`, { config: { private: true } })
      .on("broadcast", { event: "status" }, ({ payload }) => {
        const nextStatus =
          typeof payload?.status === "string" ? payload.status : initialStatus;
        const nextEndsAt =
          payload && "ends_at" in payload
            ? (payload.ends_at ?? null)
            : initialEndsAt;
        setLiveOverride({ baseKey, status: nextStatus, endsAt: nextEndsAt });
        onStatusChange?.(nextStatus, nextEndsAt);

        // Spread refreshes over 5s so hundreds of browsers don't spike the server together.
        clearTimeout(timer);
        timer = setTimeout(() => router.refresh(), Math.random() * 5000);
      });

    supabase.realtime.setAuth().then(() => {
      if (!closed) {
        channel.subscribe((s) => setOnline(s === "SUBSCRIBED"));
      }
    });

    return () => {
      closed = true;
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [eventId, baseKey, initialStatus, initialEndsAt, onStatusChange, router]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <StatusBadge status={status} size="md" />
        <CountdownTimer endsAt={endsAt} status={status} />
        <span
          title={online ? "Connected to Realtime" : "Reconnecting to Realtime"}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] ${
            online
              ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
              : "border-amber-400/25 bg-amber-500/10 text-amber-300"
          }`}
        >
          <RadioIcon className={`h-3 w-3 ${online ? "" : "animate-pulse"}`} />
          {online ? "Synced" : "Connecting..."}
        </span>
      </div>

      {showBanner && status === "paused" && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/12 px-4 py-3 text-sm text-amber-100">
          <PauseIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div>
            <p className="font-semibold">Event is currently paused</p>
            <p className="text-xs text-amber-200/80">
              Submissions are temporarily locked. This screen will resume automatically
              when the organisers restart the round.
            </p>
          </div>
        </div>
      )}

      {showBanner && status === "ended" && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-400/35 bg-rose-500/12 px-4 py-3 text-sm text-rose-100">
          <TrophyIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
          <div>
            <p className="font-semibold">This event has concluded</p>
            <p className="text-xs text-rose-200/80">
              All submissions are frozen. Review your team&apos;s locked answers below
              and check the final standings.
            </p>
          </div>
        </div>
      )}

      {showBanner && status === "draft" && (
        <div className="flex items-start gap-3 rounded-2xl border border-slate-600/50 bg-slate-800/50 px-4 py-3 text-sm text-slate-200">
          <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
          <div>
            <p className="font-semibold">Draft mode (Admin preview)</p>
            <p className="text-xs text-slate-400">
              Participants cannot see or submit to this event until you switch it to
              Live.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
