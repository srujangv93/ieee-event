"use client";

import { useMemo, useState } from "react";
import { QuestionForm, type ArenaQuestion } from "@/components/question-form";
import { CheckCircleIcon, SparklesIcon, ZapIcon } from "@/components/icons";

type FilterMode = "all" | "remaining" | "done";

export function QuestionArena({
  questions,
  eventLive,
}: {
  questions: ArenaQuestion[];
  eventLive: boolean;
}) {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [localResults, setLocalResults] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const q of questions) {
      if (q.submission) map[q.id] = q.submission.pointsAwarded;
    }
    return map;
  });

  const stats = useMemo(() => {
    const total = questions.length;
    let done = 0;
    let correct = 0;
    let points = 0;
    let maxPoints = 0;
    for (const q of questions) {
      maxPoints += q.points;
      if (q.id in localResults) {
        done += 1;
        points += localResults[q.id];
        if (localResults[q.id] > 0) correct += 1;
      }
    }
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, correct, points, maxPoints, pct };
  }, [questions, localResults]);

  const filtered = useMemo(() => {
    if (filter === "remaining") return questions.filter((q) => !(q.id in localResults));
    if (filter === "done") return questions.filter((q) => q.id in localResults);
    return questions;
  }, [questions, filter, localResults]);

  function handleSubmitted(questionId: string, pointsAwarded: number) {
    setLocalResults((prev) => ({ ...prev, [questionId]: pointsAwarded }));
  }

  return (
    <div className="space-y-5">
      {/* Progress & Navigator */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-400">
              Challenge Arena
            </p>
            <h2 className="mt-1 text-lg font-bold text-white">
              {stats.done} of {stats.total} answered
              <span className="ml-2 font-mono text-sm font-medium text-emerald-300">
                ({stats.correct} correct)
              </span>
            </h2>
          </div>
          <div className="text-right">
            <p className="font-mono text-2xl font-bold tabular-nums text-amber-300">
              {stats.points}
              <span className="text-sm font-normal text-slate-500">
                {" "}
                / {stats.maxPoints} pts
              </span>
            </p>
            <p className="text-[11px] text-slate-400">Team score so far</p>
          </div>
        </div>

        <div className="mt-3.5 h-2.5 overflow-hidden rounded-full bg-slate-800/90">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${stats.pct}%` }}
          />
        </div>

        {questions.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            {/* Quick-jump pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {questions.map((q) => {
                const answered = q.id in localResults;
                const correct = answered && localResults[q.id] > 0;
                return (
                  <a
                    key={q.id}
                    href={`#question-${q.position}`}
                    className={`inline-flex h-7 min-w-8 items-center justify-center rounded-lg border px-2 font-mono text-[11px] font-semibold transition ${
                      correct
                        ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                        : answered
                          ? "border-rose-400/35 bg-rose-500/12 text-rose-300 hover:bg-rose-500/20"
                          : "border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200"
                    }`}
                  >
                    Q{q.position}
                  </a>
                );
              })}
            </div>

            {/* Filter tabs */}
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/70 p-1 text-xs">
              {(
                [
                  ["all", "All"],
                  ["remaining", "Remaining"],
                  ["done", "Answered"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 font-medium transition ${
                    filter === key
                      ? "bg-cyan-500/20 text-cyan-200"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Completion celebration */}
      {stats.total > 0 && stats.done === stats.total && (
        <div className="glass-card flex items-center gap-3 rounded-2xl border-emerald-400/35 bg-emerald-500/10 p-4 text-sm text-emerald-100">
          <SparklesIcon className="h-5 w-5 shrink-0 text-emerald-300" />
          <div>
            <p className="font-semibold">All challenges submitted!</p>
            <p className="text-xs text-emerald-200/80">
              Your team answered every question in this round. Watch the live
              leaderboard to see where you finish.
            </p>
          </div>
        </div>
      )}

      {/* Question Cards */}
      {questions.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <ZapIcon className="mx-auto h-8 w-8 text-slate-600" />
          <h3 className="mt-3 text-base font-semibold text-white">
            No questions published yet
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            The organisers are preparing this round&apos;s challenges. Check back soon.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center">
          <CheckCircleIcon className="mx-auto h-7 w-7 text-emerald-400" />
          <p className="mt-2 text-sm text-slate-300">
            No questions match the &ldquo;{filter}&rdquo; filter.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="btn-secondary mt-3 !px-3.5 !py-1.5 !text-xs"
          >
            Show all questions
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((q) => (
            <QuestionForm
              key={q.id}
              question={q}
              eventLive={eventLive}
              onSubmitted={handleSubmitted}
            />
          ))}
        </div>
      )}
    </div>
  );
}
