"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const Input = z.object({
  questionId: z.uuid(),
  answer: z.string().trim().min(1).max(500),
});

const MESSAGES: Record<string, string> = {
  accepted: "Answer locked in.",
  already_submitted: "Your team has already answered this question.",
  event_not_live: "This event is not accepting answers right now.",
  not_registered: "You are not registered for this event.",
  not_signed_in: "Your session has expired. Please log in again.",
  unknown_question: "Question could not be found.",
  invalid_answer: "Write an answer of 1 to 500 characters.",
};

export type SubmitState = {
  ok: boolean;
  message: string;
  code?: string;
  answer?: string;
  pointsAwarded?: number;
  createdAt?: string;
  submittedByName?: string;
} | null;

export async function submitAnswer(
  _previous: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
  const parsed = Input.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      ok: false,
      code: "invalid_answer",
      message: "Write an answer of 1 to 500 characters.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_answer", {
    p_question: parsed.data.questionId,
    p_answer: parsed.data.answer,
  });

  if (error) {
    console.error("submit_answer failed", error.code, error.message);
    return {
      ok: false,
      message: "Not saved. Please check your connection and press Submit again.",
    };
  }

  if (data === "accepted" || data === "already_submitted") {
    // Query own team submission (allowed by RLS) to show verified grading result
    const { data: sub } = await supabase
      .from("submissions")
      .select("answer, points_awarded, created_at")
      .eq("question_id", parsed.data.questionId)
      .maybeSingle();

    const pointsAwarded = sub?.points_awarded ?? undefined;
    const isCorrect = typeof pointsAwarded === "number" && pointsAwarded > 0;

    revalidatePath("/events/[slug]", "page");

    return {
      ok: true,
      code: data,
      answer: sub?.answer ?? parsed.data.answer,
      pointsAwarded,
      createdAt: sub?.created_at,
      message:
        data === "already_submitted"
          ? "Your team already locked an answer for this question."
          : isCorrect
            ? `Correct! +${pointsAwarded} points awarded.`
            : "Answer locked — 0 points awarded.",
    };
  }

  return {
    ok: false,
    code: String(data),
    message: MESSAGES[String(data)] ?? "Something went wrong. Please try again.",
  };
}
