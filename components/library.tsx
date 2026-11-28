import { redirect } from "next/navigation";
import { Grid, Pagination } from "@/components/ui";
import { checked, pageNumber, pageSize, posters } from "@/lib/data";
import { member } from "@/lib/supabase";
import type { Video } from "@/lib/samples";

const libraries = {
  subscriptions: ["Subscriptions","Recent videos from the creators you follow.","No uploads from your subscriptions yet"],
  history: ["Watch history","Videos you’ve started watching.","Your watch history is empty"],
  later: ["Watch Later","Videos you’ve saved for another time.","No saved videos yet"],
};

export async function Library({kind,searchParams}: {kind:keyof typeof libraries;searchParams:Promise<{page?:string}>}) {
  const {db,user} = await member();
  if (!db || !user) redirect("/signin?next=/" + kind);
  const [title,description,empty] = libraries[kind];
  const page = pageNumber((await searchParams).page);
  const rows = checked(await db.rpc("library_videos",{kind,skip_rows:(page-1)*pageSize,max_rows:pageSize+1})) as Video[];
  return <><h1 className="page-title">{title}</h1><p className="muted intro">{description}</p><Grid rows={await posters(rows.slice(0,pageSize))} empty={empty}/>
    <Pagination page={page} more={rows.length > pageSize} base={"/" + kind}/></>;
}
