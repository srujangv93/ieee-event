"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createQuestion,
  deleteQuestion,
  updateQuestion,
} from "@/app/admin/actions";
import type {
  AdminEventData,
  AdminQuestion,
  NotifyFn,
} from "@/components/admin-dashboard";
import {
  AlertTriangleIcon,
  EditIcon,
  KeyIcon,
  PlusIcon,
  TrashIcon,
  XIcon,
} from "@/components/icons";

export function QuestionsTab({
  event,
  notify,
}: {
  event: AdminEventData;
  notify: NotifyFn;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const nextPos =
    event.questions.length > 0
      ? Math.max(...event.questions.map((q) => q.position)) + 1
      : 1;

  const [position, setPosition] = useState(String(nextPos));
  const [points, setPoints] = useState("10");
  const [prompt, setPrompt] = useState("");
  const [answerKey, setAnswerKey] = useState("");

  const [editing, setEditing] = useState<AdminQuestion | null>(null);
  const [editPos, setEditPos] = useState("");
  const [editPts, setEditPts] = useState("");
  const [editPrompt, setEditPrompt] = useState("");
  const [editKey, setEditKey] = useState("");

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function startEdit(q: AdminQuestion) {
    setEditing(q);
    setEditPos(String(q.position));
    setEditPts(String(q.points));
    setEditPrompt(q.prompt);
    setEditKey(q.answerKey);
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createQuestion({
        eventId: event.id,
        position: Number(position),
        prompt,
        points: Number(points),
        answerKey,
      });
      if (res.ok) {
        notify("ok", res.answerKeyNote ? `${res.message} ${res.answerKeyNote}` : res.message);
        setPosition(String(Number(position) + 1));
        setPrompt("");
        setAnswerKey("");
        router.refresh();
      } else {
        notify("err", res.message);
      }
    });
  }

  function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    startTransition(async () => {
      const res = await updateQuestion({
        questionId: editing.id,
        position: Number(editPos),
        prompt: editPrompt,
        points: Number(editPts),
        answerKey: editKey,
      });
      if (res.ok) {
        notify("ok", res.answerKeyNote ? `${res.message} ${res.answerKeyNote}` : res.message);
        setEditing(null);
        router.refresh();
      } else {
        notify("err", res.message);
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const res = await deleteQuestion(id);
      notify(res.ok ? "ok" : "err", res.message);
      if (res.ok) {
        setConfirmDeleteId(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-5">
      {!event.answerKeysSupported && (
        <div className="glass-card flex items-start gap-3 rounded-2xl border-amber-400/35 bg-amber-500/10 p-4 text-sm text-amber-100">
          <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div className="space-y-1">
            <p className="font-semibold">
              Optional migration needed to edit secret answer keys in-app
            </p>
            <p className="text-xs text-amber-200/80">
              Questions work immediately right now. To also read/write{" "}
              <code className="rounded bg-slate-950/70 px-1 font-mono">
                private.answer_keys
              </code>{" "}
              directly from this dashboard, push the new migration{" "}
              <code className="rounded bg-slate-950/70 px-1 font-mono">
                supabase/migrations/20261227000001_admin_rpc.sql
              </code>{" "}
              by running <code className="rounded bg-slate-950/70 px-1 font-mono">npm run db:push</code>.
            </p>
          </div>
        </div>
      )}

      {/* Add Question Form */}
      <form
        onSubmit={handleCreate}
        className="glass-card space-y-4 rounded-3xl p-6"
      >
        <div className="flex items-center gap-2">
          <PlusIcon className="h-4 w-4 text-cyan-400" />
          <h2 className="text-base font-bold text-white">Add Challenge Question</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-6">
          <div className="sm:col-span-1">
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Position #
            </label>
            <input
              type="number"
              min={1}
              required
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className="input-field font-mono"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Points
            </label>
            <input
              type="number"
              min={1}
              required
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              className="input-field font-mono"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Secret Answer Key (trimmed &amp; case-insensitive)
            </label>
            <input
              value={answerKey}
              onChange={(e) => setAnswerKey(e.target.value)}
              placeholder="e.g. ohm"
              className="input-field font-mono"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Question Prompt
          </label>
          <textarea
            required
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="What is the equivalent resistance of two 10-ohm resistors in parallel?"
            className="input-field"
          />
        </div>

        <button type="submit" disabled={isPending} className="btn-primary !py-2">
          <PlusIcon className="h-4 w-4" />
          {isPending ? "Saving..." : "Add Question"}
        </button>
      </form>

      {/* Existing Questions */}
      <div className="space-y-3">
        {event.questions.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center text-sm text-slate-400">
            No questions added to this event yet.
          </div>
        ) : (
          event.questions.map((q) => {
            const isEditing = editing?.id === q.id;
            return (
              <div
                key={q.id}
                className="glass-card rounded-2xl p-5"
              >
                {isEditing ? (
                  <form onSubmit={handleUpdate} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-cyan-300">
                        Editing Question #{q.position}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditing(null)}
                        className="cursor-pointer text-slate-400 hover:text-white"
                      >
                        <XIcon className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-6">
                      <input
                        type="number"
                        min={1}
                        required
                        value={editPos}
                        onChange={(e) => setEditPos(e.target.value)}
                        aria-label="Position"
                        className="input-field font-mono sm:col-span-1"
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        value={editPts}
                        onChange={(e) => setEditPts(e.target.value)}
                        aria-label="Points"
                        className="input-field font-mono sm:col-span-1"
                      />
                      <input
                        value={editKey}
                        onChange={(e) => setEditKey(e.target.value)}
                        placeholder="Answer key (optional update)"
                        aria-label="Answer key"
                        className="input-field font-mono sm:col-span-4"
                      />
                    </div>
                    <textarea
                      required
                      rows={2}
                      value={editPrompt}
                      onChange={(e) => setEditPrompt(e.target.value)}
                      className="input-field"
                    />
                    <div className="flex items-center gap-2">
                      <button type="submit" disabled={isPending} className="btn-primary !py-1.5 !text-xs">
                        Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(null)}
                        className="btn-secondary !py-1.5 !text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-300">
                          Q{String(q.position).padStart(2, "0")}
                        </span>
                        <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-mono text-xs text-amber-300">
                          {q.points} pts
                        </span>
                        {q.answerKey && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
                            <KeyIcon className="h-3 w-3" />
                            Key: {q.answerKey}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-white sm:text-base">
                        {q.prompt}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(q)}
                        className="btn-secondary !px-3 !py-1.5 !text-xs"
                      >
                        <EditIcon className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      {confirmDeleteId === q.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDelete(q.id)}
                            className="cursor-pointer rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer text-xs text-slate-400 hover:text-white"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(q.id)}
                          aria-label={`Delete question ${q.position}`}
                          className="cursor-pointer rounded-xl border border-rose-500/25 bg-rose-500/10 p-2 text-rose-300 transition hover:bg-rose-500/20"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
