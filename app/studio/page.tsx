import Link from "next/link";
import { Plus } from "lucide-react";
import { studioMember } from "@/components/studio";
import { Empty, Pagination } from "@/components/ui";
import { checked, pageNumber, pageSize } from "@/lib/data";

export default async function Studio({searchParams}: {searchParams:Promise<{page?:string}>}) {
  const {db,user,channel} = await studioMember("/studio");
  const page = pageNumber((await searchParams).page);
  const start = (page-1)*pageSize;
  const result = await db.from("videos").select("id,title,visibility,deleting,created_at",{count:"exact"})
    .eq("channel_id",user.id).order("created_at",{ascending:false}).order("id").range(start,start+pageSize);
  const rows = checked(result) ?? [];
  return <><div className="section-heading studio-heading"><div><p className="eyebrow">CREATOR STUDIO</p><h1 className="page-title">{channel?.name}</h1><p className="muted">{result.count ?? 0} videos</p></div>
    <div className="watch-actions"><Link className="button secondary" href="/studio/channel">Edit channel</Link><Link className="button primary" href="/studio/upload"><Plus size={17}/> Upload video</Link></div></div>
   {rows.length ? <div className="studio-list">{rows.slice(0,pageSize).map(row => <article className="panel studio-item" key={row.id}><div><h2>{row.title}</h2><p className="muted">{row.deleting ? "Deletion pending" : row.visibility}</p></div>
      {!row.deleting && <Link className="button secondary" href={"/watch/" + row.id}>Preview</Link>}
      <Link className="button secondary" href={"/studio/" + row.id}>{row.deleting ? "Finish deletion" : "Edit video"}</Link></article>)}</div>
      : <Empty title="Your studio is empty" body="Upload a video to start building your catalog."/>}
    <Pagination page={page} more={rows.length > pageSize} base="/studio"/></>;
}
