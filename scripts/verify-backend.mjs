import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

const {NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key,SUPABASE_SERVICE_ROLE_KEY:secret} = process.env;
if (!url || !key || !secret) throw new Error("Configure the three Supabase values in .env.local.");
const client = token => createClient(url,token,{auth:{persistSession:false,autoRefreshToken:false}});
const admin = client(secret);
const viewer = client(key);
const owner = client(key);
const guest = client(key);
const bucket = "framewave-media";
const users = [];
const paths = [];
const suffix = randomUUID().slice(0,12);
const app = process.env.FRAMEWAVE_VERIFY_APP_URL;
const headersByRole = new Map();

function ok({data,error}) {
  if (error) throw new Error(error.message);
  return data;
}
async function account(db,role) {
  const email = "framewave-check-" + role + "-" + suffix + "@example.com";
  const password = randomUUID();
  const {user} = ok(await admin.auth.admin.createUser({email,password,email_confirm:true}));
  users.push(user.id);
  ok(await db.auth.signInWithPassword({email,password}));
  if (app) {
    const jar = new Map();
    const session = createServerClient(url,key,{cookies:{
      getAll: () => Array.from(jar,([name,value]) => ({name,value})),
      setAll: cookies => cookies.forEach(({name,value}) => jar.set(name,value)),
    }});
    ok(await session.auth.signInWithPassword({email,password}));
    headersByRole.set(role,{Cookie:Array.from(jar,([name,value]) => name + "=" + value).join("; ")});
  }
  return user.id;
}

try {
  const ownerId = await account(owner,"owner");
  const viewerId = await account(viewer,"viewer");
  ok(await owner.from("channels").insert({id:ownerId,handle:"check-" + suffix,name:"Framewave check"}));
  assert((await viewer.from("channels").insert({id:ownerId,handle:"other-" + suffix,name:"Wrong owner"})).error);
  const sample = await readFile(new URL("../public/media/form.mp4",import.meta.url));
  const cancelled = randomUUID();
  const cancellation = {owner_id:ownerId,video_id:cancelled};
  assert((await viewer.rpc("cancel_upload",cancellation)).error);
  assert.equal(ok(await admin.rpc("cancel_upload",cancellation)),true);
  assert((await admin.from("videos").insert({id:cancelled,channel_id:ownerId,title:"Cancelled upload",category:"Design",duration:12,
    video_path:ownerId + "/" + cancelled + "/video.mp4"})).error);
  const videos = {};
  for (const visibility of ["draft","unlisted","public"]) {
    const id = randomUUID();
    const path = ownerId + "/" + id + "/video.mp4";
    assert((await viewer.storage.from(bucket).upload(path,sample,{contentType:"video/mp4"})).error);
    ok(await owner.storage.from(bucket).upload(path,sample,{contentType:"video/mp4"}));
    paths.push(path);
    const title = "Access check " + visibility;
    if (app) {
      const response = await fetch(new URL("/api/upload",app),{
        method:"POST",headers:{...headersByRole.get("owner"),"Content-Type":"application/json"},
        body:JSON.stringify({id,title,category:"Design",description:"",duration:12,ext:"mp4",visibility}),
      });
      const result = await response.json();
      assert.equal(result.id,id,result.error);
    } else {
      ok(await admin.from("videos").insert({id,channel_id:ownerId,title,category:"Design",duration:12,video_path:path,visibility,published_at:visibility === "public" ? new Date().toISOString() : null}));
    }
    videos[visibility] = {id,path};
  }
  assert.equal(ok(await admin.rpc("cancel_upload",{owner_id:ownerId,video_id:videos.public.id})),false);
  for (const {id,path} of Object.values(videos)) {
    assert.equal(ok(await owner.rpc("video_details",{target:id})).id,id);
    assert((await viewer.storage.from(bucket).download(path)).error);
    assert((await viewer.storage.from(bucket).createSignedUrl(path,60)).error);
    assert((await viewer.from("videos").update({title:"Wrong owner"}).eq("id",id)).error);
  }
  for (const db of [guest,viewer]) {
    assert.equal(ok(await db.rpc("video_details",{target:videos.draft.id})),null);
    assert.equal(ok(await db.rpc("video_details",{target:videos.unlisted.id})).id,videos.unlisted.id);
    assert.equal(ok(await db.rpc("video_details",{target:videos.public.id})).id,videos.public.id);
    assert.deepEqual(ok(await db.from("videos").select("id").eq("channel_id",ownerId)),[{id:videos.public.id}]);
  }
  if (app) {
    const page = async (route,role) => (await fetch(new URL(route,app),{headers:headersByRole.get(role)})).text();
    const watch = visibility => "/watch/" + videos[visibility].id;
    const studio = "/studio/" + videos.public.id;
    const mediaSource = html => /<video\b[^>]*\bsrc="([^"]+)"/i.exec(html)?.[1];
    assert(mediaSource(await page(watch("draft"),"owner")));
    for (const role of [undefined,"viewer"]) {
      assert.equal(mediaSource(await page(watch("draft"),role)),undefined);
      assert(mediaSource(await page(watch("unlisted"),role)));
      const source = mediaSource(await page(watch("public"),role));
      assert(source);
      const response = await fetch(source,{headers:{Range:"bytes=0-31"}});
      assert(response.ok);
      await response.body?.cancel();
    }
    assert((await page(studio,"owner")).includes("Edit video"));
    assert((await page(studio,"viewer")).includes("This page is unavailable"));
    console.log("Verified upload finalization and the owner, visitor, and viewer watch routes.");
  }
  const publicId = videos.public.id;
  const {signedUrl} = ok(await admin.storage.from(bucket).createSignedUrl(videos.public.path,60));
  const media = await fetch(signedUrl,{headers:{Range:"bytes=0-31"}});
  assert(media.ok);
  await media.body?.cancel();
  assert((await viewer.from("likes").insert({video_id:videos.draft.id})).error);
  ok(await viewer.from("likes").insert({video_id:publicId}));
  assert.equal((await viewer.from("likes").insert({video_id:publicId})).error?.code,"23505");
  ok(await viewer.from("comments").insert({video_id:publicId,body:"Access verified."}));
  ok(await viewer.from("subscriptions").insert({channel_id:ownerId}));
  ok(await viewer.from("watch_later").insert({video_id:publicId}));
  assert((await viewer.rpc("record_playback",{target:publicId,viewer_key:"forged",account:viewerId})).error);
  const playback = {target:publicId,viewer_key:"member:" + viewerId,account:viewerId};
  ok(await admin.rpc("record_playback",playback));
  ok(await admin.rpc("record_playback",playback));
  const details = ok(await guest.rpc("video_details",{target:publicId}));
  assert.equal(details.views,1);
  assert.equal(details.likes,1);
  assert.equal(details.comments.length,1);
  for (const kind of ["history","later","subscriptions"]) {
    const rows = ok(await viewer.rpc("library_videos",{kind,skip_rows:0,max_rows:12}));
    assert(rows.some(row => row.id === publicId));
    assert.equal(ok(await owner.rpc("library_videos",{kind,skip_rows:0,max_rows:12})).length,0);
  }
  console.log("Verified visitor access, two-account isolation, media access, interactions, and view deduplication.");
} finally {
  const failures = [];
  if (paths.length) {
    const result = await admin.storage.from(bucket).remove(paths);
    if (result.error) failures.push(result.error.message);
  }
  for (const id of users.reverse()) {
    const result = await admin.auth.admin.deleteUser(id);
    if (result.error) failures.push(result.error.message);
  }
  if (failures.length) throw new Error("Verification cleanup failed. " + failures.join(" "));
}
