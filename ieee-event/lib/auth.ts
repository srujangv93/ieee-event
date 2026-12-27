import "server-only";
import { createClient } from "@/lib/supabase/server";

export type SessionUser = {
  id: string;
  email: string | null;
  fullName: string;
  role: "participant" | "admin";
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (!sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", sub)
    .maybeSingle();

  const email =
    typeof data.claims.email === "string" ? data.claims.email : null;

  return {
    id: sub,
    email,
    fullName: profile?.full_name ?? email?.split("@")[0] ?? "Participant",
    role: profile?.role === "admin" ? "admin" : "participant",
  };
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    throw new Error("Admin access required");
  }
  return user;
}
