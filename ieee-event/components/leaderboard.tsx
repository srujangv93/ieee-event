"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshIcon, SearchIcon, TrophyIcon } from "@/components/icons";

export type LeaderboardRow = {
  team_name: string;
  points: number;
  solved: number;
};

export function Leaderboard({
  eventId,
  highlightTeam,
  compact = false,
}: {
  eventId: string;
  highlightTeam?: string;
  compact?: boolean;
}) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [query, setQuery] = useState("");

  const fetchBoard = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const res = await fetch(`/api/events/${eventId}/leaderboard`);
        if (res.ok) {
          const data = (await res.json()) as LeaderboardRow[];
          setRows(Array.isArray(data) ? data : []);
          setError(false);
          setLastUpdated(new Date());
        } else {
          setError(true);
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
        if (manual) setRefreshing(false);
      }
    },
    [eventId],
  );

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    async function loop() {
      if (!document.hidden) {
        await fetchBoard(false);
      }
      if (!stopped) {
        timer = setTimeout(loop, 15000 + Math.random() * 5000);
      }
    }
    loop();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [fetchBoard]);

  const maxPoints = useMemo(
    () => Math.max(1, ...rows.map((r) => Number(r.points) || 0)),
    [rows],
  );

  const ranked = useMemo(
    () =>
      rows.map((r, i) => ({
        ...r,
        rank: i + 1,
      })),
    [rows],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ranked;
    return ranked.filter((r) => r.team_name.toLowerCase().includes(q));
  }, [ranked, query]);

  const myRank = useMemo(
    () =>
      highlightTeam
        ? ranked.find((r) => r.team_name === highlightTeam) ?? null
        : null,
    [ranked, highlightTeam],
  );

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrophyIcon className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Live Standings
          </h2>
        </div>
        <button
          type="button"
          onClick={() => fetchBoard(true)}
          disabled={refreshing}
          aria-label="Refresh leaderboard"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-1 text-[11px] text-slate-400 transition hover:border-cyan-400/35 hover:text-cyan-200 disabled:opacity-50"
        >
          <RefreshIcon className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
          {lastUpdated
            ? lastUpdated.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })
            : "Refresh"}
        </button>
      </div>

      {myRank && (
        <div className="flex items-center justify-between rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs">
          <span className="font-medium text-cyan-200">
            Your team rank:{" "}
            <strong className="font-mono text-white">#{myRank.rank}</strong>
          </span>
          <span className="font-mono font-semibold text-amber-300">
            {myRank.points} pts · {myRank.solved} solved
          </span>
        </div>
      )}

      {!compact && rows.length > 5 && (
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search team name..."
            className="input-field !py-2 !pl-9 !text-xs"
          />
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-10 rounded-xl" />
          ))}
        </div>
      ) : error && rows.length === 0 ? (
        <p className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-4 text-center text-xs text-rose-200">
          Couldn&apos;t load standings. Will retry automatically.
        </p>
      ) : filtered.length === 0 ? (
        <p className="rounded-xl border border-slate-800/80 bg-slate-900/40 px-3 py-6 text-center text-xs text-slate-400">
          {query ? "No matching teams found." : "No teams on the board yet."}
        </p>
      ) : (
        <ul className="space-y-1.5">
          {filtered.slice(0, compact ? 10 : 50).map((r) => {
            const isMine = highlightTeam && r.team_name === highlightTeam;
            const pct = Math.max(4, Math.round((Number(r.points) / maxPoints) * 100));
            const rankStyle =
              r.rank === 1
                ? "border-amber-400/45 bg-amber-500/15 text-amber-300"
                : r.rank === 2
                  ? "border-slate-300/35 bg-slate-300/10 text-slate-200"
                  : r.rank === 3
                    ? "border-orange-400/35 bg-orange-500/12 text-orange-300"
                    : "border-slate-800 bg-slate-900 text-slate-400";

            return (
              <li
                key={r.team_name}
                className={`relative overflow-hidden rounded-xl border px-3 py-2.5 transition ${
                  isMine
                    ? "border-cyan-400/45 bg-cyan-500/12"
                    : "border-slate-800/80 bg-slate-900/55 hover:border-slate-700"
                }`}
              >
                <div
                  className={`pointer-events-none absolute inset-y-0 left-0 opacity-10 transition-all duration-700 ${
                    r.rank === 1
                      ? "bg-amber-400"
                      : isMine
                        ? "bg-cyan-400"
                        : "bg-sky-400"
                  }`}
                  style={{ width: `${Number(r.points) > 0 ? pct : 0}%` }}
                />
                <div className="relative flex items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] font-bold ${rankStyle}`}
                    >
                      {r.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {r.team_name}
                        {isMine && (
                          <span className="ml-1.5 font-mono text-[10px] text-cyan-300">
                            YOU
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {r.solved} solved
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-white">
                    {r.points}
                    <span className="ml-0.5 text-[10px] font-normal text-slate-400">
                      pts
                    </span>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
