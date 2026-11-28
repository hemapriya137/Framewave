import { Grid, Pagination, SearchBox } from "@/components/ui";
import { feed, pageNumber } from "@/lib/data";

export default async function SearchPage({searchParams}: {searchParams: Promise<{q?: string;page?: string}>}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0,120) : "";
  const page = pageNumber(params.page);
  const {rows,more} = await feed({q,page});
  return <><h1 className="page-title">{q ? "Search results" : "Browse videos"}</h1><div className="local-search"><SearchBox query={q}/></div>
  {q && <p className="muted">Results for “{q}”</p>}<Grid rows={rows} empty={q ? "No matching videos" : "No videos published yet"}/><Pagination page={page} more={more} base={"/search?q=" + encodeURIComponent(q)}/></>;
}
