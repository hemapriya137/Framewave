"use client";
import { useState, useTransition } from "react";
import { deleteVideo } from "@/app/actions";

export function DeleteVideo({id}: {id:string}) {
  const [error,setError] = useState("");
  const [busy,start] = useTransition();
  return <div className="danger-zone"><button type="button" className="button danger" disabled={busy} onClick={() => {
    if (!window.confirm("Permanently delete this video and its files?")) return;
    start(async () => {
      const data = new FormData();
      data.set("id",id);
      const result = await deleteVideo(data);
      if (result?.error) setError(result.error);
    });
  }}>{busy ? "Deleting…" : "Delete video"}</button>{error && <p role="alert">{error}</p>}</div>;
}
