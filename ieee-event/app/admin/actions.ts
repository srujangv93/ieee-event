"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const Input = z.object({
  eventId: z.uuid(),
  status: z.enum(["live", "paused", "ended"]),
});

export async function setStatus(formData: FormData) {
  const { eventId, status } = Input.parse(Object.fromEntries(formData));
  const supabase = await createClient();

  // Uses the admin's own login. RLS rejects everybody else.
  const { data, error } = await supabase
    .from("events").update({ status }).eq("id", eventId).select("id");
  if (error) throw error;
  if (data.length === 0) throw new Error("Not allowed");
  revalidatePath("/admin");
}
