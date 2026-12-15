-- Вайбспот — схема Supabase (Postgres + RLS + Realtime).
-- Платные сервисы не нужны: достаточно бесплатного проекта Supabase.
--
-- Правило дня рождения
-- Именинник (organizer_id события) не видит ни кто занял подарок,
-- ни какие подарки уже заняты. Статус брони живёт только в
-- wishlist_reservations. На wishlist_items нет колонки «занято».
-- У организатора нет политики SELECT на брони. Realtime эту таблицу
-- не публикует, чтобы хост не узнал о бронях из канала.
-- Гости видят факт брони через wishlist_for_viewer (taken/mine),
-- колонка reserved_by из API им не отдаётся.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  handle text unique,
  bio text not null default '',
  city text not null default 'Москва',
  values text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  values text[] not null default '{}',
  organizer_id uuid not null references public.profiles (id),
  is_open boolean not null default true,
  cover jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.community_pages (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  kind text not null check (kind in ('overview', 'post')),
  title text not null,
  body text not null default '',
  sort_order int not null default 0
);

create table if not exists public.community_members (
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table if not exists public.community_join_requests (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  unique (community_id, user_id)
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  community_id uuid references public.communities (id) on delete set null,
  organizer_id uuid not null references public.profiles (id),
  title text not null,
  description text not null default '',
  template text not null,
  is_open boolean not null default true,
  starts_at timestamptz not null,
  place_label text,
  metro text,
  lon double precision,
  lat double precision,
  is_online boolean not null default false,
  address text,
  created_at timestamptz not null default now()
);

create table if not exists public.event_attendees (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table if not exists public.event_join_requests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events (id) on delete cascade,
  admin_id uuid not null references public.profiles (id)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  author_id uuid references public.profiles (id),
  kind text not null check (kind in ('text', 'system', 'join-request', 'poll', 'expenses', 'checklist')),
  body text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events (id) on delete cascade,
  question text not null
);

create table if not exists public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls (id) on delete cascade,
  label text not null,
  sort_order int not null default 0
);

create table if not exists public.poll_votes (
  option_id uuid not null references public.poll_options (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (option_id, user_id)
);

create table if not exists public.expense_sheets (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events (id) on delete cascade,
  title text not null,
  total_rub int not null check (total_rub >= 0)
);

create table if not exists public.expense_payments (
  sheet_id uuid not null references public.expense_sheets (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (sheet_id, user_id)
);

create table if not exists public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  label text not null,
  done boolean not null default false,
  sort_order int not null default 0
);

-- Названия желаний. Здесь нет признака «занято» — иначе именинник увидел бы его.
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  title text not null,
  sort_order int not null default 0
);

-- Скрыто от именинника политиками ниже и отзывом колонки reserved_by.
create table if not exists public.wishlist_reservations (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null unique references public.wishlist_items (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  reserved_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (event_id, reserved_by)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('user', 'community')),
  target_id uuid not null,
  event_id uuid references public.events (id) on delete set null,
  role text not null check (role in ('organizer', 'participant', 'community')),
  stars int not null check (stars between 1 and 5),
  body text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  community_id uuid references public.communities (id) on delete set null,
  title text not null,
  body text not null,
  happened_on date not null
);

create index if not exists community_pages_order_idx on public.community_pages (community_id, sort_order);
create index if not exists events_starts_idx on public.events (starts_at);
create index if not exists chat_messages_chat_idx on public.chat_messages (chat_id, created_at);
create index if not exists wishlist_items_event_idx on public.wishlist_items (event_id, sort_order);

-- ---------------------------------------------------------------------------
-- Helpers. security definer, чтобы политики не зацикливались на RLS.
-- ---------------------------------------------------------------------------

create or replace function public.is_community_member(cid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.community_members m
    where m.community_id = cid and m.user_id = uid
  );
$$;

create or replace function public.is_event_attendee(eid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.event_attendees a
    where a.event_id = eid and a.user_id = uid
  );
$$;

create or replace function public.is_event_organizer(eid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.events e
    where e.id = eid and e.organizer_id = uid
  );
$$;

create or replace function public.is_chat_admin(cid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.chats c
    where c.id = cid and c.admin_id = uid
  );
$$;

-- Для именинника taken = null на всех строках: нельзя понять, что уже занято.
-- Для гостя taken/mine без чужого имени.
create or replace function public.wishlist_for_viewer(eid uuid)
returns table (id uuid, title text, sort_order int, taken boolean, mine boolean)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  host boolean;
begin
  host := public.is_event_organizer(eid, auth.uid());
  if host then
    return query
      select w.id, w.title, w.sort_order, null::boolean, false
      from public.wishlist_items w
      where w.event_id = eid
      order by w.sort_order, w.title;
    return;
  end if;
  if not public.is_event_attendee(eid, auth.uid()) then
    return;
  end if;
  return query
    select
      w.id,
      w.title,
      w.sort_order,
      (r.id is not null),
      (r.reserved_by = auth.uid())
    from public.wishlist_items w
    left join public.wishlist_reservations r on r.item_id = w.id
    where w.event_id = eid
    order by w.sort_order, w.title;
end;
$$;

create or replace function public.reserve_wishlist_item(item uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  eid uuid;
begin
  select event_id into eid from public.wishlist_items where id = item;
  if eid is null then
    raise exception 'gift not found';
  end if;
  if public.is_event_organizer(eid, auth.uid()) then
    raise exception 'host cannot reserve gifts';
  end if;
  if not public.is_event_attendee(eid, auth.uid()) then
    raise exception 'not a guest';
  end if;
  if exists (
    select 1 from public.wishlist_reservations r
    where r.event_id = eid and r.reserved_by = auth.uid()
  ) then
    raise exception 'one gift per guest';
  end if;
  insert into public.wishlist_reservations (item_id, event_id, reserved_by)
  values (item, eid, auth.uid());
end;
$$;

create or replace function public.release_my_wishlist_item(item uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.wishlist_reservations
  where item_id = item and reserved_by = auth.uid();
end;
$$;

create or replace function public.forbid_host_reservation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_event_organizer(new.event_id, new.reserved_by) then
    raise exception 'host cannot reserve gifts';
  end if;
  return new;
end;
$$;

drop trigger if exists wishlist_no_host on public.wishlist_reservations;
create trigger wishlist_no_host
before insert on public.wishlist_reservations
for each row execute function public.forbid_host_reservation();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, handle)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', 'Участник'), split_part(new.id::text, '-', 1))
  on conflict (id) do nothing;
  return new;
end;
$$;

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'auth' and table_name = 'users'
  ) then
    execute 'drop trigger if exists on_auth_user_created on auth.users';
    execute 'create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user()';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.communities enable row level security;
alter table public.community_pages enable row level security;
alter table public.community_members enable row level security;
alter table public.community_join_requests enable row level security;
alter table public.events enable row level security;
alter table public.event_attendees enable row level security;
alter table public.event_join_requests enable row level security;
alter table public.chats enable row level security;
alter table public.chat_messages enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;
alter table public.expense_sheets enable row level security;
alter table public.expense_payments enable row level security;
alter table public.checklist_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.wishlist_reservations enable row level security;
alter table public.reviews enable row level security;
alter table public.blocks enable row level security;
alter table public.stories enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
for select to authenticated
using (not exists (
  select 1 from public.blocks b
  where b.blocker_id = auth.uid() and b.blocked_id = profiles.id
));

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
for insert to authenticated
with check (id = auth.uid());

drop policy if exists communities_select on public.communities;
create policy communities_select on public.communities
for select to authenticated using (true);

drop policy if exists communities_insert on public.communities;
create policy communities_insert on public.communities
for insert to authenticated
with check (organizer_id = auth.uid());

drop policy if exists communities_update on public.communities;
create policy communities_update on public.communities
for update to authenticated
using (organizer_id = auth.uid())
with check (organizer_id = auth.uid());

drop policy if exists community_pages_select on public.community_pages;
create policy community_pages_select on public.community_pages
for select to authenticated
using (
  kind = 'overview'
  or exists (
    select 1 from public.communities c
    where c.id = community_pages.community_id
      and (
        c.is_open
        or c.organizer_id = auth.uid()
        or public.is_community_member(c.id, auth.uid())
      )
  )
);

drop policy if exists community_pages_write on public.community_pages;
create policy community_pages_write on public.community_pages
for all to authenticated
using (exists (
  select 1 from public.communities c
  where c.id = community_pages.community_id and c.organizer_id = auth.uid()
))
with check (exists (
  select 1 from public.communities c
  where c.id = community_pages.community_id and c.organizer_id = auth.uid()
));

drop policy if exists community_members_select on public.community_members;
create policy community_members_select on public.community_members
for select to authenticated using (true);

drop policy if exists community_members_insert on public.community_members;
create policy community_members_insert on public.community_members
for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.communities c
    where c.id = community_id and (c.is_open or c.organizer_id = auth.uid())
  )
);

drop policy if exists community_members_delete on public.community_members;
create policy community_members_delete on public.community_members
for delete to authenticated
using (
  user_id = auth.uid()
  or exists (
    select 1 from public.communities c
    where c.id = community_id and c.organizer_id = auth.uid()
  )
);

drop policy if exists community_requests_select on public.community_join_requests;
create policy community_requests_select on public.community_join_requests
for select to authenticated
using (
  user_id = auth.uid()
  or exists (
    select 1 from public.communities c
    where c.id = community_id and c.organizer_id = auth.uid()
  )
);

drop policy if exists community_requests_insert on public.community_join_requests;
create policy community_requests_insert on public.community_join_requests
for insert to authenticated
with check (
  user_id = auth.uid()
  and not exists (
    select 1 from public.communities c
    where c.id = community_id and c.organizer_id = auth.uid()
  )
);

drop policy if exists community_requests_update on public.community_join_requests;
create policy community_requests_update on public.community_join_requests
for update to authenticated
using (exists (
  select 1 from public.communities c
  where c.id = community_id and c.organizer_id = auth.uid()
))
with check (exists (
  select 1 from public.communities c
  where c.id = community_id and c.organizer_id = auth.uid()
));

drop policy if exists events_select on public.events;
create policy events_select on public.events
for select to authenticated using (true);

drop policy if exists events_insert on public.events;
create policy events_insert on public.events
for insert to authenticated
with check (organizer_id = auth.uid());

drop policy if exists events_update on public.events;
create policy events_update on public.events
for update to authenticated
using (organizer_id = auth.uid())
with check (organizer_id = auth.uid());

drop policy if exists attendees_select on public.event_attendees;
create policy attendees_select on public.event_attendees
for select to authenticated using (true);

drop policy if exists attendees_insert on public.event_attendees;
create policy attendees_insert on public.event_attendees
for insert to authenticated
with check (
  (user_id = auth.uid() and exists (
    select 1 from public.events e where e.id = event_id and e.is_open
  ))
  or public.is_event_organizer(event_id, auth.uid())
  or exists (
    select 1 from public.chats c
    where c.event_id = event_attendees.event_id and c.admin_id = auth.uid()
  )
);

drop policy if exists event_requests_select on public.event_join_requests;
create policy event_requests_select on public.event_join_requests
for select to authenticated
using (
  user_id = auth.uid()
  or public.is_event_organizer(event_id, auth.uid())
  or exists (
    select 1 from public.chats c
    where c.event_id = event_join_requests.event_id and c.admin_id = auth.uid()
  )
);

drop policy if exists event_requests_insert on public.event_join_requests;
create policy event_requests_insert on public.event_join_requests
for insert to authenticated
with check (user_id = auth.uid() and not public.is_event_organizer(event_id, auth.uid()));

drop policy if exists event_requests_update on public.event_join_requests;
create policy event_requests_update on public.event_join_requests
for update to authenticated
using (exists (
  select 1 from public.chats c
  where c.event_id = event_join_requests.event_id and c.admin_id = auth.uid()
))
with check (exists (
  select 1 from public.chats c
  where c.event_id = event_join_requests.event_id and c.admin_id = auth.uid()
));

drop policy if exists chats_select on public.chats;
create policy chats_select on public.chats
for select to authenticated
using (
  public.is_event_attendee(event_id, auth.uid())
  or public.is_event_organizer(event_id, auth.uid())
);

drop policy if exists chats_insert on public.chats;
create policy chats_insert on public.chats
for insert to authenticated
with check (public.is_event_organizer(event_id, auth.uid()) and admin_id = auth.uid());

drop policy if exists chats_transfer on public.chats;
create policy chats_transfer on public.chats
for update to authenticated
using (admin_id = auth.uid())
with check (public.is_event_attendee(event_id, admin_id));

drop policy if exists messages_select on public.chat_messages;
create policy messages_select on public.chat_messages
for select to authenticated
using (exists (
  select 1 from public.chats c
  where c.id = chat_messages.chat_id
    and (
      public.is_event_attendee(c.event_id, auth.uid())
      or public.is_event_organizer(c.event_id, auth.uid())
    )
));

drop policy if exists messages_insert on public.chat_messages;
create policy messages_insert on public.chat_messages
for insert to authenticated
with check (
  author_id = auth.uid()
  and exists (
    select 1 from public.chats c
    where c.id = chat_id and public.is_event_attendee(c.event_id, auth.uid())
  )
);

drop policy if exists polls_select on public.polls;
create policy polls_select on public.polls
for select to authenticated
using (public.is_event_attendee(event_id, auth.uid()) or public.is_event_organizer(event_id, auth.uid()));

drop policy if exists polls_write on public.polls;
create policy polls_write on public.polls
for all to authenticated
using (public.is_event_organizer(event_id, auth.uid()))
with check (public.is_event_organizer(event_id, auth.uid()));

drop policy if exists poll_options_select on public.poll_options;
create policy poll_options_select on public.poll_options
for select to authenticated
using (exists (
  select 1 from public.polls p
  where p.id = poll_options.poll_id
    and (public.is_event_attendee(p.event_id, auth.uid()) or public.is_event_organizer(p.event_id, auth.uid()))
));

drop policy if exists poll_options_write on public.poll_options;
create policy poll_options_write on public.poll_options
for all to authenticated
using (exists (
  select 1 from public.polls p
  where p.id = poll_options.poll_id and public.is_event_organizer(p.event_id, auth.uid())
))
with check (exists (
  select 1 from public.polls p
  where p.id = poll_options.poll_id and public.is_event_organizer(p.event_id, auth.uid())
));

drop policy if exists poll_votes_select on public.poll_votes;
create policy poll_votes_select on public.poll_votes
for select to authenticated
using (exists (
  select 1 from public.poll_options o
  join public.polls p on p.id = o.poll_id
  where o.id = poll_votes.option_id
    and (public.is_event_attendee(p.event_id, auth.uid()) or public.is_event_organizer(p.event_id, auth.uid()))
));

drop policy if exists poll_votes_write on public.poll_votes;
create policy poll_votes_write on public.poll_votes
for all to authenticated
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.poll_options o
    join public.polls p on p.id = o.poll_id
    where o.id = poll_votes.option_id and public.is_event_attendee(p.event_id, auth.uid())
  )
);

drop policy if exists expenses_select on public.expense_sheets;
create policy expenses_select on public.expense_sheets
for select to authenticated
using (public.is_event_attendee(event_id, auth.uid()) or public.is_event_organizer(event_id, auth.uid()));

drop policy if exists expenses_write on public.expense_sheets;
create policy expenses_write on public.expense_sheets
for all to authenticated
using (public.is_event_organizer(event_id, auth.uid()))
with check (public.is_event_organizer(event_id, auth.uid()));

drop policy if exists payments_select on public.expense_payments;
create policy payments_select on public.expense_payments
for select to authenticated
using (exists (
  select 1 from public.expense_sheets s
  where s.id = expense_payments.sheet_id
    and (public.is_event_attendee(s.event_id, auth.uid()) or public.is_event_organizer(s.event_id, auth.uid()))
));

drop policy if exists payments_write on public.expense_payments;
create policy payments_write on public.expense_payments
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists checklist_select on public.checklist_items;
create policy checklist_select on public.checklist_items
for select to authenticated
using (public.is_event_attendee(event_id, auth.uid()) or public.is_event_organizer(event_id, auth.uid()));

drop policy if exists checklist_insert on public.checklist_items;
create policy checklist_insert on public.checklist_items
for insert to authenticated
with check (public.is_event_organizer(event_id, auth.uid()));

drop policy if exists checklist_update on public.checklist_items;
create policy checklist_update on public.checklist_items
for update to authenticated
using (public.is_event_attendee(event_id, auth.uid()) or public.is_event_organizer(event_id, auth.uid()))
with check (public.is_event_attendee(event_id, auth.uid()) or public.is_event_organizer(event_id, auth.uid()));

drop policy if exists wishlist_items_select on public.wishlist_items;
create policy wishlist_items_select on public.wishlist_items
for select to authenticated
using (
  public.is_event_attendee(event_id, auth.uid())
  or public.is_event_organizer(event_id, auth.uid())
);

drop policy if exists wishlist_items_write on public.wishlist_items;
create policy wishlist_items_write on public.wishlist_items
for all to authenticated
using (public.is_event_organizer(event_id, auth.uid()))
with check (public.is_event_organizer(event_id, auth.uid()));

-- Именинник не проходит USING: ни строк, ни факта «занято», ни имён.
drop policy if exists wishlist_res_select on public.wishlist_reservations;
create policy wishlist_res_select on public.wishlist_reservations
for select to authenticated
using (
  public.is_event_attendee(event_id, auth.uid())
  and not public.is_event_organizer(event_id, auth.uid())
);

drop policy if exists wishlist_res_insert on public.wishlist_reservations;
create policy wishlist_res_insert on public.wishlist_reservations
for insert to authenticated
with check (
  reserved_by = auth.uid()
  and public.is_event_attendee(event_id, auth.uid())
  and not public.is_event_organizer(event_id, auth.uid())
);

drop policy if exists wishlist_res_delete on public.wishlist_reservations;
create policy wishlist_res_delete on public.wishlist_reservations
for delete to authenticated
using (
  reserved_by = auth.uid()
  and not public.is_event_organizer(event_id, auth.uid())
);

drop policy if exists reviews_select on public.reviews;
create policy reviews_select on public.reviews
for select to authenticated using (true);

drop policy if exists reviews_insert on public.reviews;
create policy reviews_insert on public.reviews
for insert to authenticated
with check (author_id = auth.uid());

drop policy if exists blocks_all on public.blocks;
create policy blocks_all on public.blocks
for all to authenticated
using (blocker_id = auth.uid())
with check (blocker_id = auth.uid());

drop policy if exists stories_select on public.stories;
create policy stories_select on public.stories
for select to authenticated using (true);

drop policy if exists stories_write on public.stories;
create policy stories_write on public.stories
for all to authenticated
using (author_id = auth.uid())
with check (author_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Grants. reserved_by не выдаём: API не покажет, кто занял подарок.
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.communities,
  public.community_pages,
  public.community_members,
  public.community_join_requests,
  public.events,
  public.event_attendees,
  public.event_join_requests,
  public.chats,
  public.chat_messages,
  public.polls,
  public.poll_options,
  public.poll_votes,
  public.expense_sheets,
  public.expense_payments,
  public.checklist_items,
  public.wishlist_items,
  public.reviews,
  public.blocks,
  public.stories
to authenticated;

revoke all on public.wishlist_reservations from anon, authenticated;
grant select (id, item_id, event_id, created_at) on public.wishlist_reservations to authenticated;
grant insert (item_id, event_id, reserved_by) on public.wishlist_reservations to authenticated;
grant delete on public.wishlist_reservations to authenticated;

grant execute on function public.wishlist_for_viewer(uuid) to authenticated;
grant execute on function public.reserve_wishlist_item(uuid) to authenticated;
grant execute on function public.release_my_wishlist_item(uuid) to authenticated;
grant execute on function public.is_community_member(uuid, uuid) to authenticated;
grant execute on function public.is_event_attendee(uuid, uuid) to authenticated;
grant execute on function public.is_event_organizer(uuid, uuid) to authenticated;
grant execute on function public.is_chat_admin(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Рекомендации: лайки, репосты, просмотры и типы, которые человек хочет
-- видеть или скрыть. Скрытый тип не попадает в выдачу.
-- Порядок: совпадение типа и ценностей, затем своё поведение, и только потом
-- популярность (лайки и репосты к просмотрам) и свежесть как тай-брейк.
-- Популярность не может поднять несовпавший тип выше совпавшего.
-- ---------------------------------------------------------------------------

alter table public.events add column if not exists event_type text not null default 'pohod';
alter table public.events add column if not exists values text[] not null default '{}';
alter table public.events add column if not exists listed_at timestamptz not null default now();

alter table public.events drop constraint if exists events_event_type_check;
alter table public.events add constraint events_event_type_check
  check (event_type in ('pohod', 'banya', 'yoga', 'holod', 'online', 'nastolki', 'party', 'birthday'));

create table if not exists public.user_type_preferences (
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_type text not null,
  stance text not null check (stance in ('want', 'hide')),
  primary key (user_id, event_type)
);

create table if not exists public.event_likes (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table if not exists public.event_shares (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.event_views (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  viewed_at timestamptz not null default now()
);

create table if not exists public.event_opens (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  opened_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table if not exists public.event_skips (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create index if not exists event_views_recent_idx on public.event_views (event_id, user_id, viewed_at desc);
create index if not exists event_shares_event_idx on public.event_shares (event_id);

alter table public.user_type_preferences enable row level security;
alter table public.event_likes enable row level security;
alter table public.event_shares enable row level security;
alter table public.event_views enable row level security;
alter table public.event_opens enable row level security;
alter table public.event_skips enable row level security;

drop policy if exists prefs_own on public.user_type_preferences;
create policy prefs_own on public.user_type_preferences
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists likes_select on public.event_likes;
create policy likes_select on public.event_likes for select to authenticated using (true);
drop policy if exists likes_write on public.event_likes;
create policy likes_write on public.event_likes
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists shares_select on public.event_shares;
create policy shares_select on public.event_shares for select to authenticated using (true);
drop policy if exists shares_insert on public.event_shares;
create policy shares_insert on public.event_shares
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists views_select on public.event_views;
create policy views_select on public.event_views for select to authenticated using (true);
drop policy if exists views_insert on public.event_views;
create policy views_insert on public.event_views
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists opens_own on public.event_opens;
create policy opens_own on public.event_opens
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists skips_own on public.event_skips;
create policy skips_own on public.event_skips
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Повторный просмотр того же человека в течение 30 минут не считается.
create or replace function public.record_event_view(eid uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'auth required';
  end if;
  if exists (
    select 1 from public.event_views v
    where v.event_id = eid
      and v.user_id = auth.uid()
      and v.viewed_at > now() - interval '30 minutes'
  ) then
    return;
  end if;
  insert into public.event_views (event_id, user_id) values (eid, auth.uid());
end;
$$;

alter table public.communities add column if not exists age_range text;
alter table public.profiles add column if not exists preferred_age_range text;

-- Null age on either side is neutral (boost 0). Overlap is a small tie-break, never a filter.
create or replace function public.age_bounds(raw text)
returns numrange
language plpgsql
immutable
as $$
declare
  nums int[];
begin
  if raw is null or btrim(raw) = '' then
    return null;
  end if;
  if raw in ('18-25', '18–25') then return numrange(18, 25, '[]'); end if;
  if raw in ('25-35', '25–35') then return numrange(25, 35, '[]'); end if;
  if raw in ('35-45', '35–45') then return numrange(35, 45, '[]'); end if;
  if raw in ('45+', '45') then return numrange(45, 80, '[]'); end if;
  select coalesce(array_agg(m[1]::int), '{}') into nums from regexp_matches(raw, '\d+', 'g') as m;
  if nums is null or cardinality(nums) = 0 then
    return null;
  end if;
  if cardinality(nums) = 1 then
    return numrange(greatest(0, nums[1] - 5), nums[1] + 5, '[]');
  end if;
  return numrange(least(nums[1], nums[2]), greatest(nums[1], nums[2]), '[]');
end;
$$;

create or replace function public.age_range_boost(community_age text, preferred text)
returns numeric
language sql
immutable
as $$
  select case
    when public.age_bounds(community_age) is null or public.age_bounds(preferred) is null then 0
    when public.age_bounds(community_age) && public.age_bounds(preferred)
      and upper(public.age_bounds(community_age) * public.age_bounds(preferred))
        - lower(public.age_bounds(community_age) * public.age_bounds(preferred)) >= 5
      then 8
    when public.age_bounds(community_age) && public.age_bounds(preferred) then 4
    else 0
  end;
$$;

create or replace function public.recommend_events()
returns table (
  event_id uuid,
  match_tier int,
  behavior int,
  popularity numeric,
  freshness numeric,
  score numeric
)
language sql
stable
security invoker
set search_path = public
as $$
  with prefs as (
    select
      coalesce(array_agg(event_type) filter (where stance = 'want'), '{}') as wanted,
      coalesce(array_agg(event_type) filter (where stance = 'hide'), '{}') as hidden
    from public.user_type_preferences
    where user_id = auth.uid()
  ),
  me as (
    select coalesce(values, '{}') as values, preferred_age_range
    from public.profiles
    where id = auth.uid()
  ),
  signals as (
    select
      e.id,
      e.event_type,
      e.values,
      e.listed_at,
      e.starts_at,
      (select count(*) from public.event_likes l where l.event_id = e.id) as likes,
      (select count(*) from public.event_shares s where s.event_id = e.id) as reposts,
      (select count(*) from public.event_views v where v.event_id = e.id) as views,
      (
        (case when exists (
          select 1 from public.event_likes l
          join public.events other on other.id = l.event_id
          where l.user_id = auth.uid() and other.event_type = e.event_type
        ) then 4 else 0 end)
        + (case when exists (
          select 1 from public.event_shares s
          join public.events other on other.id = s.event_id
          where s.user_id = auth.uid() and other.event_type = e.event_type
        ) then 3 else 0 end)
        + (case when exists (
          select 1 from public.event_opens o
          join public.events other on other.id = o.event_id
          where o.user_id = auth.uid() and other.event_type = e.event_type
        ) then 2 else 0 end)
        + (case when exists (
          select 1 from public.event_attendees a
          join public.events other on other.id = a.event_id
          where a.user_id = auth.uid() and other.event_type = e.event_type
        ) then 3 else 0 end)
        - (case when exists (
          select 1 from public.event_skips k
          join public.events other on other.id = k.event_id
          where k.user_id = auth.uid() and other.event_type = e.event_type
        ) then 4 else 0 end)
      ) as behavior,
      c.age_range as community_age
    from public.events e
    left join public.communities c on c.id = e.community_id
  )
  select
    s.id as event_id,
    (case
      when s.event_type = any (p.wanted) and s.values && m.values then 3
      when s.event_type = any (p.wanted) or s.values && m.values then 2
      else 0
    end) as match_tier,
    s.behavior,
    least(9, (s.likes * 3 + s.reposts * 5)::numeric / (s.views + 20)) as popularity,
    least(9,
      (case
        when s.listed_at > now() - interval '4 days' then 4
        when s.listed_at > now() - interval '10 days' then 2
        else 0
      end)
      + (case when s.views < 80 then 3 else 0 end)
    )::numeric as freshness,
    (
      (case
        when s.event_type = any (p.wanted) and s.values && m.values then 3
        when s.event_type = any (p.wanted) or s.values && m.values then 2
        else 0
      end) * 10000
      + s.behavior * 100
      + least(9, (s.likes * 3 + s.reposts * 5)::numeric / (s.views + 20)) * 10
      + least(9,
        (case
          when s.listed_at > now() - interval '4 days' then 4
          when s.listed_at > now() - interval '10 days' then 2
          else 0
        end)
        + (case when s.views < 80 then 3 else 0 end)
      )
      + public.age_range_boost(s.community_age, m.preferred_age_range)
    ) as score
  from signals s
  cross join prefs p
  cross join me m
  where not (s.event_type = any (p.hidden))
    and s.starts_at > now()
  order by score desc, s.starts_at asc;
$$;

grant select, insert, update, delete on
  public.user_type_preferences,
  public.event_likes,
  public.event_shares,
  public.event_views,
  public.event_opens,
  public.event_skips
to authenticated;

grant execute on function public.record_event_view(uuid) to authenticated;
grant execute on function public.age_bounds(text) to authenticated;
grant execute on function public.age_range_boost(text, text) to authenticated;
grant execute on function public.recommend_events() to authenticated;

-- Брони дня рождения намеренно не в Realtime: хост не должен узнавать их из канала.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.chat_messages;
    exception
      when duplicate_object then null;
    end;
  end if;
end $$;
