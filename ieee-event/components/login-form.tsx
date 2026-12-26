"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);

    const { error } = await createClient().auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });

    if (error) {
      setBusy(false);
      setError(
        error.status === 429
          ? "Many people are logging in. Please wait 30 seconds and retry."
          : "Email or password is incorrect.",
      );
      return;
    }
    router.push("/events/circuit-quest");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input name="email" type="email" required placeholder="Email"
             className="w-full rounded border p-2" />
      <input name="password" type="password" required placeholder="Password"
             className="w-full rounded border p-2" />
      <button disabled={busy}
              className="w-full rounded bg-blue-700 p-2 text-white disabled:opacity-50">
        {busy ? "Logging in..." : "Log in"}
      </button>
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </form>
  );
}
