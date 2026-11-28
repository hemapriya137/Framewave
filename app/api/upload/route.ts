import { member, privileged } from "@/lib/supabase";
import { categories, mediaBucket, uploadLimit, uuid } from "@/lib/config";

const videoTypes = {mp4:"video/mp4",webm:"video/webm"} as const;
const posterTypes = {jpg:"image/jpeg",png:"image/png",webp:"image/webp"} as const;
const fail = (error: string, status = 400) => Response.json({error},{status});

export async function POST(request: Request) {
  const {db,user} = await member();
  if (!db || !user) return fail("Sign in to upload.",401);
  const input = await request.json().catch(() => null);
  if (!input || typeof input.id !== "string" || !uuid.test(input.id)) return fail("Invalid upload ID.");
  const {data:channel} = await db.from("channels").select("id").eq("id",user.id).maybeSingle();
  if (!channel) return fail("Create a channel first.",403);
  const admin = privileged();
  const folder = user.id + "/" + input.id;
  const storage = admin.storage.from(mediaBucket);
  if (input.cleanup === true) {
    const cancellation = await admin.rpc("cancel_upload",{owner_id:user.id,video_id:input.id});
    if (cancellation.error) return fail("Could not check the upload record.",502);
    if (!cancellation.data) return Response.json({id:input.id});
    const listed = await storage.list(folder);
    if (listed.error) return fail("Could not inspect incomplete files.",502);
    if (listed.data.length) {
      const removed = await storage.remove(listed.data.map(item => folder + "/" + item.name));
      if (removed.error) return fail("Could not clean up incomplete files.",502);
    }
    return Response.json({cleaned:true});
  }
  const {title,description,category,visibility,ext,posterExt,duration} = input;
  if (typeof title !== "string" || !title.trim() || title.length > 120 || typeof description !== "string" || description.length > 5000 ||
      typeof category !== "string" || !categories.includes(category) || !["draft","unlisted","public"].includes(visibility) ||
      typeof ext !== "string" || !Object.hasOwn(videoTypes,ext) ||
      (posterExt != null && (typeof posterExt !== "string" || !Object.hasOwn(posterTypes,posterExt))) ||
      !Number.isInteger(duration) || duration < 1 || duration > 86400) return fail("Check the video information and file format.");
  const videoPath = folder + "/video." + ext;
  const thumbPath = posterExt ? folder + "/poster." + posterExt : null;
  const video = await storage.info(videoPath);
  const poster = thumbPath ? await storage.info(thumbPath) : null;
  if (video.error || video.data.contentType !== videoTypes[ext as keyof typeof videoTypes] ||
      !video.data.size || video.data.size > uploadLimit * 1024 * 1024 ||
      (poster && (poster.error || !poster.data.size || poster.data.size > 5 * 1024 * 1024 ||
        poster.data.contentType !== posterTypes[posterExt as keyof typeof posterTypes]))) return fail("An uploaded file is missing or exceeds the format or size limits.");
  const result = await admin.from("videos").insert({
    id:input.id,channel_id:user.id,title:title.trim(),description,category,visibility,duration,
    video_path:videoPath,thumb_path:thumbPath,published_at:visibility === "public" ? new Date().toISOString() : null,
  });
  if (result.error) return fail("Could not save this upload. Retry from the upload form.",502);
  return Response.json({id:input.id});
}
