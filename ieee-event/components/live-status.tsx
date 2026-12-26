"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LiveStatus({ eventId, initialStatus }: {
  eventId: string;
  initialStatus: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let closed = false; // "npm run dev" runs every effect twice

    const channel = supabase
      .channel(`event:${eventId}`, { config: { private: true } })
      .on("broadcast", { event: "status" }, ({ payload }) => {
        setStatus(payload.status); // instant, no request needed
        // Spread the page refreshes over 5 seconds so that
        // 1,000 browsers do not all hit the server together.
        clearTimeout(timer);
        timer = setTimeout(() => router.refresh(), Math.random() * 5000);
      });

    supabase.realtime.setAuth().then(() => {
      if (!closed) channel.subscribe((s) => setOnline(s === "SUBSCRIBED"));
    });

    return () => {               // cleanup: runs when the page closes
      closed = true;
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [eventId, router]);

  return (
    <p>
      Status: <strong>{status}</strong>
      {!online && <span className="text-amber-700"> (reconnecting...)</span>}
    </p>
  );
}
