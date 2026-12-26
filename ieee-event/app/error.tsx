"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="p-6">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p>Answers you already submitted are safe.</p>
      <button onClick={reset} className="mt-3 rounded border px-4 py-2">
        Try again
      </button>
    </main>
  );
}
