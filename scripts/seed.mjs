import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const {NEXT_PUBLIC_SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key} = process.env;
if (!url || !key) throw new Error("Set the Supabase URL and service role key in .env.local.");
const db = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const bucket = db.storage.from("framewave-media");
const media = [
  ["above","00000000-0000-4000-8000-000000000001","Above the Noise","An alpine visual study, following the last light across the Dolomites.","Travel","Northline Films","northline"],
  ["form","00000000-0000-4000-8000-000000000002","Form in Motion","A study of reflections and impossible chrome forms.","Design","Studio Forma","studio-forma"],
  ["tokyo","00000000-0000-4000-8000-000000000003","Tokyo After Hours","A quiet look at the city after the evening rush.","Film","Yuki Tanaka","yuki-tanaka"],
  ["quiet","00000000-0000-4000-8000-000000000004","The Art of Stillness","A study of concrete, deep shadows, and the spaces between.","Culture","Soft Geometry","soft-geometry"],
];

function checked({data,error}) {
  if (error) throw new Error(error.message);
  return data;
}

async function sampleAccount(email) {
  for (let page = 1; ; page++) {
    const {users} = checked(await db.auth.admin.listUsers({page,perPage:100}));
    const existing = users.find(user => user.email === email);
    if (existing) return existing;
    if (users.length < 100) break;
  }
  return checked(await db.auth.admin.createUser({email,password:randomUUID(),email_confirm:true})).user;
}

for (const [index,[asset,id,title,description,category,name,handle]] of media.entries()) {
  const owner = await sampleAccount("framewave-sample-" + handle + "@example.com");
  checked(await db.from("channels").upsert({id:owner.id,name,handle,bio:description}));
  const path = owner.id + "/" + id;
  const videoPath = path + "/video.mp4";
  const thumbPath = path + "/poster.webp";
  checked(await bucket.upload(videoPath,await readFile(new URL("../public/media/" + asset + ".mp4",import.meta.url)),{contentType:"video/mp4",upsert:true}));
  checked(await bucket.upload(thumbPath,await readFile(new URL("../public/media/" + asset + ".webp",import.meta.url)),{contentType:"image/webp",upsert:true}));
  checked(await db.from("videos").upsert({id,channel_id:owner.id,title,description,category,duration:12,visibility:"public",
    video_path:videoPath,thumb_path:thumbPath,published_at:new Date(Date.UTC(2026,0,10-index)).toISOString()}));
  console.log("Loaded",title);
}
