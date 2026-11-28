import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { member, privileged } from "@/lib/supabase";
import { uuid } from "@/lib/config";

export async function POST(request: Request) {
  const {db,user} = await member();
  if (!db) return Response.json({demo:true});
  const input = await request.json().catch(() => null);
  if (!input || typeof input.id !== "string" || !uuid.test(input.id)) return new Response(null,{status:400});
  const {data:video,error} = await db.rpc("video_details",{target:input.id});
  if (error) return new Response(null,{status:502});
  if (!video) return new Response(null,{status:404});
  const jar = await cookies();
  let guest = jar.get("framewave-viewer")?.value;
  if (!guest || !uuid.test(guest)) {
    guest = randomUUID();
    jar.set("framewave-viewer",guest,{httpOnly:true,sameSite:"lax",secure:request.url.startsWith("https:"),maxAge:31536000,path:"/"});
  }
  const viewer = user ? "member:" + user.id : "guest:" + guest;
  const sign = (time: number) => createHmac("sha256",process.env.SUPABASE_SERVICE_ROLE_KEY!).update(input.id + ":" + viewer + ":" + time).digest("hex");
  if (!input.ticket) {
    const time = Date.now();
    return Response.json({ticket:time + "." + sign(time)});
  }
  if (typeof input.ticket !== "string" || !/^\d{13}\.[0-9a-f]{64}$/.test(input.ticket)) return new Response(null,{status:400});
  const [start,signature] = input.ticket.split(".");
  const elapsed = Date.now() - Number(start);
  const minimum = Math.min(5,video.duration / 2) * 1000;
  if (elapsed < minimum || elapsed > 2 * 3600000 ||
      !timingSafeEqual(Buffer.from(signature,"hex"),Buffer.from(sign(Number(start)),"hex"))) return new Response(null,{status:400});
  const result = await privileged().rpc("record_playback",{target:input.id,viewer_key:viewer,account:user?.id ?? null});
  return new Response(null,{status:result.error ? 502 : 204});
}
