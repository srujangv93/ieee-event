"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteSubmission,
  overrideSubmissionPoints,
} from "@/app/admin/actions";
import type { AdminEventData, NotifyFn } from "@/components/admin-dashboard";
import { csvEscape, formatDateTime } from "@/lib/format";
import {
  CheckCircleIcon,
  DownloadIcon,
  SearchIcon,
  TrashIcon,
  XCircleIcon,
} from "@/components/icons";

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const csv = [
    headers.map(csvEscape).join(","),
    ...rows.map((r) => r.map(csvEscape).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function SubmissionsTab({
  event,
  notify,
}: {
  event: AdminEventData;
  notify: NotifyFn;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [outcome, setOutcome] = useState<"all" | "correct" | "incorrect">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [overrideVal, setOverrideVal] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return event.submissions.filter((s) => {
      if (outcome === "correct" && s.pointsAwarded <= 0) return false;
      if (outcome === "incorrect" && s.pointsAwarded > 0) return false;
      if (!q) return true;
      return (
        s.teamName.toLowerCase().includes(q) ||
        s.submittedByName.toLowerCase().includes(q) ||
        s.answer.toLowerCase().includes(q) ||
        `q${s.questionPosition}`.includes(q)
      );
    });
  }, [event.submissions, search, outcome]);

  function handleExportSubmissions() {
    downloadCsv(
      `${event.slug}-submissions.csv`,
      ["Question", "Team", "Submitted By", "Answer", "Points Awarded", "Timestamp"],
      event.submissions.map((s) => [
        `Q${s.questionPosition}`,
        s.teamName,
        s.submittedByName,
        s.answer,
        s.pointsAwarded,
        s.createdAt,
      ]),
    );
  }

  function handleExportLeaderboard() {
    const tally = new Map<string, { points: number; solved: number; last: number }>();
    for (const t of event.teams) {
      tally.set(t.name, { points: 0, solved: 0, last: Infinity });
    }
    for (const s of event.submissions) {
      const curr = tally.get(s.teamName) ?? { points: 0, solved: 0, last: Infinity };
      curr.points += s.pointsAwarded;
      if (s.pointsAwarded > 0) curr.solved += 1;
      const ts = new Date(s.createdAt).getTime();
      if (curr.last === Infinity || ts > curr.last) curr.last = ts;
      tally.set(s.teamName, curr);
    }
    const sorted = Array.from(tally.entries()).sort((a, b) => {
      if (b[1].points !== a[1].points) return b[1].points - a[1].points;
      return a[1].last - b[1].last;
    });
    downloadCsv(
      `${event.slug}-leaderboard.csv`,
      ["Rank", "Team", "Solved", "Points"],
      sorted.map(([team, stats], idx) => [idx + 1, team, stats.solved, stats.points]),
    );
  }

  function handleSaveOverride(id: string) {
    startTransition(async () => {
      const res = await overrideSubmissionPoints(id, Number(overrideVal));
      notify(res.ok ? "ok" : "err", res.message);
      if (res.ok) {
        setEditingId(null);
        router.refresh();
      }
    });
  }

  function handleReset(id: string) {
    startTransition(async () => {
      const res = await deleteSubmission(id);
      notify(res.ok ? "ok" : "err", res.message);
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="glass-card flex flex-col justify-between gap-3 rounded-2xl p-4 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team, user, answer, or Q#..."
              className="input-field !py-2 !pl-9 !text-sm"
            />
          </div>
          <select
            value={outcome}
            onChange={(e) => setOutcome(e.target.value as "all" | "correct" | "incorrect")}
            aria-label="Filter by outcome"
            className="input-field !w-auto !py-2 !text-sm"
          >
            <option value="all" className="bg-slate-900">
              All outcomes
            </option>
            <option value="correct" className="bg-slate-900">
              Correct only
            </option>
            <option value="incorrect" className="bg-slate-900">
              Incorrect (0 pts)
            </option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportLeaderboard}
            className="btn-secondary !py-2 !text-xs"
          >
            <DownloadIcon className="h-3.5 w-3.5 text-amber-300" />
            Leaderboard CSV
          </button>
          <button
            type="button"
            onClick={handleExportSubmissions}
            className="btn-secondary !py-2 !text-xs"
          >
            <DownloadIcon className="h-3.5 w-3.5 text-cyan-300" />
            Submissions CSV
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden rounded-3xl">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No submissions match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3.5">Q#</th>
                  <th className="px-4 py-3.5">Team</th>
                  <th className="px-4 py-3.5">Submitted By</th>
                  <th className="px-4 py-3.5">Answer</th>
                  <th className="px-4 py-3.5">Score</th>
                  <th className="px-4 py-3.5">Time</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((s) => {
                  const correct = s.pointsAwarded > 0;
                  const isEditing = editingId === s.id;
                  return (
                    <tr key={s.id} className="transition hover:bg-slate-800/35">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-cyan-300">
                        Q{s.questionPosition}
                      </td>
                      <td className="px-4 py-3 font-medium text-white">
                        {s.teamName}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        {s.submittedByName}
                      </td>
                      <td className="px-4 py-3">
                        <code className="rounded bg-slate-950/75 px-2 py-0.5 font-mono text-xs text-slate-100">
                          {s.answer}
                        </code>
                      </td>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              value={overrideVal}
                              onChange={(e) => setOverrideVal(e.target.value)}
                              className="input-field !w-20 !px-2 !py-1 font-mono !text-xs"
                            />
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleSaveOverride(s.id)}
                              className="cursor-pointer rounded-lg bg-cyan-600 px-2 py-1 text-[11px] font-semibold text-white"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="cursor-pointer text-[11px] text-slate-400"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            title="Click to override points"
                            onClick={() => {
                              setEditingId(s.id);
                              setOverrideVal(String(s.pointsAwarded));
                            }}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold transition hover:brightness-110 ${
                              correct
                                ? "border-emerald-400/35 bg-emerald-500/12 text-emerald-300"
                                : "border-rose-400/30 bg-rose-500/10 text-rose-300"
                            }`}
                          >
                            {correct ? (
                              <CheckCircleIcon className="h-3 w-3" />
                            ) : (
                              <XCircleIcon className="h-3 w-3" />
                            )}
                            {s.pointsAwarded} pts
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                        {formatDateTime(s.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleReset(s.id)}
                          title="Reset submission so team can answer again"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          <TrashIcon className="h-3 w-3" />
                          Reset
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
