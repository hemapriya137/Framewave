
create function public.library_videos(kind text, skip_rows integer, max_rows integer)
returns setof jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(v)||jsonb_build_object('channels',to_jsonb(c))
 from (
   select v.id,v.published_at as added from public.subscriptions s join public.videos v on v.channel_id=s.channel_id
   where kind='subscriptions' and s.user_id=auth.uid() and v.visibility='public' and not v.deleting
   union all
   select h.video_id,h.watched_at from public.watch_history h
   where kind='history' and h.user_id=auth.uid() and public.can_watch(h.video_id)
   union all
   select l.video_id,l.saved_at from public.watch_later l
   where kind='later' and l.user_id=auth.uid() and public.can_watch(l.video_id)
 ) items join public.videos v on items.id=v.id join public.channels c on v.channel_id=c.id
 order by items.added desc,v.id
 offset greatest(0,least(skip_rows,120000)) limit greatest(0,least(max_rows,50))
$$;
revoke execute on function public.library_videos(text,integer,integer) from public,anon;
grant execute on function public.library_videos(text,integer,integer) to authenticated;
grant all on public.channels,public.videos,public.likes,public.comments,public.subscriptions,
 public.watch_history,public.watch_later,public.video_views to service_role;

