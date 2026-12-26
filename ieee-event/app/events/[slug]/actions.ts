"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const Input = z.object({
  questionId: z.uuid(),
  answer: z.string().trim().min(1).max(500),
});

const MESSAGES: Record<string, string> = {
  accepted: "Submitted. Your answer is locked.",
  already_submitted: "Your team has already answered this question.",
  event_not_live: "The event is not accepting answers right now.",
  not_registered: "You are not registered for this event.",
  not_signed_in: "Your session has expired. Please log in again.",
};

export type SubmitState = { ok: boolean; message: string } | null;

export async function submitAnswer(
  _previous: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
  const parsed = Input.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: "Write an answer of 1 to 500 characters." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_answer", {
    p_question: parsed.data.questionId,
    p_answer: parsed.data.answer,
  });

  if (error) {
    console.error("submit_answer failed", error.code, error.message);
    return { ok: false, message: "Not saved. Please press Submit again." };
  }
  return {
    ok: data === "accepted" || data === "already_submitted",
    message: MESSAGES[data] ?? "Something went wrong. Please try again.",
  };
}
