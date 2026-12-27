"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createEvent,
  deleteEvent,
  setEventStatus,
  setEventTimer,
  updateEvent,
} from "@/app/admin/actions";
import { StatusBadge } from "@/components/status-badge";
import { CountdownTimer } from "@/components/countdown-timer";
import { QuestionsTab } from "@/components/admin/questions-tab";
import { TeamsTab } from "@/components/admin/teams-tab";
import { SubmissionsTab } from "@/components/admin/submissions-tab";
import { toDatetimeLocalValue } from "@/lib/format";
import {
  ActivityIcon,
  CheckCircleIcon,
  ClockIcon,
  KeyIcon,
  LayersIcon,
  MaximizeIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RefreshIcon,
  ShieldCheckIcon,
  SquareIcon,
  TrashIcon,
  TrophyIcon,
  UsersIcon,
  XCircleIcon,
} from "@/components/icons";

export type AdminMember = {
  userId: string;
  fullName: string;
  role: string;
  joinedAt: string | null;
};

export type AdminTeam = {
  id: string;
  name: string;
  members: AdminMember[];
};

export type AdminQuestion = {
  id: string;
  position: number;
  prompt: string;
  points: number;
  answerKey: string;
};

export type AdminSubmission = {
  id: string;
  questionId: string;
  questionPosition: number;
  teamId: string;
  teamName: string;
  submittedByName: string;
  answer: string;
  pointsAwarded: number;
  createdAt: string;
};

export type AdminEventData = {
  id: string;
  slug: string;
  title: string;
  status: string;
  ends_at: string | null;
  answerKeysSupported: boolean;
  teams: AdminTeam[];
  questions: AdminQuestion[];
  submissions: AdminSubmission[];
};

type Tab = "overview" | "questions" | "teams" | "submissions";

export type NotifyFn = (type: "ok" | "err", message: string) => void;

export function AdminDashboard({
  events,
  adminName,
}: {
  events: AdminEventData[];
  adminName: string;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string>(events[0]?.id ?? "");
  const [tab, setTab] = useState<Tab>("overview");
  const [toast, setToast] = useState<{ type: "ok" | "err"; message: string } | null>(
    null,
  );
  const [showCreate, setShowCreate] = useState(events.length === 0);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newStatus, setNewStatus] = useState<"draft" | "live">("draft");
  const [newEndsAt, setNewEndsAt] = useState("");
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState(false);
  const [isPending, startTransition] = useTransition();

  const active = useMemo(
    () => events.find((e) => e.id === selectedId) ?? events[0] ?? null,
    [events, selectedId],
  );

  const [editTitle, setEditTitle] = useState(active?.title ?? "");
  const [editSlug, setEditSlug] = useState(active?.slug ?? "");
  const [editEndsAt, setEditEndsAt] = useState(
    toDatetimeLocalValue(active?.ends_at),
  );

  const notify: NotifyFn = (type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 5500);
  };

  function selectEvent(ev: AdminEventData) {
    setSelectedId(ev.id);
    setEditTitle(ev.title);
    setEditSlug(ev.slug);
    setEditEndsAt(toDatetimeLocalValue(ev.ends_at));
    setConfirmDeleteEvent(false);
  }

  function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createEvent({
        title: newTitle,
        slug: newSlug || undefined,
        status: newStatus,
        endsAt: newEndsAt || undefined,
      });
      if (res.ok) {
        notify("ok", res.message);
        setNewTitle("");
        setNewSlug("");
        setNewEndsAt("");
        setShowCreate(false);
        if (res.eventId) setSelectedId(res.eventId);
        router.refresh();
      } else {
        notify("err", res.message);
      }
    });
  }

  function handleStatusChange(status: "draft" | "live" | "paused" | "ended") {
    if (!active) return;
    startTransition(async () => {
      const res = await setEventStatus(active.id, status);
      notify(res.ok ? "ok" : "err", res.message);
      if (res.ok) router.refresh();
    });
  }

  function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!active) return;
    startTransition(async () => {
      const res = await updateEvent({
        eventId: active.id,
        title: editTitle,
        slug: editSlug,
        endsAt: editEndsAt || null,
      });
      notify(res.ok ? "ok" : "err", res.message);
      if (res.ok) router.refresh();
    });
  }

  function handleQuickTimer(minutes: number | null) {
    if (!active) return;
    startTransition(async () => {
      let nextIso: string | null = null;
      if (minutes !== null) {
        const now = Date.now();
        const existingMs = active.ends_at ? new Date(active.ends_at).getTime() : 0;
        const baseMs = existingMs > now ? existingMs : now;
        nextIso = new Date(baseMs + minutes * 60 * 1000).toISOString();
      }
      const res = await setEventTimer(active.id, nextIso);
      if (res.ok) {
        setEditEndsAt(toDatetimeLocalValue(nextIso));
      }
      notify(res.ok ? "ok" : "err", res.message);
      if (res.ok) router.refresh();
    });
  }

  function handleDeleteEvent() {
    if (!active) return;
    startTransition(async () => {
      const res = await deleteEvent(active.id);
      notify(res.ok ? "ok" : "err", res.message);
      if (res.ok) {
        setConfirmDeleteEvent(false);
        const remaining = events.filter((e) => e.id !== active.id);
        setSelectedId(remaining[0]?.id ?? "");
        router.refresh();
      }
    });
  }

  const metrics = useMemo(() => {
    if (!active) {
      return { registered: 0, checkedIn: 0, attendancePct: 0, correct: 0, accuracyPct: 0 };
    }
    const allMembers = active.teams.flatMap((t) => t.members);
    const registered = allMembers.length;
    const checkedIn = allMembers.filter((m) => m.joinedAt !== null).length;
    const attendancePct =
      registered > 0 ? Math.round((checkedIn / registered) * 100) : 0;
    const correct = active.submissions.filter((s) => s.pointsAwarded > 0).length;
    const accuracyPct =
      active.submissions.length > 0
        ? Math.round((correct / active.submissions.length) * 100)
        : 0;
    return { registered, checkedIn, attendancePct, correct, accuracyPct };
  }, [active]);

  const questionAnalytics = useMemo(() => {
    if (!active) return [];
    const teamCount = Math.max(1, active.teams.length);
    return active.questions.map((q) => {
      const subs = active.submissions.filter((s) => s.questionId === q.id);
      const solved = subs.filter((s) => s.pointsAwarded > 0).length;
      return {
        ...q,
        attempts: subs.length,
        solved,
        solveRate: Math.round((solved / teamCount) * 100),
      };
    });
  }, [active]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="glass-card-strong relative overflow-hidden rounded-3xl p-6 sm:p-7">
        <div className="circuit-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
              <ShieldCheckIcon className="h-3.5 w-3.5" />
              Organiser Command Center
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Manage Events, Teams &amp; Live Rounds
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Signed in as <strong className="text-slate-200">{adminName}</strong> ·
              Every status &amp; timer update broadcasts live via Supabase Realtime.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => router.refresh()}
              disabled={isPending}
              className="btn-secondary !py-2 !text-xs"
            >
              <RefreshIcon className={`h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`} />
              Sync Data
            </button>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="btn-primary !py-2 !text-xs"
            >
              <PlusIcon className="h-4 w-4" />
              New Event
            </button>
          </div>
        </div>
      </section>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${
            toast.type === "ok"
              ? "border-emerald-400/35 bg-emerald-500/12 text-emerald-100"
              : "border-rose-400/35 bg-rose-500/12 text-rose-100"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-300" />
          ) : (
            <XCircleIcon className="h-4 w-4 shrink-0 text-rose-300" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="cursor-pointer text-xs opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Create Event Drawer */}
      {showCreate && (
        <form
          onSubmit={handleCreateEvent}
          className="glass-card space-y-4 rounded-3xl border-cyan-400/30 p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Create New Event</h2>
            {events.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="cursor-pointer text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Event Title
              </label>
              <input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="IEEE Logic Blitz"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                URL Slug (optional)
              </label>
              <input
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="ieee-logic-blitz"
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Initial Status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as "draft" | "live")}
                className="input-field"
              >
                <option value="draft" className="bg-slate-900">
                  Draft (hidden)
                </option>
                <option value="live" className="bg-slate-900">
                  Live (immediately open)
                </option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                End Time (optional)
              </label>
              <input
                type="datetime-local"
                value={newEndsAt}
                onChange={(e) => setNewEndsAt(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" disabled={isPending} className="btn-primary">
            <PlusIcon className="h-4 w-4" />
            {isPending ? "Creating..." : "Create Event"}
          </button>
        </form>
      )}

      {/* Event Switcher */}
      {events.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {events.map((ev) => {
            const isSelected = ev.id === active?.id;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => selectEvent(ev)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ${
                  isSelected
                    ? "border-cyan-400/50 bg-cyan-500/15 text-white shadow-[0_0_24px_-12px_rgba(34,211,238,0.8)]"
                    : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600 hover:text-white"
                }`}
              >
                <span>{ev.title}</span>
                <StatusBadge status={ev.status} size="xs" />
              </button>
            );
          })}
        </div>
      )}

      {!active ? (
        <div className="glass-card rounded-3xl p-12 text-center">
          <LayersIcon className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 text-base font-semibold text-white">No events yet</p>
          <p className="mt-1 text-sm text-slate-400">
            Create your first event above to start adding teams and questions.
          </p>
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="glass-card rounded-2xl p-4">
              <p className="text-xs font-medium text-slate-400">Teams</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
                {active.teams.length}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {metrics.registered} participants registered
              </p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <p className="text-xs font-medium text-slate-400">Attendance</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-300">
                {metrics.attendancePct}%
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {metrics.checkedIn} / {metrics.registered} checked in
              </p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <p className="text-xs font-medium text-slate-400">Questions</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-cyan-300">
                {active.questions.length}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {active.questions.reduce((s, q) => s + q.points, 0)} total points
              </p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <p className="text-xs font-medium text-slate-400">Submissions</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-300">
                {active.submissions.length}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {metrics.accuracyPct}% correct ({metrics.correct})
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-1.5">
            {(
              [
                { id: "overview", label: "Control & Analytics", icon: ActivityIcon },
                {
                  id: "questions",
                  label: `Questions (${active.questions.length})`,
                  icon: KeyIcon,
                },
                {
                  id: "teams",
                  label: `Teams & Import (${active.teams.length})`,
                  icon: UsersIcon,
                },
                {
                  id: "submissions",
                  label: `Submissions (${active.submissions.length})`,
                  icon: TrophyIcon,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                    tab === item.id
                      ? "bg-gradient-to-r from-sky-500/25 to-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/35"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {tab === "overview" && (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Live Control Card */}
              <div className="space-y-5 lg:col-span-7">
                <section className="glass-card space-y-5 rounded-3xl p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-white">
                        {active.title}
                      </h2>
                      <div className="mt-2 flex flex-wrap items-center gap-2.5">
                        <StatusBadge status={active.status} size="md" />
                        <CountdownTimer
                          endsAt={active.ends_at}
                          status={active.status}
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/events/${active.slug}`}
                        className="btn-secondary !px-3 !py-1.5 !text-xs"
                      >
                        Preview Arena
                      </Link>
                      <Link
                        href={`/leaderboard?event=${encodeURIComponent(active.slug)}`}
                        className="btn-secondary !px-3 !py-1.5 !text-xs"
                      >
                        <MaximizeIcon className="h-3.5 w-3.5 text-cyan-300" />
                        Projector
                      </Link>
                    </div>
                  </div>

                  {/* Status Controls */}
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Broadcast Event Status
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {(
                        [
                          { id: "draft", label: "Draft", icon: LayersIcon, style: "hover:border-slate-500" },
                          { id: "live", label: "Go Live", icon: PlayIcon, style: "hover:border-emerald-400/50 hover:text-emerald-200" },
                          { id: "paused", label: "Pause", icon: PauseIcon, style: "hover:border-amber-400/50 hover:text-amber-200" },
                          { id: "ended", label: "End Round", icon: SquareIcon, style: "hover:border-rose-400/50 hover:text-rose-200" },
                        ] as const
                      ).map((btn) => {
                        const Icon = btn.icon;
                        const activeBtn = active.status === btn.id;
                        return (
                          <button
                            key={btn.id}
                            type="button"
                            disabled={isPending || activeBtn}
                            onClick={() => handleStatusChange(btn.id)}
                            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition disabled:cursor-default ${
                              activeBtn
                                ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                                : `border-slate-700/80 bg-slate-900/70 text-slate-200 ${btn.style}`
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {btn.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Timer Controls */}
                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <ClockIcon className="h-3.5 w-3.5" />
                      Quick Round Timer Controls
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {[5, 15, 30, 60].map((m) => (
                        <button
                          key={m}
                          type="button"
                          disabled={isPending}
                          onClick={() => handleQuickTimer(m)}
                          className="btn-secondary !px-3 !py-1.5 !font-mono !text-xs"
                        >
                          +{m} min
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={isPending || !active.ends_at}
                        onClick={() => handleQuickTimer(null)}
                        className="btn-secondary !px-3 !py-1.5 !text-xs text-slate-300"
                      >
                        Clear Timer
                      </button>
                    </div>
                  </div>
                </section>

                {/* Edit Event Settings */}
                <form
                  onSubmit={handleSaveDetails}
                  className="glass-card space-y-4 rounded-3xl p-6"
                >
                  <h3 className="text-base font-bold text-white">Event Settings</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Title
                      </label>
                      <input
                        required
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Slug
                      </label>
                      <input
                        required
                        value={editSlug}
                        onChange={(e) => setEditSlug(e.target.value)}
                        className="input-field font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Exact End Time (local)
                    </label>
                    <input
                      type="datetime-local"
                      value={editEndsAt}
                      onChange={(e) => setEditEndsAt(e.target.value)}
                      className="input-field sm:max-w-xs"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
                    <button type="submit" disabled={isPending} className="btn-primary !py-2">
                      Save Settings
                    </button>

                    {!confirmDeleteEvent ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteEvent(true)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        Delete Event
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-rose-300">
                          Deletes all teams &amp; submissions!
                        </span>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={handleDeleteEvent}
                          className="cursor-pointer rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEvent(false)}
                          className="cursor-pointer text-xs text-slate-400 hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </form>
              </div>

              {/* Question Analytics */}
              <section className="glass-card rounded-3xl p-6 lg:col-span-5">
                <h3 className="text-base font-bold text-white">
                  Challenge Solve Rates
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Percentage of registered teams that answered each challenge correctly.
                </p>

                {questionAnalytics.length === 0 ? (
                  <p className="mt-6 rounded-2xl border border-dashed border-slate-700/80 p-6 text-center text-xs text-slate-400">
                    Add questions in the Questions tab to see live solve-rate metrics.
                  </p>
                ) : (
                  <ul className="mt-5 space-y-4">
                    {questionAnalytics.map((q) => (
                      <li key={q.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-medium text-slate-200">
                            <span className="mr-1.5 font-mono text-cyan-400">
                              Q{q.position}
                            </span>
                            {q.prompt}
                          </span>
                          <span className="shrink-0 font-mono text-emerald-300">
                            {q.solved}/{active.teams.length} ({q.solveRate}%)
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-800/90">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400 transition-all duration-500"
                            style={{ width: `${Math.min(100, q.solveRate)}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {q.attempts} attempt{q.attempts === 1 ? "" : "s"} ·{" "}
                          {q.points} pts
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {tab === "questions" && (
            <QuestionsTab event={active} notify={notify} />
          )}

          {tab === "teams" && <TeamsTab event={active} notify={notify} />}

          {tab === "submissions" && (
            <SubmissionsTab event={active} notify={notify} />
          )}
        </>
      )}
    </div>
  );
}
