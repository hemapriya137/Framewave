import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Featured, Grid, Pagination } from "@/components/ui";
import { feed, pageNumber } from "@/lib/data";
import { categories } from "@/lib/config";

export default async function Home({searchParams}: {searchParams: Promise<{category?: string;page?: string}>}) {
  const params = await searchParams;
  const category = categories.includes(params.category ?? "") ? params.category : undefined;
  const page = pageNumber(params.page);
  const {rows,more} = await feed({category,page});
  const featured = !category && page === 1 ? rows[0] : undefined;
  return <>
    {featured ? <Featured video={featured}/> : <h1 className="page-title">Discover</h1>}
    <nav className="filters" aria-label="Categories">{["All videos",...categories].map((label,i) => <Link key={label} aria-current={(i ? category === label : !category) ? "page" : undefined} href={i ? "/?category=" + label : "/"}>{label}</Link>)}</nav>
    <section id="latest"><div className="section-heading"><div><p className="eyebrow">THE DISCOVERY FEED</p><h2>{category ?? "Fresh on Framewave"}</h2></div><Link href="/search" className="browse-link">Browse all <ArrowUpRight size={17}/></Link></div>
      <Grid rows={featured && rows.length > 1 ? rows.slice(1) : rows} empty="No public uploads in this feed"/><Pagination page={page} more={more} base={category ? "/?category=" + category : "/"}/>
    </section>
  </>;
}
