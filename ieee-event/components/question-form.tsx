"use client";

import { useActionState, useState } from "react";
import { submitAnswer, type SubmitState } from "@/app/events/[slug]/actions";
import { formatRelativeTime } from "@/lib/format";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  LockIcon,
  SendIconFallback,
  XCircleIcon,
} from "@/components/question-icons";

export type ArenaQuestion = {
  id: string;
  position: number;
  prompt: string;
  points: number;
  submission: {
    answer: string;
    pointsAwarded: number;
    createdAt: string;
    submittedByName: string;
  } | null;
};

export function QuestionForm({
  question,
  eventLive,
  onSubmitted,
}: {
  question: ArenaQuestion;
  eventLive: boolean;
  onSubmitted?: (questionId: string, pointsAwarded: number) => void;
}) {
  const existing = question.submission;
  const initial: SubmitState = existing
    ? {
        ok: true,
        code: "already_submitted",
        answer: existing.answer,
        pointsAwarded: existing.pointsAwarded,
        createdAt: existing.createdAt,
        submittedByName: existing.submittedByName,
        message:
          existing.pointsAwarded > 0
            ? `Correct! +${existing.pointsAwarded} points awarded.`
            : "Answer locked — 0 points awarded.",
      }
    : null;

  const [answerDraft, setAnswerDraft] = useState("");
  const [state, action, pending] = useActionState(
    async (prev: SubmitState, formData: FormData) => {
      const next = await submitAnswer(prev, formData);
      if (next?.ok) {
        onSubmitted?.(question.id, next.pointsAwarded ?? 0);
        setAnswerDraft("");
      }
      return next;
    },
    initial,
  );

  const isDone = Boolean(state?.ok);
  const isCorrect =
    isDone && typeof state?.pointsAwarded === "number" && state.pointsAwarded > 0;
  const isIncorrect =
    isDone && typeof state?.pointsAwarded === "number" && state.pointsAwarded === 0;
  const locked = pending || isDone || !eventLive;

  return (
    <article
      id={`question-${question.position}`}
      className={`glass-card scroll-mt-24 rounded-2xl p-5 transition sm:p-6 ${
        isCorrect
          ? "border-emerald-400/35 bg-emerald-950/15"
          : isIncorrect
            ? "border-rose-400/30 bg-rose-950/10"
            : "hover:border-cyan-400/30"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 font-mono text-xs font-bold ${
              isCorrect
                ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                : isIncorrect
                  ? "border border-rose-400/40 bg-rose-500/15 text-rose-300"
                  : "border border-cyan-400/30 bg-cyan-500/10 text-cyan-300"
            }`}
          >
            Q{String(question.position).padStart(2, "0")}
          </span>
          <span className="rounded-full border border-slate-700/80 bg-slate-900/80 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-300">
            {question.points} pts
          </span>
        </div>

        {isDone ? (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              isCorrect
                ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                : "border-rose-400/35 bg-rose-500/15 text-rose-300"
            }`}
          >
            {isCorrect ? (
              <CheckCircleIcon className="h-3.5 w-3.5" />
            ) : (
              <XCircleIcon className="h-3.5 w-3.5" />
            )}
            {isCorrect ? `+${state?.pointsAwarded} pts` : "Locked · 0 pts"}
          </span>
        ) : !eventLive ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs text-slate-400">
            <LockIcon className="h-3 w-3" />
            Round locked
          </span>
        ) : (
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            1 attempt
          </span>
        )}
      </div>

      <h3 className="mt-4 text-base font-semibold leading-relaxed text-white sm:text-lg">
        {question.prompt}
      </h3>

      {isDone ? (
        <div
          role="status"
          className={`mt-4 rounded-xl border p-3.5 text-sm ${
            isCorrect
              ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-100"
              : "border-rose-400/25 bg-rose-500/10 text-rose-100"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">{state?.message}</p>
            {state?.createdAt && (
              <span className="font-mono text-[11px] opacity-75">
                {formatRelativeTime(state.createdAt)}
              </span>
            )}
          </div>
          {state?.answer && (
            <p className="mt-1.5 text-xs text-slate-300">
              Submitted answer:{" "}
              <code className="rounded bg-slate-950/70 px-1.5 py-0.5 font-mono text-white">
                {state.answer}
              </code>
              {state.submittedByName ? (
                <span className="text-slate-400"> · by {state.submittedByName}</span>
              ) : null}
            </p>
          )}
        </div>
      ) : (
        <form action={action} className="mt-4 space-y-2.5">
          <input type="hidden" name="questionId" value={question.id} />
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              name="answer"
              required
              maxLength={500}
              disabled={locked}
              value={answerDraft}
              onChange={(e) => setAnswerDraft(e.target.value)}
              aria-label={`Answer for question ${question.position}`}
              placeholder={
                eventLive
                  ? "Type your team's final answer..."
                  : "Event is not currently accepting answers"
              }
              className="input-field flex-1"
            />
            <button
              type="submit"
              disabled={locked || !answerDraft.trim()}
              className="btn-primary shrink-0 sm:min-w-[132px]"
            >
              {pending ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Locking...
                </>
              ) : (
                <>
                  <SendIconFallback className="h-4 w-4" />
                  Submit
                </>
              )}
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Case-insensitive · trimmed automatically</span>
            <span className="font-mono tabular-nums">{answerDraft.length}/500</span>
          </div>

          {state && !state.ok && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-200"
            >
              <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span>{state.message}</span>
            </div>
          )}
        </form>
      )}
    </article>
  );
}
