"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { slugify } from "@/lib/format";

export type ActionResult = {
  ok: boolean;
  message: string;
  answerKeyNote?: string;
};

function revalidateAll(slug?: string) {
  revalidatePath("/admin");
  revalidatePath("/events");
  revalidatePath("/leaderboard");
  revalidatePath("/");
  if (slug) {
    revalidatePath(`/events/${slug}`);
    revalidatePath(`/events/${slug}/leaderboard`);
  }
}

// ---------- EVENTS ----------

const StatusInput = z.object({
  eventId: z.uuid(),
  status: z.enum(["draft", "live", "paused", "ended"]),
});

export async function setEventStatus(
  eventId: string,
  status: "draft" | "live" | "paused" | "ended",
): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = StatusInput.parse({ eventId, status });
    // Uses admin's own session so RLS double-checks admin role.
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("events")
      .update({ status: parsed.status })
      .eq("id", parsed.eventId)
      .select("id, slug");
    if (error) throw error;
    if (!data || data.length === 0) {
      return { ok: false, message: "Not allowed or event not found." };
    }
    revalidateAll(data[0].slug);
    return {
      ok: true,
      message: `Event status updated to ${parsed.status.toUpperCase()} (broadcasted live).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update status.",
    };
  }
}

const CreateEventInput = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(64).optional(),
  status: z.enum(["draft", "live", "paused", "ended"]).default("draft"),
  endsAt: z.string().optional(),
});

export async function createEvent(input: {
  title: string;
  slug?: string;
  status?: "draft" | "live" | "paused" | "ended";
  endsAt?: string;
}): Promise<ActionResult & { eventId?: string }> {
  try {
    await requireAdmin();
    const parsed = CreateEventInput.parse(input);
    const finalSlug = slugify(parsed.slug?.trim() || parsed.title);
    if (!finalSlug) {
      return { ok: false, message: "Please provide a valid title or slug." };
    }
    const endsAtIso =
      parsed.endsAt && parsed.endsAt.trim()
        ? new Date(parsed.endsAt).toISOString()
        : null;

    const { data, error } = await supabaseAdmin
      .from("events")
      .insert({
        title: parsed.title,
        slug: finalSlug,
        status: parsed.status,
        ends_at: endsAtIso,
      })
      .select("id, slug")
      .single();

    if (error) {
      if (error.code === "23505") {
        return { ok: false, message: `Slug "${finalSlug}" is already in use.` };
      }
      throw error;
    }

    revalidateAll(data.slug);
    return {
      ok: true,
      eventId: data.id,
      message: `Created event "${parsed.title}" (/${data.slug}).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to create event.",
    };
  }
}

export async function updateEvent(input: {
  eventId: string;
  title: string;
  slug: string;
  endsAt: string | null;
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const id = z.uuid().parse(input.eventId);
    const title = z.string().trim().min(2).max(120).parse(input.title);
    const finalSlug = slugify(input.slug || title);
    if (!finalSlug) return { ok: false, message: "Invalid slug." };

    const endsAtIso =
      input.endsAt && input.endsAt.trim()
        ? new Date(input.endsAt).toISOString()
        : null;

    const { data, error } = await supabaseAdmin
      .from("events")
      .update({ title, slug: finalSlug, ends_at: endsAtIso })
      .eq("id", id)
      .select("slug")
      .single();

    if (error) {
      if (error.code === "23505") {
        return { ok: false, message: `Slug "${finalSlug}" is already in use.` };
      }
      throw error;
    }
    revalidateAll(data.slug);
    return { ok: true, message: "Event details saved." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update event.",
    };
  }
}

export async function setEventTimer(
  eventId: string,
  endsAtIso: string | null,
): Promise<ActionResult> {
  try {
    await requireAdmin();
    const id = z.uuid().parse(eventId);
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("events")
      .update({ ends_at: endsAtIso })
      .eq("id", id)
      .select("slug")
      .single();
    if (error) throw error;
    revalidateAll(data.slug);
    return {
      ok: true,
      message: endsAtIso
        ? "Timer updated and broadcasted live."
        : "Timer cleared (open schedule).",
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update timer.",
    };
  }
}

export async function deleteEvent(eventId: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const id = z.uuid().parse(eventId);
    const { error } = await supabaseAdmin.from("events").delete().eq("id", id);
    if (error) throw error;
    revalidateAll();
    return { ok: true, message: "Event deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete event.",
    };
  }
}

// ---------- QUESTIONS & ANSWER KEYS ----------

const QuestionInput = z.object({
  eventId: z.uuid(),
  position: z.coerce.number().int().min(1).max(999),
  prompt: z.string().trim().min(2).max(2000),
  points: z.coerce.number().int().min(1).max(10000),
  answerKey: z.string().trim().max(500).optional(),
});

async function trySetAnswerKey(questionId: string, answer: string): Promise<string | undefined> {
  const { error } = await supabaseAdmin.rpc("admin_set_answer_key", {
    p_question: questionId,
    p_answer: answer.trim(),
  });
  if (!error) return undefined;

  // Fallback check if private schema happens to be exposed on this Supabase project
  const fallback = await supabaseAdmin
    .schema("private")
    .from("answer_keys")
    .upsert({ question_id: questionId, answer: answer.trim() });
  if (!fallback.error) return undefined;

  return "Question saved, but answer key RPC is not pushed yet. Run `npm run db:push` (or the SQL snippet shown in the Questions tab) to save answer keys from the UI.";
}

export async function createQuestion(input: {
  eventId: string;
  position: number;
  prompt: string;
  points: number;
  answerKey?: string;
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = QuestionInput.parse(input);
    const { data, error } = await supabaseAdmin
      .from("questions")
      .insert({
        event_id: parsed.eventId,
        position: parsed.position,
        prompt: parsed.prompt,
        points: parsed.points,
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          message: `Question position #${parsed.position} already exists in this event.`,
        };
      }
      throw error;
    }

    let answerKeyNote: string | undefined;
    if (parsed.answerKey && parsed.answerKey.trim()) {
      answerKeyNote = await trySetAnswerKey(data.id, parsed.answerKey);
    }

    revalidateAll();
    return {
      ok: true,
      message: answerKeyNote
        ? `Question #${parsed.position} added.`
        : `Question #${parsed.position} added with answer key.`,
      answerKeyNote,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to add question.",
    };
  }
}

export async function updateQuestion(input: {
  questionId: string;
  position: number;
  prompt: string;
  points: number;
  answerKey?: string;
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const id = z.uuid().parse(input.questionId);
    const position = z.coerce.number().int().min(1).max(999).parse(input.position);
    const prompt = z.string().trim().min(2).max(2000).parse(input.prompt);
    const points = z.coerce.number().int().min(1).max(10000).parse(input.points);

    const { error } = await supabaseAdmin
      .from("questions")
      .update({ position, prompt, points })
      .eq("id", id);

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          message: `Question position #${position} is already taken.`,
        };
      }
      throw error;
    }

    let answerKeyNote: string | undefined;
    if (input.answerKey !== undefined && input.answerKey.trim()) {
      answerKeyNote = await trySetAnswerKey(id, input.answerKey);
    }

    revalidateAll();
    return {
      ok: true,
      message: `Question #${position} updated.`,
      answerKeyNote,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update question.",
    };
  }
}

export async function deleteQuestion(questionId: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const id = z.uuid().parse(questionId);
    const { error } = await supabaseAdmin.from("questions").delete().eq("id", id);
    if (error) throw error;
    revalidateAll();
    return { ok: true, message: "Question deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete question.",
    };
  }
}

// ---------- TEAMS & PARTICIPANTS ----------

export async function createTeam(
  eventId: string,
  name: string,
): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsedEvent = z.uuid().parse(eventId);
    const parsedName = z.string().trim().min(1).max(100).parse(name);

    const { error } = await supabaseAdmin
      .from("teams")
      .insert({ event_id: parsedEvent, name: parsedName });

    if (error) {
      if (error.code === "23505") {
        return { ok: false, message: `Team "${parsedName}" already exists.` };
      }
      throw error;
    }

    revalidateAll();
    return { ok: true, message: `Team "${parsedName}" created.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to create team.",
    };
  }
}

export async function deleteTeam(teamId: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const id = z.uuid().parse(teamId);
    const { error } = await supabaseAdmin.from("teams").delete().eq("id", id);
    if (error) throw error;
    revalidateAll();
    return { ok: true, message: "Team deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete team.",
    };
  }
}

const ParticipantInput = z.object({
  eventId: z.uuid(),
  fullName: z.string().trim().min(1).max(120),
  email: z.email(),
  password: z.string().min(6).max(128),
  teamName: z.string().trim().min(1).max(100),
});

async function enrollOneParticipant(p: z.infer<typeof ParticipantInput>) {
  const { data: teamRow, error: teamError } = await supabaseAdmin
    .from("teams")
    .upsert({ event_id: p.eventId, name: p.teamName }, { onConflict: "event_id,name" })
    .select("id")
    .single();
  if (teamError) throw teamError;

  const { data: created, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: p.email,
    password: p.password,
    email_confirm: true,
  });
  if (authError) {
    return { ok: false, email: p.email, reason: authError.message };
  }

  const userId = created.user.id;
  const { error: profErr } = await supabaseAdmin
    .from("profiles")
    .insert({ id: userId, full_name: p.fullName, role: "participant" });
  if (profErr) return { ok: false, email: p.email, reason: profErr.message };

  const { error: memErr } = await supabaseAdmin
    .from("team_members")
    .insert({ event_id: p.eventId, team_id: teamRow.id, user_id: userId });
  if (memErr) return { ok: false, email: p.email, reason: memErr.message };

  return { ok: true, email: p.email };
}

export async function addParticipant(input: {
  eventId: string;
  fullName: string;
  email: string;
  password: string;
  teamName: string;
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = ParticipantInput.parse(input);
    const res = await enrollOneParticipant(parsed);
    if (!res.ok) {
      return { ok: false, message: `Skipped ${res.email}: ${res.reason}` };
    }
    revalidateAll();
    return {
      ok: true,
      message: `Added ${parsed.fullName} (${parsed.email}) to ${parsed.teamName}.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to add participant.",
    };
  }
}

export async function bulkImportParticipants(
  eventId: string,
  rows: Array<{ fullName: string; email: string; password: string; teamName: string }>,
): Promise<ActionResult & { results?: Array<{ email: string; ok: boolean; reason?: string }> }> {
  try {
    await requireAdmin();
    const parsedEventId = z.uuid().parse(eventId);
    const limited = rows.slice(0, 100);
    const results: Array<{ email: string; ok: boolean; reason?: string }> = [];

    for (const row of limited) {
      const check = ParticipantInput.safeParse({ eventId: parsedEventId, ...row });
      if (!check.success) {
        results.push({
          email: row.email || "(missing email)",
          ok: false,
          reason: "Invalid fields or password < 6 chars",
        });
        continue;
      }
      const res = await enrollOneParticipant(check.data);
      results.push(res);
    }

    const added = results.filter((r) => r.ok).length;
    const skipped = results.length - added;
    revalidateAll();
    return {
      ok: added > 0,
      results,
      message: `Imported ${added} participant${added === 1 ? "" : "s"}${
        skipped > 0 ? `, skipped ${skipped}` : ""
      }.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Bulk import failed.",
    };
  }
}

// ---------- SUBMISSIONS & GRADING ----------

export async function overrideSubmissionPoints(
  submissionId: string,
  points: number,
): Promise<ActionResult> {
  try {
    await requireAdmin();
    const id = z.uuid().parse(submissionId);
    const pts = z.coerce.number().int().min(0).max(100000).parse(points);

    const { error } = await supabaseAdmin
      .from("submissions")
      .update({ points_awarded: pts })
      .eq("id", id);
    if (error) throw error;
    revalidateAll();
    return { ok: true, message: `Updated awarded points to ${pts}.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update points.",
    };
  }
}

export async function deleteSubmission(submissionId: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const id = z.uuid().parse(submissionId);
    const { error } = await supabaseAdmin
      .from("submissions")
      .delete()
      .eq("id", id);
    if (error) throw error;
    revalidateAll();
    return { ok: true, message: "Submission reset. The team can now resubmit." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to reset submission.",
    };
  }
}
