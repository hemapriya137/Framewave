import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, Compass, Play, Search, Waves } from "lucide-react";
import { durationLabel } from "@/lib/config";
import type { Channel, Video } from "@/lib/samples";

export function Wordmark() {
  return <Link href="/" className="wordmark" aria-label="Framewave home"><span><Waves size={23} strokeWidth={2.8}/></span>frame<span className="wave-text">wave</span><i>.</i></Link>;
}
export function SearchBox({query}: {query?: string}) {
  return <form className="search-box" action="/search" role="search"><Search size={17}/><input aria-label="Search videos and creators" name="q" placeholder="Search videos and creators" defaultValue={query} maxLength={120}/><button aria-label="Search"><ArrowRight size={17}/></button></form>;
}
export function Avatar({channel}: {channel: Channel}) {
  return channel.avatar_url
    ? <img className="avatar" src={channel.avatar_url} alt="" loading="lazy" referrerPolicy="no-referrer"/>
    : <span className={"avatar avatar-" + channel.handle.length % 4} aria-hidden="true">{channel.name.slice(0,1).toUpperCase()}</span>;
}
export function VideoCard({video}: {video: Video}) {
  return <article className="video-card">
    <Link className="thumb" href={"/watch/" + video.id} aria-label={"Watch " + video.title}>
      {video.poster ? <img src={video.poster} loading="lazy" alt=""/> : <span className="thumb-fallback"><Play size={28}/></span>}
      <span className="duration">{durationLabel(video.duration)}</span>
    </Link>
    <div className="card-details"><Link href={"/channel/" + video.channels.handle} aria-label={video.channels.name}><Avatar channel={video.channels}/></Link>
      <div><Link className="card-title" href={"/watch/" + video.id}>{video.title}</Link>
      <div className="card-meta"><Link href={"/channel/" + video.channels.handle}>{video.channels.name}</Link><span>·</span>{video.category}</div></div>
    </div>
  </article>;
}
export function Grid({rows,empty}: {rows: Video[]; empty?: string}) {
  return rows.length ? <div className="video-grid">{rows.map(video => <VideoCard key={video.id} video={video}/>)}</div> : <Empty title={empty ?? "Nothing here yet"} body="New uploads will appear here as soon as they’re available."/>;
}
export function Empty({title,body}: {title: string;body: string}) {
  return <div className="empty"><Compass size={26}/><h2>{title}</h2><p>{body}</p></div>;
}
export function Pagination({page,more,base}: {page: number; more: boolean; base: string}) {
  const url = (number: number) => base + (base.includes("?") ? "&" : "?") + "page=" + number;
  return (page > 1 || more) && <nav className="mt-7 flex flex-wrap gap-2.5" aria-label="Pagination">{page > 1 && <Link className="button secondary" href={url(page-1)}><ArrowLeft size={16}/> Previous</Link>}{more && <Link className="button secondary" href={url(page+1)}>Next <ArrowRight size={16}/></Link>}</nav>;
}
export function Featured({video}: {video: Video}) {
  return <section className="hero" aria-label="Featured video">
    {video.poster && <img src={video.poster} fetchPriority="high" alt=""/>}
    <div className="hero-content"><p className="eyebrow"><span/> IN THE SPOTLIGHT</p><h1>{video.title}</h1><p className="hero-description">{video.description}</p>
    <div className="hero-actions"><Link className="button primary" href={"/watch/" + video.id}><Play size={17} fill="currentColor"/> Watch film</Link>
    <Link className="hero-creator" href={"/channel/" + video.channels.handle}><Avatar channel={video.channels}/>{video.channels.name}</Link></div></div>
    <a className="hero-down" href="#latest" aria-label="Jump to latest uploads"><ArrowDown size={18}/></a>
  </section>;
}
export function Notice({message}: {message?: string}) {
  return message && <p role="status" className="notice">{message}</p>;
}
