import { saveChannel } from "@/app/actions";
import { studioMember } from "@/components/studio";
import { Notice } from "@/components/ui";
import { destination } from "@/lib/config";

export default async function EditChannel({searchParams}: {searchParams:Promise<{message?:string;next?:string}>}) {
  const query = await searchParams;
  const next = destination(query.next ?? "/studio");
  const {channel} = await studioMember("/studio/channel?next=" + encodeURIComponent(next),false);
  return <section className="panel form-panel wide"><h1>{channel ? "Edit channel" : "Create your channel"}</h1>
    <Notice message={query.message}/>
    <form className="stack" action={saveChannel}>
      <input type="hidden" name="next" value={next}/>
      <label>Channel name<input required name="name" defaultValue={channel?.name} maxLength={80}/></label>
      <label>Handle<input required name="handle" defaultValue={channel?.handle} pattern="[a-z0-9][a-z0-9\-]{2,29}" minLength={3} maxLength={30}/><small>3–30 lowercase letters, numbers, or hyphens.</small></label>
      <label>Bio<textarea name="bio" rows={4} maxLength={1000} defaultValue={channel?.bio}/></label>
      <label>Avatar URL <small>Optional HTTPS image URL</small><input name="avatar" type="url" maxLength={2048} defaultValue={channel?.avatar_url ?? ""}/></label>
      <button className="button primary">Save channel</button>
    </form></section>;
}
