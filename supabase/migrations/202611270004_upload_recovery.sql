create table public.cancelled_uploads (
  owner_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null,
  primary key (owner_id,video_id)
);

alter table public.cancelled_uploads enable row level security;
revoke all on public.cancelled_uploads from anon,authenticated;

create function public.cancel_upload(owner_id uuid, video_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  -- Finalization and cancellation must agree before Storage cleanup starts.
  perform pg_advisory_xact_lock(hashtextextended($2::text,0));
  if exists(select from public.videos v where v.id=$2 and v.channel_id=$1) then
    return false;
  end if;
  insert into public.cancelled_uploads values ($1,$2) on conflict do nothing;
  return true;
end;
$$;
revoke execute on function public.cancel_upload(uuid,uuid) from public,anon,authenticated;
grant execute on function public.cancel_upload(uuid,uuid) to service_role;

create function public.check_upload_cancellation() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.id::text,0));
  if exists(select from public.cancelled_uploads c where c.video_id=new.id and c.owner_id=new.channel_id) then
    raise exception 'The upload was cancelled';
  end if;
  return new;
end;
$$;
revoke execute on function public.check_upload_cancellation() from public,anon,authenticated;

create trigger check_upload_cancellation before insert on public.videos
for each row execute function public.check_upload_cancellation();

