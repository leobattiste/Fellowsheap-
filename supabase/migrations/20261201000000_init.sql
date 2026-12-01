-- Fellowsheap initial schema
-- Apply with: supabase db push   (or paste into the Supabase SQL editor)

create extension if not exists "pgcrypto";

-- ───────── Enums ─────────
create type meeting_type   as enum ('in_person', 'video', 'voice');
create type booking_status as enum ('requested', 'confirmed', 'completed', 'declined', 'cancelled');
create type membership_plan as enum ('monthly', 'annual');
create type verification_status as enum ('unverified', 'pending', 'verified', 'rejected');
create type report_status  as enum ('open', 'reviewing', 'actioned', 'dismissed');

-- ───────── Accounts ─────────
-- One row per auth user. A person can be a Member, a Fellow, or both.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  first_name text not null default '',
  last_initial text not null default '',
  city text, state text, country text default 'US',
  birthdate date,                                  -- private; used for 18+ checks only
  verification verification_status not null default 'unverified',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.memberships (
  user_id uuid primary key references public.profiles on delete cascade,
  plan membership_plan not null,
  stripe_customer_id text,
  stripe_subscription_id text,
  current_period_end timestamptz not null,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.is_member(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships m where m.user_id = uid and m.current_period_end > now());
$$;

create or replace function public.is_admin(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = uid), false);
$$;

-- ───────── Fellow listings ─────────
create table public.activities (
  id text primary key,
  name text not null,
  blurb text,
  sort int not null default 0
);

insert into public.activities (id, name, blurb, sort) values
  ('conversation','Conversation','Casual talks and meaningful discussions',1),
  ('food','Food & Drinks','Coffee shops and dining out',2),
  ('exploration','Local Exploration','Sightseeing and discovering new places',3),
  ('events','Events','Concerts, festivals and social gatherings',4),
  ('fitness','Sports & Fitness','Gym sessions, running and sports',5),
  ('outdoors','Outdoors','Walking, hiking and outdoor activities',6),
  ('arts','Arts & Culture','Museums, galleries and creative activities',7),
  ('gaming','Gaming','Video games and board games',8),
  ('language','Language & Culture','Language practice and cultural exchange',9),
  ('learning','Learning','Reading, studying and exploring interests',10),
  ('shopping','Shopping','Shopping and visiting local markets',11),
  ('everyday','Everyday Companionship','Spending time together casually',12);

create table public.fellows (
  id uuid primary key references public.profiles on delete cascade,
  about text not null default '' check (char_length(about) <= 2000),
  photo_url text,
  gallery text[] not null default '{}' check (cardinality(gallery) <= 6),
  languages text[] not null default '{}',
  interests text[] not null default '{}',
  activities text[] not null default '{}',
  meeting_types meeting_type[] not null default '{in_person}',
  rate_in_person numeric(8,2) check (rate_in_person is null or rate_in_person >= 0),
  rate_online numeric(8,2) check (rate_online is null or rate_online >= 0),
  min_hours int not null default 1 check (min_hours between 1 and 8),
  notice_hours int not null default 12 check (notice_hours >= 0),
  travel_miles int not null default 10,
  boundaries text,
  available_days int[] not null default '{}',     -- 0 = Sunday
  start_hour int not null default 9 check (start_hour between 0 and 23),
  end_hour int not null default 21 check (end_hour between 1 and 24),
  lat double precision, lng double precision,       -- approximate; never exposed exactly
  hidden boolean not null default false,
  approved boolean not null default false,
  stripe_account_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────── Bookings ─────────
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles on delete cascade,
  fellow_id uuid not null references public.fellows on delete cascade,
  meeting_type meeting_type not null,
  starts_at timestamptz not null,
  hours int not null check (hours between 1 and 8),
  activity text references public.activities,
  note text not null default '',
  location text,                                    -- public place for in-person sessions
  hourly_rate numeric(8,2) not null,
  total numeric(10,2) generated always as (hourly_rate * hours) stored,
  status booking_status not null default 'requested',
  stripe_payment_intent text,
  created_at timestamptz not null default now(),
  check (member_id <> fellow_id),
  check (meeting_type <> 'in_person' or location is not null)
);
create index on public.bookings (fellow_id, starts_at);
create index on public.bookings (member_id, starts_at);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings on delete cascade,
  author_id uuid not null references public.profiles on delete cascade,
  subject_id uuid not null references public.profiles on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text not null default '',
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (booking_id, author_id)
);

-- ───────── Messaging ─────────
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles on delete cascade,
  fellow_id uuid not null references public.fellows on delete cascade,
  created_at timestamptz not null default now(),
  unique (member_id, fellow_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  sender_id uuid references public.profiles on delete set null,   -- null = system
  body text not null check (char_length(body) between 1 and 4000),
  booking_id uuid references public.bookings on delete set null,
  flagged boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.messages (conversation_id, created_at);

create table public.saved_fellows (
  member_id uuid references public.profiles on delete cascade,
  fellow_id uuid references public.fellows on delete cascade,
  created_at timestamptz not null default now(),
  primary key (member_id, fellow_id)
);

-- ───────── Trust & safety ─────────
create table public.blocks (
  blocker_id uuid references public.profiles on delete cascade,
  blocked_id uuid references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles on delete cascade,
  subject_id uuid not null references public.profiles on delete cascade,
  message_id uuid references public.messages on delete set null,
  booking_id uuid references public.bookings on delete set null,
  reason text not null,
  details text,
  status report_status not null default 'open',
  created_at timestamptz not null default now()
);

create table public.safety_checkins (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  contact_name text, contact_phone text,
  checked_in_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────── Public directory view ─────────
-- Only approved, visible, verified-adult Fellows; never exposes surnames, birthdates or exact location.
create or replace view public.fellow_directory with (security_invoker = false) as
select
  f.id,
  p.first_name || ' ' || p.last_initial || '.' as display_name,
  date_part('year', age(p.birthdate))::int as age,
  p.city, p.state,
  f.photo_url, f.about, f.languages, f.interests, f.activities,
  f.meeting_types::text[] as meeting_types,
  f.rate_in_person, f.rate_online, f.min_hours, f.notice_hours, f.travel_miles, f.boundaries,
  (p.verification = 'verified') as verified,
  (select round(avg(r.rating)::numeric, 1) from reviews r where r.subject_id = f.id and not r.hidden) as rating,
  (select count(*) from reviews r where r.subject_id = f.id and not r.hidden)::int as review_count,
  f.created_at, f.available_days, f.start_hour, f.end_hour
from fellows f
join profiles p on p.id = f.id
where f.approved and not f.hidden
  and p.birthdate is not null and age(p.birthdate) >= interval '18 years';

grant select on public.fellow_directory to anon, authenticated;

-- ───────── Row level security ─────────
alter table public.profiles        enable row level security;
alter table public.memberships     enable row level security;
alter table public.activities      enable row level security;
alter table public.fellows         enable row level security;
alter table public.bookings        enable row level security;
alter table public.reviews         enable row level security;
alter table public.conversations   enable row level security;
alter table public.messages        enable row level security;
alter table public.saved_fellows   enable row level security;
alter table public.blocks          enable row level security;
alter table public.reports         enable row level security;
alter table public.safety_checkins enable row level security;

create policy "own profile" on public.profiles for select using (id = auth.uid() or public.is_admin(auth.uid()));
create policy "update own profile" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and is_admin = (select is_admin from profiles where id = auth.uid()));

create policy "own membership" on public.memberships for select using (user_id = auth.uid());
-- memberships are written only by the Stripe webhook (service role)

create policy "activities readable" on public.activities for select using (true);

create policy "own listing" on public.fellows for select using (id = auth.uid() or public.is_admin(auth.uid()));
create policy "insert own listing" on public.fellows for insert with check (id = auth.uid());
create policy "update own listing" on public.fellows for update using (id = auth.uid())
  with check (id = auth.uid());

create policy "booking parties read" on public.bookings for select
  using (auth.uid() in (member_id, fellow_id) or public.is_admin(auth.uid()));
create policy "members request bookings" on public.bookings for insert
  with check (member_id = auth.uid() and public.is_member(auth.uid()) and status = 'requested'
    and not exists (select 1 from blocks b where (b.blocker_id = fellow_id and b.blocked_id = auth.uid()) or (b.blocker_id = auth.uid() and b.blocked_id = fellow_id)));
create policy "parties update bookings" on public.bookings for update using (auth.uid() in (member_id, fellow_id));

create policy "reviews readable by members" on public.reviews for select
  using (not hidden and (public.is_member(auth.uid()) or subject_id = auth.uid() or author_id = auth.uid()));
create policy "review completed bookings" on public.reviews for insert with check (
  author_id = auth.uid() and exists (
    select 1 from bookings b where b.id = booking_id and b.status = 'completed'
      and auth.uid() in (b.member_id, b.fellow_id)
      and subject_id = case when auth.uid() = b.member_id then b.fellow_id else b.member_id end));

create policy "conversation parties" on public.conversations for select using (auth.uid() in (member_id, fellow_id));
create policy "message parties read" on public.messages for select using (
  exists (select 1 from conversations c where c.id = conversation_id and auth.uid() in (c.member_id, c.fellow_id)));

create policy "own saved" on public.saved_fellows for all using (member_id = auth.uid()) with check (member_id = auth.uid() and public.is_member(auth.uid()));
create policy "own blocks" on public.blocks for all using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
create policy "file reports" on public.reports for insert with check (reporter_id = auth.uid());
create policy "admins read reports" on public.reports for select using (public.is_admin(auth.uid()) or reporter_id = auth.uid());
create policy "admins update reports" on public.reports for update using (public.is_admin(auth.uid()));
create policy "own checkins" on public.safety_checkins for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ───────── RPCs used by the app ─────────
-- Members (or the Fellow replying) send messages; free Fellows may reply without a membership.
create or replace function public.send_message(p_fellow_id uuid, p_body text, p_sender uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare conv uuid; me uuid := auth.uid(); msg uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  if exists (select 1 from blocks where (blocker_id = p_fellow_id and blocked_id = me) or (blocker_id = me and blocked_id = p_fellow_id)) then
    raise exception 'blocked';
  end if;
  select id into conv from conversations where member_id = me and fellow_id = p_fellow_id;
  if conv is null then
    if not is_member(me) then raise exception 'membership required to start a conversation'; end if;
    insert into conversations (member_id, fellow_id) values (me, p_fellow_id) returning id into conv;
  end if;
  insert into messages (conversation_id, sender_id, body,
    flagged) values (conv, me, p_body,
    p_body ~* '(venmo|cash ?app|zelle|paypal|whatsapp|telegram|\d{3}[\s.-]?\d{3}[\s.-]?\d{4})')
  returning id into msg;
  return msg;
end $$;

create or replace function public.upsert_my_listing(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into fellows (id, about, languages, interests, activities, meeting_types, rate_in_person, rate_online,
    min_hours, notice_hours, travel_miles, boundaries, available_days, start_hour, end_hour)
  values (auth.uid(), p->>'about',
    array(select jsonb_array_elements_text(p->'languages')),
    array(select jsonb_array_elements_text(p->'interests')),
    array(select jsonb_array_elements_text(p->'activities')),
    array(select jsonb_array_elements_text(p->'meeting_types'))::meeting_type[],
    (p->>'rate_in_person')::numeric, (p->>'rate_online')::numeric,
    (p->>'min_hours')::int, (p->>'notice_hours')::int, (p->>'travel_miles')::int, p->>'boundaries',
    array(select jsonb_array_elements_text(p->'available_days'))::int[], (p->>'start_hour')::int, (p->>'end_hour')::int)
  on conflict (id) do update set
    about = excluded.about, languages = excluded.languages, interests = excluded.interests, activities = excluded.activities,
    meeting_types = excluded.meeting_types, rate_in_person = excluded.rate_in_person, rate_online = excluded.rate_online,
    min_hours = excluded.min_hours, notice_hours = excluded.notice_hours, travel_miles = excluded.travel_miles,
    boundaries = excluded.boundaries, available_days = excluded.available_days, start_hour = excluded.start_hour,
    end_hour = excluded.end_hour, updated_at = now();
end $$;

-- New auth users get a profile row automatically.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare full text := coalesce(new.raw_user_meta_data->>'full_name', '');
begin
  insert into profiles (id, first_name, last_initial)
  values (new.id, split_part(full, ' ', 1), left(nullif(split_part(full, ' ', 2), ''), 1));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Photo storage
insert into storage.buckets (id, name, public) values ('fellow-photos', 'fellow-photos', true) on conflict do nothing;
create policy "fellows upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'fellow-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fellows manage own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'fellow-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Price is always taken from the Fellow's listing, never from the client.
create or replace function public.set_booking_rate() returns trigger
language plpgsql security definer set search_path = public as $$
declare r numeric;
begin
  select case when new.meeting_type = 'in_person' then rate_in_person else rate_online end
    into r from fellows where id = new.fellow_id and approved and not hidden;
  if r is null then raise exception 'Fellow is not bookable for this meeting type'; end if;
  new.hourly_rate := r;
  return new;
end $$;
create trigger bookings_set_rate before insert on public.bookings
  for each row execute function public.set_booking_rate();
