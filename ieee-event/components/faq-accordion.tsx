"use client";

import { useState } from "react";
import { ChevronDownIcon } from "@/components/icons";

const ITEMS = [
  {
    q: "How do I get my participant login credentials?",
    a: "Organisers pre-register every team and send your email and password before the event begins. Simply sign in on the login page to jump straight into your assigned event arena.",
  },
  {
    q: "Can two teammates submit answers for the same question?",
    a: "Each team gets one locked submission per question. If two teammates hit Submit at the exact same moment, the database transaction guarantees only the first submission is recorded.",
  },
  {
    q: "Are answers case-sensitive?",
    a: "No. Answers are automatically trimmed of extra spaces and matched case-insensitively on the server inside Postgres so minor capitalization differences never cost your team points.",
  },
  {
    q: "How does the live leaderboard break ties?",
    a: "Teams are ranked first by total points awarded, and then by the earliest time they reached their score—so solving accurately and quickly gives you the edge.",
  },
  {
    q: "What happens if my internet disconnects or the organiser pauses?",
    a: "Every accepted answer is immediately saved to Supabase. When the organiser pauses or ends an event, all open browser tabs update automatically via Supabase Realtime without losing progress.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {ITEMS.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div
            key={item.q}
            className="glass-card overflow-hidden rounded-2xl transition hover:border-slate-700"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-sm font-semibold text-white sm:text-base">
                {item.q}
              </span>
              <ChevronDownIcon
                className={`h-4 w-4 shrink-0 text-cyan-400 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-slate-800/70 px-5 pb-4 pt-3 text-sm leading-relaxed text-slate-300">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
