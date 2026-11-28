"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { Category, Visibility } from "@/components/video-fields";

const mimeExtensions: Record<string,string> = {"video/mp4":"mp4","video/webm":"webm","image/jpeg":"jpg","image/png":"png","image/webp":"webp"};

function getDuration(file: File): Promise<number> {
  return new Promise((resolve,reject) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const finish = (duration?: number) => {
      clearTimeout(timeout);
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      if (duration && Number.isFinite(duration) && duration <= 86400) resolve(Math.ceil(duration));
      else reject(new Error("This browser could not read a supported video. Check its encoding."));
    };
    const timeout = setTimeout(() => finish(),10000);
    video.preload = "metadata";
    video.onloadedmetadata = () => finish(video.duration);
    video.onerror = () => finish();
    video.src = url;
  });
}

function transfer(file: File, path: string, token: string, progress: (fraction: number) => void) {
  return new Promise<void>((resolve,reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST",process.env.NEXT_PUBLIC_SUPABASE_URL + "/storage/v1/object/framewave-media/" + path);
    xhr.setRequestHeader("Authorization","Bearer " + token);
    xhr.setRequestHeader("apikey",process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    xhr.setRequestHeader("Content-Type",file.type);
    xhr.setRequestHeader("x-upsert","false");
    xhr.timeout = 15 * 60 * 1000;
    xhr.upload.onprogress = e => {if(e.lengthComputable) progress(e.loaded/e.total);};
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Storage rejected the file. Check the project’s file size limit and try again."));
    xhr.onerror = xhr.ontimeout = () => reject(new Error("The upload was interrupted. Try again."));
    xhr.send(file);
  });
}

async function submitUpload(payload: Record<string,unknown>) {
  const response = await fetch("/api/upload",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "The upload could not be completed.");
  return result as {id?:string; cleaned?:boolean};
}

export function UploadForm({owner,limit}: {owner:string;limit:number}) {
  const router = useRouter();
  const [progress,setProgress] = useState(0);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const storageKey = "framewave-upload:" + owner;

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const video = form.get("video") as File;
    const poster = form.get("poster") as File;
    const ext = mimeExtensions[video.type];
    const posterExt = poster.size ? mimeExtensions[poster.type] : undefined;
    if (!["mp4","webm"].includes(ext) || !video.size || video.size > limit * 1024 * 1024) {
      setError("Choose a compatible MP4 or WebM under the upload limit."); return;
    }
    if (poster.size && (!posterExt || !["jpg","png","webp"].includes(posterExt) || poster.size > 5*1024*1024)) {
      setError("Choose a JPEG, PNG, or WebP thumbnail up to 5 MB."); return;
    }
    const run = async () => {
      setError(""); setBusy(true); setProgress(0);
      let id: string | undefined;
      try {
        const pending = localStorage.getItem(storageKey);
        if (pending) {
          const previous = await submitUpload({id:pending,cleanup:true});
          localStorage.removeItem(storageKey);
          if (previous.id) {router.push("/studio/" + previous.id); return;}
        }
        const duration = await getDuration(video);
        const client = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
        const {data:{session}} = await client.auth.getSession();
        if (!session) throw new Error("Your session has expired. Sign in again before uploading.");
        id = crypto.randomUUID();
        localStorage.setItem(storageKey,id);
        const folder = owner + "/" + id;
        const total = video.size + poster.size;
        await transfer(video,folder + "/video." + ext,session.access_token,fraction => setProgress(Math.round(fraction*video.size/total*98)));
        if (posterExt) await transfer(poster,folder + "/poster." + posterExt,session.access_token,fraction => setProgress(Math.round((video.size+fraction*poster.size)/total*98)));
        await submitUpload({id,title:form.get("title"),description:form.get("description"),category:form.get("category"),visibility:form.get("visibility"),ext,posterExt,duration});
        localStorage.removeItem(storageKey);
        setProgress(100);
        router.push("/studio/" + id);
      } catch (failure) {
        let detail = failure instanceof Error ? failure.message : "The upload failed.";
        if (id) {
          try {
            const recovered = await submitUpload({id,cleanup:true});
            localStorage.removeItem(storageKey);
            if (recovered.id) {router.push("/studio/" + recovered.id); return;}
          } catch {detail += " Retry to finish cleaning up incomplete files.";}
        }
        setError(detail);
      } finally {setBusy(false);}
    };
    if (navigator.locks) {
      await navigator.locks.request(storageKey,{ifAvailable:true},async lock => {
        if (lock) await run();
        else setError("An upload is already running in another tab.");
      });
    } else await run();
  }
  return <form onSubmit={upload} className="stack"><fieldset disabled={busy} className="stack">
    <label>Video file<input name="video" required type="file" accept="video/mp4,video/webm,.mp4,.webm"/></label>
    <label>Thumbnail <small>Optional, up to 5 MB</small><input name="poster" type="file" accept="image/jpeg,image/png,image/webp"/></label>
    <label>Title<input name="title" required maxLength={120}/></label>
    <label>Description<textarea name="description" maxLength={5000} rows={4}/></label>
    <Category/><Visibility/>
    <button className="button primary">{error ? "Retry upload" : "Upload video"}</button>
  </fieldset>
  {busy && <div role="status"><progress max={100} value={progress}/><p>{progress >= 98 ? "Saving video details…" : "Uploading " + progress + "%"}</p></div>}
  {error && <p className="notice" role="alert">{error}</p>}
  </form>;
}
