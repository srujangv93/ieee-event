"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/status-badge";
import { CountdownTimer } from "@/components/countdown-timer";
import type { LeaderboardRow } from "@/components/leaderboard";
import {
  ArrowRightIcon,
  AwardIcon,
  MaximizeIcon,
  RefreshIcon,
  SearchIcon,
  TrophyIcon,
} from "@/components/icons";

export type PublicEventOption = {
  id: string;
  slug: string;
  title: string;
  status: string;
  ends_at: string | null;
};

export function ProjectorLeaderboard({
  events,
  activeEvent,
  basePath = "/leaderboard",
}: {
  events: PublicEventOption[];
  activeEvent: PublicEventOption;
  basePath?: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loadedEventId, setLoadedEventId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [query, setQuery] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const loading = loadedEventId !== activeEvent.id;

  const loadBoard = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const res = await fetch(`/api/events/${activeEvent.id}/leaderboard`);
        if (res.ok) {
          const data = (await res.json()) as LeaderboardRow[];
          setRows(Array.isArray(data) ? data : []);
          setLastUpdated(new Date());
        }
      } catch {
        // Keep existing standings during transient failures.
      } finally {
        setLoadedEventId(activeEvent.id);
        if (manual) setRefreshing(false);
      }
    },
    [activeEvent.id],
  );

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    async function loop() {
      if (!document.hidden) {
        await loadBoard(false);
      }
      if (!stopped) {
        timer = setTimeout(loop, 10000 + Math.random() * 4000);
      }
    }
    loop();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [loadBoard]);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  async function toggleFullscreen() {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      await document.exitFullscreen?.().catch(() => {});
    }
  }

  const maxPoints = useMemo(
    () => Math.max(1, ...rows.map((r) => Number(r.points) || 0)),
    [rows],
  );

  const podium = rows.slice(0, 3);
  const orderedPodium = [
    podium[1] ? { ...podium[1], rank: 2 } : null,
    podium[0] ? { ...podium[0], rank: 1 } : null,
    podium[2] ? { ...podium[2], rank: 3 } : null,
  ].filter(Boolean) as Array<LeaderboardRow & { rank: 1 | 2 | 3 }>;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const mapped = rows.map((r, i) => ({ ...r, rank: i + 1 }));
    if (!q) return mapped;
    return mapped.filter((r) => r.team_name.toLowerCase().includes(q));
  }, [rows, query]);

  return (
    <div className="space-y-8">
      {/* Header Control Bar */}
      <section className="glass-card-strong relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="circuit-grid pointer-events-none absolute inset-0 opacity-35" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/12 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                <TrophyIcon className="h-3.5 w-3.5" />
                Live Leaderboard
              </span>
              <StatusBadge status={activeEvent.status} size="md" />
              <CountdownTimer
                endsAt={activeEvent.ends_at}
                status={activeEvent.status}
              />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              {activeEvent.title}
            </h1>
            <p className="font-mono text-xs text-slate-400">
              {rows.length} ranked team{rows.length === 1 ? "" : "s"} · Auto-updates
              every ~12s
              {lastUpdated
                ? ` · Last synced ${lastUpdated.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {events.length > 1 && (
              <select
                aria-label="Select event"
                value={activeEvent.slug}
                onChange={(e) => {
                  const next = e.target.value;
                  router.push(`${basePath}?event=${encodeURIComponent(next)}`);
                }}
                className="input-field !w-auto !py-2 !text-sm"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.slug} className="bg-slate-900">
                    {ev.title}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => loadBoard(true)}
              disabled={refreshing}
              className="btn-secondary !py-2"
            >
              <RefreshIcon className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="btn-secondary !py-2"
            >
              <MaximizeIcon className="h-4 w-4 text-cyan-300" />
              {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            </button>

            <Link href={`/events/${activeEvent.slug}`} className="btn-primary !py-2">
              Open Arena
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Top 3 Podium */}
      {!loading && podium.length > 0 && (
        <section className="grid items-end gap-4 md:grid-cols-3">
          {orderedPodium.map((entry) => {
            const isFirst = entry.rank === 1;
            const isSecond = entry.rank === 2;
            const cardStyle = isFirst
              ? "border-amber-400/50 bg-gradient-to-b from-amber-500/20 via-amber-500/8 to-slate-950/90 md:min-h-[230px] shadow-[0_0_45px_-16px_rgba(251,191,36,0.6)]"
              : isSecond
                ? "border-slate-300/35 bg-gradient-to-b from-slate-300/15 via-slate-400/6 to-slate-950/90 md:min-h-[195px]"
                : "border-orange-400/35 bg-gradient-to-b from-orange-500/15 via-orange-500/6 to-slate-950/90 md:min-h-[180px]";

            const badgeColor = isFirst
              ? "text-amber-300 border-amber-400/50 bg-amber-500/20"
              : isSecond
                ? "text-slate-200 border-slate-300/40 bg-slate-300/15"
                : "text-orange-300 border-orange-400/40 bg-orange-500/15";

            return (
              <div
                key={entry.team_name}
                className={`glass-card flex flex-col items-center justify-center rounded-3xl border p-6 text-center transition hover:-translate-y-1 ${cardStyle}`}
              >
                <span
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border ${badgeColor}`}
                >
                  {isFirst ? (
                    <TrophyIcon className="h-6 w-6" />
                  ) : (
                    <AwardIcon className="h-6 w-6" />
                  )}
                </span>
                <p className="mt-3 font-mono text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
                  Rank #{entry.rank}
                </p>
                <h2 className="mt-1.5 max-w-full truncate text-2xl font-extrabold text-white">
                  {entry.team_name}
                </h2>
                <p
                  className={`mt-3 font-mono text-4xl font-black tabular-nums ${
                    isFirst ? "text-amber-300" : "text-white"
                  }`}
                >
                  {entry.points}
                  <span className="ml-1 text-sm font-medium text-slate-400">
                    pts
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {entry.solved} challenge{entry.solved === 1 ? "" : "s"} solved
                </p>
              </div>
            );
          })}
        </section>
      )}

      {/* Full Rankings Table */}
      <section className="glass-card overflow-hidden rounded-3xl">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-800/80 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <h2 className="text-base font-bold text-white">Full Rankings</h2>
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter teams..."
              className="input-field !py-2 !pl-9 !text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-14 rounded-2xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            {query ? "No teams match your search." : "No teams registered yet."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-800/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-3.5 sm:px-6">Rank</th>
                  <th className="px-4 py-3.5">Team</th>
                  <th className="hidden px-4 py-3.5 md:table-cell">Score Bar</th>
                  <th className="px-4 py-3.5 text-right">Solved</th>
                  <th className="px-5 py-3.5 text-right sm:px-6">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((row) => {
                  const pct =
                    Number(row.points) > 0
                      ? Math.max(4, Math.round((Number(row.points) / maxPoints) * 100))
                      : 0;
                  return (
                    <tr
                      key={row.team_name}
                      className="transition hover:bg-slate-800/35"
                    >
                      <td className="px-5 py-4 sm:px-6">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-sm font-bold ${
                            row.rank === 1
                              ? "border-amber-400/45 bg-amber-500/15 text-amber-300"
                              : row.rank === 2
                                ? "border-slate-300/35 bg-slate-300/10 text-slate-200"
                                : row.rank === 3
                                  ? "border-orange-400/35 bg-orange-500/12 text-orange-300"
                                  : "border-slate-800 bg-slate-900 text-slate-400"
                          }`}
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-base font-semibold text-white">
                          {row.team_name}
                        </span>
                      </td>
                      <td className="hidden w-64 px-4 py-4 md:table-cell">
                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-800/80">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${
                              row.rank === 1
                                ? "bg-gradient-to-r from-amber-500 to-yellow-300"
                                : "bg-gradient-to-r from-sky-500 to-cyan-400"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-sm text-slate-300 tabular-nums">
                        {row.solved}
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-lg font-extrabold text-cyan-200 tabular-nums sm:px-6">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
