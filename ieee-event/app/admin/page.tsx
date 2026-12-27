import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  AdminDashboard,
  type AdminEventData,
} from "@/components/admin-dashboard";

export const metadata = {
  title: "Organiser Console",
};

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<AdminSkeleton />}>
        <AdminContent />
      </Suspense>
    </main>
  );
}

function AdminSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton h-28 rounded-3xl" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="skeleton h-24 rounded-2xl" />
        <div className="skeleton h-24 rounded-2xl" />
        <div className="skeleton h-24 rounded-2xl" />
        <div className="skeleton h-24 rounded-2xl" />
      </div>
      <div className="skeleton h-96 rounded-3xl" />
    </div>
  );
}

async function AdminContent() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") notFound();

  const [eventsRes, profilesRes] = await Promise.all([
    supabaseAdmin
      .from("events")
      .select("id, slug, title, status, ends_at")
      .order("title"),
    supabaseAdmin.from("profiles").select("id, full_name, role"),
  ]);

  if (eventsRes.error) throw eventsRes.error;
  if (profilesRes.error) throw profilesRes.error;

  const profileMap = new Map(
    (profilesRes.data ?? []).map((p) => [p.id, p]),
  );

  const events: AdminEventData[] = await Promise.all(
    (eventsRes.data ?? []).map(async (ev) => {
      const [teamsRes, membersRes, questionsRes, submissionsRes, keysRpcRes] =
        await Promise.all([
          supabaseAdmin
            .from("teams")
            .select("id, name")
            .eq("event_id", ev.id)
            .order("name"),
          supabaseAdmin
            .from("team_members")
            .select("team_id, user_id, joined_at")
            .eq("event_id", ev.id),
          supabaseAdmin
            .from("questions")
            .select("id, position, prompt, points")
            .eq("event_id", ev.id)
            .order("position"),
          supabaseAdmin
            .from("submissions")
            .select(
              "id, question_id, team_id, submitted_by, answer, points_awarded, created_at",
            )
            .eq("event_id", ev.id)
            .order("created_at", { ascending: false }),
          supabaseAdmin.rpc("admin_get_answer_keys", { p_event: ev.id }),
        ]);

      let answerKeysSupported = !keysRpcRes.error;
      const answerKeys: Record<string, string> = {};

      if (!keysRpcRes.error && Array.isArray(keysRpcRes.data)) {
        for (const row of keysRpcRes.data as Array<{
          question_id: string;
          answer: string;
        }>) {
          answerKeys[row.question_id] = row.answer;
        }
      } else {
        // Optional fallback if private schema happens to be exposed
        const qIds = (questionsRes.data ?? []).map((q) => q.id);
        if (qIds.length > 0) {
          const fallback = await supabaseAdmin
            .schema("private")
            .from("answer_keys")
            .select("question_id, answer")
            .in("question_id", qIds);
          if (!fallback.error && fallback.data) {
            answerKeysSupported = true;
            for (const row of fallback.data) {
              answerKeys[row.question_id] = row.answer;
            }
          }
        }
      }

      const teamNameMap = new Map(
        (teamsRes.data ?? []).map((t) => [t.id, t.name]),
      );
      const qPosMap = new Map(
        (questionsRes.data ?? []).map((q) => [q.id, q.position]),
      );

      return {
        ...ev,
        answerKeysSupported,
        teams: (teamsRes.data ?? []).map((t) => ({
          id: t.id,
          name: t.name,
          members: (membersRes.data ?? [])
            .filter((m) => m.team_id === t.id)
            .map((m) => ({
              userId: m.user_id,
              fullName: profileMap.get(m.user_id)?.full_name ?? "Participant",
              role: profileMap.get(m.user_id)?.role ?? "participant",
              joinedAt: m.joined_at,
            })),
        })),
        questions: (questionsRes.data ?? []).map((q) => ({
          ...q,
          answerKey: answerKeys[q.id] ?? "",
        })),
        submissions: (submissionsRes.data ?? []).map((s) => ({
          id: s.id,
          questionId: s.question_id,
          questionPosition: qPosMap.get(s.question_id) ?? 0,
          teamId: s.team_id,
          teamName: teamNameMap.get(s.team_id) ?? "Unknown Team",
          submittedByName: profileMap.get(s.submitted_by)?.full_name ?? "Unknown",
          answer: s.answer,
          pointsAwarded: s.points_awarded,
          createdAt: s.created_at,
        })),
      };
    }),
  );

  return <AdminDashboard events={events} adminName={user.fullName} />;
}
