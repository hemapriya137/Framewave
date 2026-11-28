
create type public.video_visibility as enum ('draft','unlisted','public');
create table public.channels (
 id uuid primary key references auth.users(id) on delete cascade,
 handle text unique not null check (handle ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
 name text not null check (char_length(trim(name)) between 1 and 80),
 bio text not null default '' check (char_length(bio) <= 1000),
 avatar_url text check (char_length(avatar_url) <= 2048 and avatar_url ~ '^https://')
);
create table public.videos (
 id uuid primary key,
 channel_id uuid not null references public.channels(id) on delete cascade,
 title text not null check (char_length(trim(title)) between 1 and 120),
 description text not null default '' check (char_length(description) <= 5000),
 category text not null check (category in ('Film','Design','Travel','Music','Technology','Culture')),
 video_path text not null unique,
 thumb_path text unique,
 duration int not null check (duration between 1 and 86400),
 visibility public.video_visibility not null default 'draft',
 created_at timestamptz not null default now(),
 published_at timestamptz,
 deleting boolean not null default false
);
create table public.likes (
 user_id uuid default auth.uid() references auth.users(id) on delete cascade,
 video_id uuid references public.videos(id) on delete cascade,
 primary key (user_id,video_id)
);
create table public.comments (
 id uuid primary key default gen_random_uuid(),
 user_id uuid default auth.uid() not null references auth.users(id) on delete cascade,
 video_id uuid not null references public.videos(id) on delete cascade,
 body text not null check (char_length(trim(body)) between 1 and 1000),
 created_at timestamptz not null default now()
);
create table public.subscriptions (
 user_id uuid default auth.uid() references auth.users(id) on delete cascade,
 channel_id uuid references public.channels(id) on delete cascade,
 primary key (user_id,channel_id),
 check (user_id <> channel_id)
);
create table public.watch_history (
 user_id uuid default auth.uid() references auth.users(id) on delete cascade,
 video_id uuid references public.videos(id) on delete cascade,
 watched_at timestamptz not null default now(),
 primary key (user_id,video_id)
);
create table public.watch_later (
 user_id uuid default auth.uid() references auth.users(id) on delete cascade,
 video_id uuid references public.videos(id) on delete cascade,
 saved_at timestamptz not null default now(),
 primary key (user_id,video_id)
);
create table public.video_views (
 video_id uuid references public.videos(id) on delete cascade,
 viewer text,
 day date default (now() at time zone 'UTC')::date,
 primary key (video_id,viewer,day)
);
create index videos_feed on public.videos(published_at desc,id) where visibility='public' and not deleting;
create index videos_channel on public.videos(channel_id,published_at desc);
create index likes_video on public.likes(video_id);
create index comments_video on public.comments(video_id,created_at desc);
create index subscriptions_channel on public.subscriptions(channel_id);
create index history_recent on public.watch_history(user_id,watched_at desc);
create index later_recent on public.watch_later(user_id,saved_at desc);

alter table public.channels enable row level security;
alter table public.videos enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.watch_history enable row level security;
alter table public.watch_later enable row level security;
alter table public.video_views enable row level security;

create policy channels_read on public.channels for select using (true);
create policy channels_create on public.channels for insert to authenticated with check (id = auth.uid());
create policy channels_edit on public.channels for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy videos_read on public.videos for select using ((visibility='public' and not deleting) or channel_id=auth.uid());

create function public.can_watch(target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.videos where id=target and not deleting and (visibility <> 'draft' or channel_id=auth.uid()))
$$;
create policy likes_read on public.likes for select to authenticated using (user_id=auth.uid());
create policy likes_add on public.likes for insert to authenticated with check (user_id=auth.uid() and public.can_watch(video_id));
create policy likes_remove on public.likes for delete to authenticated using (user_id=auth.uid());
create policy comments_add on public.comments for insert to authenticated with check (user_id=auth.uid() and public.can_watch(video_id));
create policy subscriptions_read on public.subscriptions for select to authenticated using (user_id=auth.uid());
create policy subscriptions_add on public.subscriptions for insert to authenticated with check (user_id=auth.uid());
create policy subscriptions_remove on public.subscriptions for delete to authenticated using (user_id=auth.uid());
create policy history_read on public.watch_history for select to authenticated using (user_id=auth.uid());
create policy later_read on public.watch_later for select to authenticated using (user_id=auth.uid());
create policy later_add on public.watch_later for insert to authenticated with check (user_id=auth.uid() and public.can_watch(video_id));
create policy later_remove on public.watch_later for delete to authenticated using (user_id=auth.uid());
revoke all on public.channels,public.videos,public.likes,public.comments,public.subscriptions,public.watch_history,public.watch_later,public.video_views from anon, authenticated;
grant select on public.channels,public.videos to anon,authenticated;
grant insert,update on public.channels to authenticated;
grant select,insert,delete on public.likes,public.subscriptions,public.watch_later to authenticated;
grant select on public.watch_history to authenticated;
grant insert (video_id, body) on public.comments to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('framewave-media','framewave-media',false,41943040,array['video/mp4','video/webm','image/jpeg','image/png','image/webp']);
create policy upload_own_media on storage.objects for insert to authenticated with check (
 bucket_id='framewave-media' and (storage.foldername(name))[1]=auth.uid()::text
 and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/(video\.(mp4|webm)|poster\.(jpg|png|webp))$'
 and exists(select from public.channels where id=auth.uid())
);

create function public.video_details(target uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(v) || jsonb_build_object('channels',to_jsonb(c),
 'views',(select count(*) from public.video_views where video_id=v.id),
 'likes',(select count(*) from public.likes where video_id=v.id),
 'comments',coalesce((select jsonb_agg(to_jsonb(x)) from (
 select a.id,a.body,a.created_at,coalesce(ch.name,'Framewave member') as author from public.comments a
 left join public.channels ch on ch.id=a.user_id where a.video_id=v.id order by a.created_at desc limit 50
 ) x),'[]'::jsonb))
 from public.videos v join public.channels c on c.id=v.channel_id
 where v.id=target and public.can_watch(v.id)
$$;
create function public.channel_counts(target uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('subscribers',(select count(*) from public.subscriptions where channel_id=target),
 'videos',(select count(*) from public.videos where channel_id=target and visibility='public' and not deleting))
$$;
create function public.record_playback(target uuid, viewer_key text, account uuid) returns void language plpgsql security definer set search_path='' as $$
 begin
  if not exists(select from public.videos where id=target and not deleting and (visibility <> 'draft' or channel_id=account)) then return; end if;
  if account is not null then
   insert into public.watch_history(user_id,video_id) values(account,target)
   on conflict(user_id,video_id) do update set watched_at=now();
  end if;
  if exists(select from public.videos where id=target and visibility <> 'draft' and not deleting) then
   insert into public.video_views(video_id,viewer) values(target,viewer_key) on conflict do nothing;
  end if;
 end;
$$;
revoke execute on function public.record_playback(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.record_playback(uuid,text,uuid) to service_role;

