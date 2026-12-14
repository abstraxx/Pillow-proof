-- Pillow Proof: accounts, credits, clips, and the private photo and video buckets.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  credits integer not null default 1 check (credits >= 0), -- one free clip to try it
  created_at timestamptz not null default now()
);

create table public.clips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'queued' check (status in ('queued', 'rendering', 'done', 'failed')),
  photo_path text,
  options jsonb not null,
  prompt text not null,
  model text not null,
  fal_request_id text,
  fal_status_url text,
  fal_response_url text,
  video_path text,
  error text,
  refunded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clips_user_idx on public.clips (user_id, created_at desc);

-- Store events already counted, so a repeated webhook never adds credits twice.
create table public.purchase_events (
  event_id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null,
  credits integer not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.clips enable row level security;
alter table public.purchase_events enable row level security;

-- Parents can read their own rows. Only the server functions (service role) write.
create policy "read own profile" on public.profiles for select using (auth.uid() = id);
create policy "read own clips" on public.clips for select using (auth.uid() = user_id);

-- Every new account (anonymous included) gets a profile.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Take one credit if there is one. Returns the new balance, or null when empty.
create function public.spend_credit(uid uuid) returns integer
language sql security definer set search_path = '' as $$
  update public.profiles set credits = credits - 1 where id = uid and credits > 0 returning credits;
$$;

create function public.add_credits(uid uuid, n integer) returns integer
language sql security definer set search_path = '' as $$
  update public.profiles set credits = credits + n where id = uid returning credits;
$$;

revoke execute on function public.spend_credit(uuid) from public, anon, authenticated;
revoke execute on function public.add_credits(uuid, integer) from public, anon, authenticated;

-- Private buckets. Room photos are deleted as soon as the clip is made.
insert into storage.buckets (id, name, public) values ('room-photos', 'room-photos', false), ('clips', 'clips', false);

create policy "upload own room photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'room-photos' and (storage.foldername(name))[1] = auth.uid()::text);
