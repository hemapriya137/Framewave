import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Grid, Notice, Pagination } from "@/components/ui";
import { Interaction } from "@/components/interactions";
import { channelDetails, checked, feed, pageNumber } from "@/lib/data";
import { member } from "@/lib/supabase";

export default async function ChannelPage({params,searchParams}: {params:Promise<{handle:string}>;searchParams:Promise<{page?:string;message?:string}>}) {
  const {handle} = await params;
  const query = await searchParams;
  const channel = await channelDetails(handle);
  if (!channel) notFound();
  const page = pageNumber(query.page);
  const next = "/channel/" + handle;
  const {db,user} = await member();
  const [{rows,more},counts,sub] = await Promise.all([
    feed({channel:channel.id,page}),
    db ? db.rpc("channel_counts",{target:channel.id}).then(checked) : {videos:1,subscribers:0},
    db && user ? db.from("subscriptions").select("channel_id").eq("user_id",user.id).eq("channel_id",channel.id).maybeSingle().then(checked) : null,
  ]);
  return <><section className="channel panel"><Avatar channel={channel}/><div><p className="eyebrow">@{handle}</p><h1 className="page-title">{channel.name}</h1><p>{channel.bio || "This creator hasn’t added a bio yet."}</p>
    <p className="muted">{counts.subscribers} {counts.subscribers === 1 ? "subscriber" : "subscribers"} · {counts.videos} {counts.videos === 1 ? "video" : "videos"}</p></div>
    {user?.id === channel.id ? <Link className="button secondary" href="/studio/channel">Edit channel</Link> :
      <Interaction action="subscribe" id={channel.id} next={next} active={!!sub}><button className="button primary" aria-pressed={!!sub}>{sub ? "Subscribed" : "Subscribe"}</button></Interaction>}
  </section><Notice message={query.message}/><div className="section-heading"><h2>Public uploads</h2></div><Grid rows={rows}/><Pagination page={page} more={more} base={next}/></>;
}
