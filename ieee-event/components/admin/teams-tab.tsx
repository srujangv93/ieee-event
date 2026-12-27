"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addParticipant,
  bulkImportParticipants,
  createTeam,
  deleteTeam,
} from "@/app/admin/actions";
import type { AdminEventData, NotifyFn } from "@/components/admin-dashboard";
import { initials } from "@/lib/format";
import {
  CheckCircleIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
  UsersIcon,
} from "@/components/icons";

function parseCsvRows(raw: string) {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  const startIdx = lines[0].toLowerCase().includes("email") ? 1 : 0;
  return lines.slice(startIdx).map((line) => {
    const [fullName = "", email = "", password = "", teamName = ""] = line
      .split(",")
      .map((s) => s.trim().replace(/^"|"$/g, ""));
    return { fullName, email, password, teamName };
  });
}

export function TeamsTab({
  event,
  notify,
}: {
  event: AdminEventData;
  notify: NotifyFn;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [newTeamName, setNewTeamName] = useState("");

  // Single participant form
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [teamName, setTeamName] = useState(event.teams[0]?.name ?? "");

  // Bulk CSV import
  const [csvText, setCsvText] = useState("");
  const [importLog, setImportLog] = useState<
    Array<{ email: string; ok: boolean; reason?: string }> | null
  >(null);

  const [confirmDeleteTeam, setConfirmDeleteTeam] = useState<string | null>(null);

  const parsedCsv = useMemo(() => parseCsvRows(csvText), [csvText]);

  const filteredTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return event.teams;
    return event.teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.members.some((m) => m.fullName.toLowerCase().includes(q)),
    );
  }, [event.teams, search]);

  function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createTeam(event.id, newTeamName);
      notify(res.ok ? "ok" : "err", res.message);
      if (res.ok) {
        setNewTeamName("");
        router.refresh();
      }
    });
  }

  function handleAddParticipant(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await addParticipant({
        eventId: event.id,
        fullName,
        email,
        password,
        teamName,
      });
      notify(res.ok ? "ok" : "err", res.message);
      if (res.ok) {
        setFullName("");
        setEmail("");
        setPassword("");
        router.refresh();
      }
    });
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result ?? ""));
    reader.readAsText(file);
  }

  function handleBulkImport() {
    if (parsedCsv.length === 0) return;
    startTransition(async () => {
      const res = await bulkImportParticipants(event.id, parsedCsv);
      notify(res.ok ? "ok" : "err", res.message);
      if (res.results) setImportLog(res.results);
      if (res.ok) router.refresh();
    });
  }

  function handleDeleteTeam(teamId: string) {
    startTransition(async () => {
      const res = await deleteTeam(teamId);
      notify(res.ok ? "ok" : "err", res.message);
      if (res.ok) {
        setConfirmDeleteTeam(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Add Single Team & Participant */}
        <div className="space-y-5">
          <form onSubmit={handleCreateTeam} className="glass-card space-y-3 rounded-3xl p-5">
            <h2 className="text-sm font-bold text-white">Quick Create Team</h2>
            <div className="flex gap-2.5">
              <input
                required
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="e.g. Team Ampere"
                className="input-field flex-1"
              />
              <button type="submit" disabled={isPending} className="btn-primary !py-2">
                <PlusIcon className="h-4 w-4" />
                Add
              </button>
            </div>
          </form>

          <form
            onSubmit={handleAddParticipant}
            className="glass-card space-y-3.5 rounded-3xl p-5"
          >
            <h2 className="text-sm font-bold text-white">Add Single Participant</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name"
                className="input-field"
              />
              <input
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Team name (auto-created)"
                className="input-field"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="input-field"
              />
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="input-field"
              />
            </div>
            <button type="submit" disabled={isPending} className="btn-primary !py-2 !text-xs">
              <UsersIcon className="h-4 w-4" />
              {isPending ? "Adding..." : "Create Account & Assign"}
            </button>
          </form>
        </div>

        {/* Bulk CSV Import */}
        <div className="glass-card flex flex-col justify-between space-y-3.5 rounded-3xl p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white">Bulk CSV Import</h2>
                <p className="text-xs text-slate-400">
                  Columns:{" "}
                  <code className="font-mono text-cyan-300">
                    full_name,email,password,team_name
                  </code>
                </p>
              </div>
              <label className="btn-secondary !cursor-pointer !px-3 !py-1.5 !text-xs">
                <UploadIcon className="h-3.5 w-3.5 text-cyan-300" />
                Upload CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`full_name,email,password,team_name\nAsha Rao,asha@example.com,secret123,Team Ohm\nRohan Nair,rohan@example.com,secret456,Team Volt`}
              className="input-field font-mono !text-xs"
            />

            {parsedCsv.length > 0 && (
              <p className="text-xs text-cyan-300">
                Ready to import <strong>{parsedCsv.length}</strong> participant row
                {parsedCsv.length === 1 ? "" : "s"} (max 100 per batch).
              </p>
            )}

            {importLog && (
              <div className="max-h-32 space-y-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-[11px]">
                {importLog.map((r, i) => (
                  <p
                    key={`${r.email}-${i}`}
                    className={r.ok ? "text-emerald-300" : "text-rose-300"}
                  >
                    {r.ok ? "OK" : "SKIPPED"} · {r.email}
                    {r.reason ? ` — ${r.reason}` : ""}
                  </p>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={isPending || parsedCsv.length === 0}
            onClick={handleBulkImport}
            className="btn-primary w-full !py-2 !text-xs"
          >
            <UploadIcon className="h-4 w-4" />
            {isPending ? "Importing..." : `Import ${parsedCsv.length} Rows`}
          </button>
        </div>
      </div>

      {/* Teams List */}
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-base font-bold text-white">
            Registered Teams ({event.teams.length})
          </h2>
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team or member..."
              className="input-field !py-2 !pl-9 !text-sm"
            />
          </div>
        </div>

        {filteredTeams.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center text-sm text-slate-400">
            {search ? "No matching teams." : "No teams created yet."}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredTeams.map((team) => {
              const joined = team.members.filter((m) => m.joinedAt !== null).length;
              return (
                <div
                  key={team.id}
                  className="glass-card flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-white">
                          {team.name}
                        </h3>
                        <p className="font-mono text-[11px] text-slate-400">
                          {joined}/{team.members.length} checked in
                        </p>
                      </div>
                      {confirmDeleteTeam === team.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDeleteTeam(team.id)}
                            className="cursor-pointer rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTeam(null)}
                            className="cursor-pointer text-[11px] text-slate-400"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTeam(team.id)}
                          aria-label={`Delete team ${team.name}`}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <ul className="mt-3.5 space-y-1.5">
                      {team.members.length === 0 ? (
                        <li className="rounded-xl border border-dashed border-slate-700/80 px-3 py-2 text-xs text-slate-500">
                          No members assigned
                        </li>
                      ) : (
                        team.members.map((m) => (
                          <li
                            key={m.userId}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-900/60 px-2.5 py-1.5 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sky-500/20 font-mono text-[10px] font-bold text-cyan-200">
                                {initials(m.fullName)}
                              </span>
                              <span className="truncate text-slate-200">
                                {m.fullName}
                              </span>
                            </div>
                            {m.joinedAt ? (
                              <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-emerald-300">
                                <CheckCircleIcon className="h-3 w-3" />
                                Here
                              </span>
                            ) : (
                              <span className="shrink-0 text-[10px] text-slate-500">
                                Pending
                              </span>
                            )}
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
