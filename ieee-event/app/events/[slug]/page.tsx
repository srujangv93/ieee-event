import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LiveStatus } from "@/components/live-status";
import { Leaderboard } from "@/components/leaderboard";
import { QuestionForm } from "@/components/question-form";

type Props = { params: Promise<{ slug: string }> };

// The outer page is sent immediately. The part that needs the user's
// cookies and the database is streamed in when it is ready.
export default function EventPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading event...</p>}>
      <EventContent params={params} />
    </Suspense>
  );
}

async function EventContent({ params }: Props) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: event, error } = await supabase
    .from("events")
    .select("id, title, status, ends_at")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error; // shows app/error.tsx
  if (!event) notFound();

  // Three independent queries, sent together instead of one by one.
  const [joined, questions, submissions] = await Promise.all([
    supabase.rpc("join_event", { p_event: event.id }),
    supabase.from("questions").select("id, position, prompt, points")
      .eq("event_id", event.id).order("position"),
    supabase.from("submissions").select("question_id")
      .eq("event_id", event.id),
  ]);
  const failed = joined.error ?? questions.error ?? submissions.error;
  if (failed) throw failed;

  if (joined.data === "not_registered") {
    return <main className="p-6">You are not registered for this event.</main>;
  }

  const done = new Set(submissions.data!.map((s) => s.question_id));

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">{event.title}</h1>
      <LiveStatus eventId={event.id} initialStatus={event.status} />
      {questions.data!.map((q) => (
        <QuestionForm key={q.id} question={q}
                      alreadyDone={done.has(q.id)} />
      ))}
      <Leaderboard eventId={event.id} />
    </main>
  );
}
