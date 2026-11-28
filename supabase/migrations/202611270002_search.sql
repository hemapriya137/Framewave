
create function public.search_videos(phrase text, skip_rows integer, max_rows integer)
returns setof jsonb language sql stable set search_path='' as $$
 select to_jsonb(v)||jsonb_build_object('channels',to_jsonb(c))
 from public.videos v join public.channels c on c.id=v.channel_id
 where v.visibility='public' and not v.deleting and (
 strpos(lower(v.title),lower(left(phrase,120))) > 0 or
 strpos(lower(v.description),lower(left(phrase,120))) > 0 or
 strpos(lower(c.name),lower(left(phrase,120))) > 0)
 order by v.published_at desc,v.id
 offset greatest(0,least(skip_rows,120000)) limit greatest(0,least(max_rows,50))
$$;

