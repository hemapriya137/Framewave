"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { database, member, privileged } from "@/lib/supabase";
import { categories, destination, mediaBucket, uuid } from "@/lib/config";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const message = (path: string, value: string) => path + (path.includes("?") ? "&" : "?") + "message=" + encodeURIComponent(value);

export async function auth(form: FormData) {
  const next = destination(text(form,"next"));
  const signUp = text(form,"mode") === "signup";
  const path = "/signin?next=" + encodeURIComponent(next) + (signUp ? "&mode=signup" : "");
  const db = await database();
  if (!db) redirect(message(path,"Connect Supabase to use accounts."));
  const email = text(form,"email");
  const password = String(form.get("password") ?? "");
  if (!email || email.length > 254 || password.length < 8 || password.length > 128) redirect(message(path,"Enter an email and a password of 8–128 characters."));
  if (signUp) {
    const origin = (await headers()).get("origin");
    const {data,error} = await db.auth.signUp({email,password,options: origin ? {emailRedirectTo: origin + "/auth/callback?next=" + encodeURIComponent(next)} : {}});
    if (error) redirect(message(path,error.message));
    if (!data.session) redirect(message(path,"Check your email to confirm your account, then sign in."));
  } else {
    const {error} = await db.auth.signInWithPassword({email,password});
    if (error) redirect(message(path,error.message));
  }
  redirect(next);
}

export async function signOut() {
  await (await database())?.auth.signOut();
  redirect("/");
}

export async function saveChannel(form: FormData) {
  const next = destination(text(form,"next") || "/studio");
  const path = "/studio/channel?next=" + encodeURIComponent(next);
  const {db,user} = await member();
  if (!db || !user) redirect("/signin?next=" + encodeURIComponent(path));
  const handle = text(form,"handle").toLowerCase();
  const name = text(form,"name");
  const bio = text(form,"bio");
  const avatar = text(form,"avatar") || null;
  if (!/^[a-z0-9][a-z0-9-]{2,29}$/.test(handle) || !name || name.length > 80 || bio.length > 1000 ||
      (avatar && (!URL.canParse(avatar) || !avatar.startsWith("https://") || avatar.length > 2048))) {
    redirect(message(path,"Check the handle, name, bio, and optional HTTPS avatar URL."));
  }
  const {error} = await db.from("channels").upsert({id:user.id,handle,name,bio,avatar_url:avatar});
  if (error) redirect(message(path,error.code === "23505" ? "That handle is already taken." : "Could not save your channel."));
  redirect(next);
}

export async function interact(form: FormData) {
  const next = destination(text(form,"next"));
  const {db,user} = await member();
  if (!db || !user) redirect("/signin?next=" + encodeURIComponent(next));
  const id = text(form,"target");
  if (!uuid.test(id)) redirect(message(next,"This action is available for videos and channels in your connected catalog."));
  const action = text(form,"action");
  const body = text(form,"body");
  if (action === "comment") {
    if (!body || body.length > 1000) redirect(message(next,"Enter a comment of 1–1,000 characters."));
    const {error} = await db.from("comments").insert({video_id:id,body});
    if (error) redirect(message(next,"Could not post your comment."));
  } else {
    const tables = {like:"likes",save:"watch_later",subscribe:"subscriptions"} as const;
    const table = tables[action as keyof typeof tables];
    if (!table || !Object.hasOwn(tables,action)) redirect(next);
    const field = table === "subscriptions" ? "channel_id" : "video_id";
    const result = text(form,"active") === "yes"
      ? await db.from(table).delete().eq(field,id).eq("user_id",user.id)
      : await db.from(table).insert(field === "channel_id" ? {channel_id:id} : {video_id:id});
    if (result.error && result.error.code !== "23505") redirect(message(next,"Could not save that change."));
  }
  revalidatePath(next);
  redirect(next);
}

export async function editVideo(form: FormData) {
  const {db,user} = await member();
  if (!db || !user) redirect("/signin?next=/studio");
  const id = text(form,"id");
  if (!uuid.test(id)) redirect("/studio");
  const path = "/studio/" + id;
  const title = text(form,"title"), description = text(form,"description"), category = text(form,"category"), visibility = text(form,"visibility");
  if (!title || title.length > 120 || description.length > 5000 || !categories.includes(category) || !["draft","unlisted","public"].includes(visibility)) {
    redirect(message(path,"Check your title, description, category, and visibility."));
  }
  const admin = privileged();
  const {data} = await db.from("videos").select("published_at").eq("id",id).eq("channel_id",user.id).eq("deleting",false).maybeSingle();
  if (!data) redirect("/studio");
  const {error} = await admin.from("videos").update({title,description,category,visibility,published_at:visibility === "public" ? data.published_at ?? new Date().toISOString() : data.published_at})
    .eq("id",id).eq("channel_id",user.id).eq("deleting",false);
  if (error) redirect(message(path,"Could not save your video."));
  redirect(message(path,"Video saved."));
}

export async function deleteVideo(form: FormData): Promise<{error: string}> {
  const {db,user} = await member();
  if (!db || !user) redirect("/signin?next=/studio");
  const id = text(form,"id");
  if (!uuid.test(id)) return {error:"Invalid video."};
  const admin = privileged();
  const {data,error} = await admin.from("videos").update({deleting:true,visibility:"draft"}).eq("id",id).eq("channel_id",user.id).select("video_path,thumb_path").maybeSingle();
  if (error || !data) return {error:"Could not start deletion."};
  const removed = await admin.storage.from(mediaBucket).remove([data.video_path,data.thumb_path].filter(Boolean));
  if (removed.error) return {error:"Storage cleanup failed. Retry deletion from this page."};
  const removal = await admin.from("videos").delete().eq("id",id).eq("channel_id",user.id).eq("deleting",true);
  if (removal.error) return {error:"Could not remove the video record. Retry deletion."};
  redirect("/studio");
}
