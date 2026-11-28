"use client";
import { useRef, useState } from "react";

export function Player({id,source,poster,duration}: {id:string; source?:string; poster?:string; duration:number}) {
  const ticket = useRef<Promise<string | undefined> | null>(null);
  const counted = useRef(false);
  const last = useRef(0);
  const played = useRef(0);
  const [error,setError] = useState(false);
  const [waiting,setWaiting] = useState(false);
  const send = (ticket?: string) => fetch("/api/playback",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,ticket}),
  });
  if (!source || error) return <div className="player-error"><p>This video couldn’t play.</p><button className="button secondary" onClick={() => window.location.reload()}>Reload video</button></div>;
  return <div className="player">
    <video controls playsInline preload="metadata" src={source} poster={poster} aria-label="Video player"
      onError={() => setError(true)} onWaiting={() => setWaiting(true)} onPlaying={() => setWaiting(false)} onPause={() => setWaiting(false)}
      onPlay={() => {ticket.current ??= send().then(async response => {
        if (!response.ok) return undefined;
        const result = await response.json() as {ticket?: string};
        return result.ticket;
      }).catch(() => undefined);}}
      onSeeked={e => {last.current = e.currentTarget.currentTime;}}
      onTimeUpdate={e => {
        const {currentTime,paused,seeking,playbackRate} = e.currentTarget;
        const delta = currentTime - last.current;
        last.current = currentTime;
        if (!paused && !seeking && delta > 0 && delta < 1.5 * playbackRate) played.current += delta / playbackRate;
        if (!counted.current && played.current >= Math.min(5,duration / 2) && ticket.current) {
          counted.current = true;
          void ticket.current.then(value => value ? send(value).then(r => {if (!r.ok) counted.current = false;}) : undefined)
            .catch(() => {counted.current = false;});
        }
      }}/>
    {waiting && <span className="buffering" role="status">Buffering…</span>}
  </div>;
}
