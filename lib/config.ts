export const categories = ["Film", "Design", "Travel", "Music", "Technology", "Culture"];
export const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);
const limit = Number(process.env.NEXT_PUBLIC_UPLOAD_LIMIT_MB);
export const uploadLimit = Number.isFinite(limit) && limit >= 1 ? limit : 40;
export const mediaBucket = "framewave-media";
export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function destination(value: string | null | undefined) {
  return typeof value === "string" && value.startsWith("/") && !/[/\\]/.test(value[1] ?? "") && !/[\\\u0000-\u001f]/.test(value) ? value : "/";
}
export function durationLabel(seconds: number) {
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return parts.slice(parts[0] ? 0 : 1).map((part, i) => i ? String(part).padStart(2, "0") : part).join(":");
}
