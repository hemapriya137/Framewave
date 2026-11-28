export type Channel = { id: string; handle: string; name: string; bio: string; avatar_url?: string | null };
export type Video = {
  id: string; title: string; description: string; category: string; duration: number;
  channel_id: string; channels: Channel; visibility: "public" | "draft" | "unlisted";
  video_path: string; thumb_path?: string | null; poster?: string;
  published_at?: string | null; views?: number; likes?: number;
  comments?: { id: string; body: string; author: string; created_at: string }[];
};
export const sampleCatalog = [
  ["above", "Above the Noise", "An alpine visual study, following the last light across the Dolomites.", "Travel", "Northline Films", "northline"],
  ["form", "Form in Motion", "A study of reflections and impossible chrome forms.", "Design", "Studio Forma", "studio-forma"],
  ["tokyo", "Tokyo After Hours", "A quiet look at the city after the evening rush.", "Film", "Yuki Tanaka", "yuki-tanaka"],
  ["quiet", "The Art of Stillness", "A study of concrete, deep shadows, and the spaces between.", "Culture", "Soft Geometry", "soft-geometry"],
].map(([id,title,description,category,name,handle], i): Video => ({
  id, title, description, category, duration: 12, visibility: "public", channel_id: handle,
  channels: { id: handle, handle, name, bio: description },
  poster: "/media/" + id + ".webp", video_path: "/media/" + id + ".mp4",
  published_at: new Date(Date.UTC(2026, 0, 10 - i)).toISOString(),
}));
