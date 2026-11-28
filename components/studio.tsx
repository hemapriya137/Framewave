import { redirect } from "next/navigation";
import { checked } from "@/lib/data";
import { member } from "@/lib/supabase";
import type { Channel } from "@/lib/samples";

export async function studioMember(next: string, requireChannel = true) {
  const {db,user} = await member();
  if (!db || !user) redirect("/signin?next=" + encodeURIComponent(next));
  const channel = checked(await db.from("channels").select("*").eq("id",user.id).maybeSingle()) as Channel | null;
  if (requireChannel && !channel) redirect("/studio/channel?next=" + encodeURIComponent(next));
  return {db,user,channel};
}
