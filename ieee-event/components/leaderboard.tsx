"use client";

import { useEffect, useState } from "react";

type Row = { team_name: string; points: number; solved: number };

export function Leaderboard({ eventId }: { eventId: string }) {
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    async function load() {
      try {
        if (!document.hidden) {  // do nothing while the tab is in background
          const res = await fetch(`/api/events/${eventId}/leaderboard`);
          if (res.ok && !stopped) setRows(await res.json());
        }
      } catch {
        // Network problem: keep the old table and try again later.
      }
      // Next call only after this one finished: 15 to 20 seconds later.
      if (!stopped) timer = setTimeout(load, 15000 + Math.random() * 5000);
    }
    load();
    return () => { stopped = true; clearTimeout(timer); };
  }, [eventId]);

  return (
    <table className="w-full text-left">
      <thead><tr><th>Team</th><th>Solved</th><th>Points</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.team_name}>
            <td>{r.team_name}</td><td>{r.solved}</td><td>{r.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
