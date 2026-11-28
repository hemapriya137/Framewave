import Link from "next/link";
import { notFound } from "next/navigation";
import { editVideo } from "@/app/actions";
import { studioMember } from "@/components/studio";
import { Category, Visibility } from "@/components/video-fields";
import { DeleteVideo } from "@/components/delete";
import { Notice } from "@/components/ui";
import { checked } from "@/lib/data";
import { uuid } from "@/lib/config";

export default async function EditPage({params,searchParams}: {params:Promise<{id:string}>;searchParams:Promise<{message?:string}>}) {
  const {id} = await params;
  if (!uuid.test(id)) notFound();
  const {db,user} = await studioMember("/studio/" + id,false);
  const video = checked(await db.from("videos").select("*").eq("id",id).eq("channel_id",user.id).maybeSingle());
  if (!video) notFound();
  return <section className="panel form-panel wide"><h1>{video.deleting ? "Finish deletion" : "Edit video"}</h1><Notice message={(await searchParams).message}/>
    {video.deleting ? <p>Retry deletion to finish removing “{video.title}”.</p> :
      <form action={editVideo} className="stack"><input type="hidden" name="id" value={id}/>
        <label>Title<input required name="title" defaultValue={video.title} maxLength={120}/></label>
        <label>Description<textarea name="description" defaultValue={video.description} maxLength={5000} rows={5}/></label>
        <Category value={video.category}/><Visibility value={video.visibility}/>
        <div className="watch-actions"><button className="button primary">Save changes</button><Link className="button secondary" href={"/watch/" + id}>Preview video</Link></div>
      </form>}
    <DeleteVideo id={id}/>
  </section>;
}
