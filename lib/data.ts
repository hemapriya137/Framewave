import { database, privileged } from "./supabase";
import { mediaBucket, uuid } from "./config";
import { sampleCatalog, type Channel, type Video } from "./samples";

export const pageSize = 12;
export const fields = "*,channels!inner(*)";

export async function signMedia(path?: string | null, expires = 3600) {
  if (!path) return undefined;
  if (path.startsWith("/media/")) return path;
  const {data} = await privileged().storage.from(mediaBucket).createSignedUrl(path, expires);
  return data?.signedUrl;
}
export async function posters(rows: Video[]) {
  return Promise.all(rows.map(async video => ({...video, poster: video.poster ?? await signMedia(video.thumb_path)})));
}
export function checked<T>(result: { data: T; error: unknown }) {
  if (result.error) throw new Error("Framewave could not load this information.");
  return result.data;
}

export async function feed(options: { category?: string; q?: string; channel?: string; omit?: string; page?: number } = {}) {
  const {category,q,channel,omit,page = 1} = options;
  const start = (page - 1) * pageSize;
  const db = await database();
  if (!db) {
    const rows = sampleCatalog.filter(v => (!category || v.category === category) && (!channel || v.channel_id === channel) &&
      v.id !== omit && (!q || [v.title,v.description,v.channels.name].join(" ").toLowerCase().includes(q.toLowerCase())));
    return {rows: rows.slice(start,start + pageSize), more: rows.length > start + pageSize};
  }
  if (q) {
    const result = checked(await db.rpc("search_videos", { phrase: q, skip_rows: start, max_rows: pageSize + 1 })) as Video[];
    return {rows: await posters(result.slice(0,pageSize)), more: result.length > pageSize};
  }
  let query = db.from("videos").select(fields).eq("visibility","public").eq("deleting",false);
  if (category) query = query.eq("category",category);
  if (channel) query = query.eq("channel_id",channel);
  if (omit) query = query.neq("id",omit);
  const rows = checked(await query.order("published_at",{ascending:false}).order("id").range(start,start + pageSize)) as Video[];
  return {rows: await posters(rows.slice(0,pageSize)), more: rows.length > pageSize};
}

export async function videoDetails(id: string) {
  const db = await database();
  if (!db) return sampleCatalog.find(video => video.id === id) ?? null;
  if (!uuid.test(id)) return null;
  const video = checked(await db.rpc("video_details",{target:id})) as Video | null;
  return video ? (await posters([video]))[0] : null;
}

export async function channelDetails(handle: string) {
  const db = await database();
  if (!db) return sampleCatalog.find(v => v.channels.handle === handle)?.channels ?? null;
  return checked(await db.from("channels").select("*").eq("handle",handle).maybeSingle()) as Channel | null;
}

export function pageNumber(value: string | undefined) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? Math.min(number, 10000) : 1;
}
