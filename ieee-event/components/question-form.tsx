"use client";

import { useActionState } from "react";
import { submitAnswer, type SubmitState } from "@/app/events/[slug]/actions";

type Question = { id: string; position: number; prompt: string; points: number };

export function QuestionForm({ question, alreadyDone }: {
  question: Question;
  alreadyDone: boolean;
}) {
  const initial: SubmitState = alreadyDone
    ? { ok: true, message: "Your team has answered this question." }
    : null;
  const [state, action, pending] = useActionState(submitAnswer, initial);
  const locked = pending || state?.ok;

  return (
    <form action={action} className="rounded border p-4">
      <p className="font-medium">
        {question.position}. {question.prompt} ({question.points} points)
      </p>
      <input type="hidden" name="questionId" value={question.id} />
      <input name="answer" required maxLength={500} disabled={locked}
             aria-label="Your answer" className="my-2 w-full rounded border p-2" />
      <button disabled={locked}
              className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50">
        {pending ? "Submitting..." : "Submit"}
      </button>
      {state && (
        <p role="status" className={state.ok ? "text-green-700" : "text-red-700"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
