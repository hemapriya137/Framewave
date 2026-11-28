import { studioMember } from "@/components/studio";
import { UploadForm } from "@/components/upload";
import { uploadLimit } from "@/lib/config";

export default async function UploadPage() {
  const {user} = await studioMember("/studio/upload");
  return <section className="panel form-panel wide"><h1>Upload a video</h1><p className="muted">Choose an MP4 or WebM file up to {uploadLimit} MB.</p>
    <UploadForm owner={user.id} limit={uploadLimit}/>
  </section>;
}
