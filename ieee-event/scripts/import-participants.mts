// Run from your laptop:
//   npx tsx --env-file=.env.local scripts/import-participants.mts people.csv
// CSV columns: full_name,email,password,team_name
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { persistSession: false } },
);

// Simple reader: works while no value contains a comma.
const [, ...lines] = readFileSync(process.argv[2], "utf8").trim().split(/\r?\n/);

for (const line of lines) {
  const [full_name, email, password, team] = line.split(",").map((s) => s.trim());

  const { data: teamRow, error: teamError } = await db.from("teams")
    .upsert({ event_id: EVENT_ID, name: team }, { onConflict: "event_id,name" })
    .select("id").single();
  if (teamError) throw teamError;

  const { data, error } = await db.auth.admin.createUser({
    email, password, email_confirm: true, // no confirmation e-mail is sent
  });
  if (error) { console.error("SKIPPED", email, error.message); continue; }

  const id = data.user.id;
  const profile = await db.from("profiles").insert({ id, full_name });
  if (profile.error) throw profile.error;
  const member = await db.from("team_members")
    .insert({ event_id: EVENT_ID, team_id: teamRow.id, user_id: id });
  if (member.error) throw member.error;
  console.log("OK", email);
}
