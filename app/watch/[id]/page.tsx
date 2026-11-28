import Link from "next/link";
import { notFound } from "next/navigation";
import { Bookmark, ThumbsUp } from "lucide-react";
import { Avatar, Grid, Notice } from "@/components/ui";
import { Interaction } from "@/components/interactions";
import { Player } from "@/components/player";
import { checked, feed, signMedia, videoDetails } from "@/lib/data";
import { member } from "@/lib/supabase";

export default async function Watch({params,searchParams}: {params:Promise<{id:string}>;searchParams:Promise<{message?:string}>}) {
  const {id} = await params;
  const video = await videoDetails(id);
  if (!video) notFound();
  const next = "/watch/" + id;
  const {db,user} = await member();
  const [source,related,liked,saved] = await Promise.all([
    signMedia(video.video_path,Math.max(3600,video.duration + 600)),feed({category:video.category,omit:id}),
    db && user ? db.from("likes").select("video_id").eq("user_id",user.id).eq("video_id",id).maybeSingle().then(checked) : null,
    db && user ? db.from("watch_later").select("video_id").eq("user_id",user.id).eq("video_id",id).maybeSingle().then(checked) : null,
  ]);
  const suggestions = related.rows.length ? related.rows : (await feed({omit:id})).rows;
  return <div className="watch-layout">
    <div><Player key={id} id={id} source={source} poster={video.poster} duration={video.duration}/>
      <p className="eyebrow watch-category">{video.category}{video.visibility !== "public" ? " · " + video.visibility : ""}</p>
      <h1 className="page-title">{video.title}</h1>
      <div className="watch-meta"><Link className="creator-link" href={"/channel/" + video.channels.handle}><Avatar channel={video.channels}/>{video.channels.name}</Link>
        <div className="watch-actions">
          <Interaction action="like" id={id} next={next} active={!!liked}><button className="button secondary" aria-pressed={!!liked}><ThumbsUp size={17}/> {liked ? "Liked" : "Like"} · {video.likes ?? 0}</button></Interaction>
          <Interaction action="save" id={id} next={next} active={!!saved}><button className="button secondary" aria-pressed={!!saved}><Bookmark size={17}/> {saved ? "Saved" : "Watch Later"}</button></Interaction>
        </div>
      </div>
      <div className="panel description"><strong>{(video.views ?? 0).toLocaleString()} views</strong><p>{video.description || "No description provided."}</p></div>
      <Notice message={(await searchParams).message}/>
      <section className="comments"><h2>Comments</h2>
        {user ? <Interaction action="comment" id={id} next={next}><label>Add a comment<textarea name="body" required maxLength={1000} rows={2}/></label><button className="button primary">Post comment</button></Interaction> :
          <p className="muted"><Link className="text-link" href={"/signin?next=" + encodeURIComponent(next)}>Sign in</Link> to join the conversation.</p>}
        {video.comments?.length ? video.comments.map(comment => <article className="comment" key={comment.id}><strong>{comment.author}</strong><time dateTime={comment.created_at}>{new Date(comment.created_at).toLocaleDateString("en",{timeZone:"UTC"})}</time><p>{comment.body}</p></article>) : <p className="muted">No comments yet.</p>}
      </section>
    </div>
    <aside className="related"><h2>{related.rows.length ? "More in " + video.category : "More to watch"}</h2><Grid rows={suggestions.slice(0,5)} empty="No related videos yet"/></aside>
  </div>;
}
