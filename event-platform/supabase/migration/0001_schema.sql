-- =====================================================================
-- Event Platform: initial schema
-- Run in Supabase Dashboard > SQL Editor (or via supabase CLI migrations)
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Helper: auto-update updated_at
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 1. organizations  (1:1 with auth.users; passwords live in auth.users, hashed by Supabase)
-- ---------------------------------------------------------------------
create table public.organizations (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 120),
  email       text not null,
  phone       text not null,
  description text,
  logo_url    text,
  is_active   boolean not null default true,   -- used by the admin panel (bonus)
  is_admin    boolean not null default false,  -- platform owner flag (bonus)
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. events
-- ---------------------------------------------------------------------
create table public.events (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null references public.organizations(id) on delete cascade,
  name               text not null check (char_length(name) between 3 and 150),
  slug               text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description        text,
  category           text,
  event_date         date,
  start_time         time,
  end_time           time,
  mode               text not null default 'offline' check (mode in ('online','offline')),
  venue              text,
  online_link        text,
  organizer_name     text,
  contact_email      text,
  contact_phone      text,
  banner_url         text,
  logo_url           text,
  -- lifecycle: draft -> published <-> unpublished ; cancelled is terminal
  status             text not null default 'draft'
                       check (status in ('draft','published','unpublished','cancelled')),
  registrations_open boolean not null default true,  -- organizer's manual "close registrations"
  registration_start timestamptz,
  registration_end   timestamptz,
  max_registrations  integer check (max_registrations is null or max_registrations > 0),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (end_time is null or start_time is null or end_time > start_time),
  check (registration_end is null or registration_start is null
         or registration_end > registration_start)
);
create index events_org_idx    on public.events(org_id);
create index events_status_idx on public.events(status);
create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 3. landing page: one settings row per event + ordered sections
-- ---------------------------------------------------------------------
create table public.landing_pages (
  event_id  uuid primary key references public.events(id) on delete cascade,
  template  text not null default 'classic',
  headline  text,
  subheading text,
  highlights jsonb not null default '[]'::jsonb,    -- array of strings
  theme     jsonb not null default
    '{"primary":"#2563eb","background":"#ffffff","text":"#0f172a","font":"Inter"}'::jsonb,
  updated_at timestamptz not null default now()
);
create trigger landing_pages_updated_at before update on public.landing_pages
  for each row execute function public.set_updated_at();

create table public.event_sections (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.events(id) on delete cascade,
  type       text not null check (type in
              ('about','schedule','speakers','sponsors','venue','faqs','contact')),
  title      text,
  content    jsonb not null default '{}'::jsonb,   -- shape depends on type
  position   integer not null default 0,           -- reorder with up/down buttons
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);
create index event_sections_event_idx on public.event_sections(event_id, position);

-- ---------------------------------------------------------------------
-- 4. ticket categories
-- ---------------------------------------------------------------------
create table public.ticket_categories (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  description text,
  quantity    integer not null check (quantity > 0),
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);
create index ticket_categories_event_idx on public.ticket_categories(event_id);

-- ---------------------------------------------------------------------
-- 5. dynamic registration form fields
-- ---------------------------------------------------------------------
create table public.form_fields (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.events(id) on delete cascade,
  label      text not null,
  field_key  text not null,                         -- stable key used inside registrations.data
  type       text not null check (type in
              ('text','textarea','email','phone','number','select','radio','checkbox','date','file')),
  required   boolean not null default false,
  options    jsonb not null default '[]'::jsonb,    -- for select / radio / checkbox
  validation jsonb not null default '{}'::jsonb,    -- bonus: {"minLength":2,"max":100,...}
  position   integer not null default 0,
  unique (event_id, field_key)
);
create index form_fields_event_idx on public.form_fields(event_id, position);

-- ---------------------------------------------------------------------
-- 6. registrations
-- name/email/phone are copied out of `data` into real columns so that
-- search and CSV export are fast and simple. Full answers stay in `data`.
-- ---------------------------------------------------------------------
create table public.registrations (
  id                 uuid primary key default gen_random_uuid(),
  registration_code  text not null unique,          -- e.g. REG-7F3A9C21
  event_id           uuid not null references public.events(id) on delete cascade,
  ticket_category_id uuid not null references public.ticket_categories(id),
  name               text not null,
  email              text not null,
  phone              text,
  data               jsonb not null default '{}'::jsonb,
  created_at         timestamptz not null default now()
);
create index registrations_event_idx   on public.registrations(event_id, created_at desc);
create index registrations_ticket_idx  on public.registrations(ticket_category_id);
-- Stops the same email registering twice for one event (assumption: 1 registration per email)
create unique index registrations_event_email_uniq
  on public.registrations(event_id, lower(email));

-- =====================================================================
-- ROW LEVEL SECURITY
-- Rule of thumb: an organization can touch only rows that belong to its events.
-- This is enforced by Postgres itself, so it holds even if the UI is bypassed.
-- =====================================================================

-- Helper functions (security definer so they can read events without recursion)
create or replace function public.owns_event(eid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from events where id = eid and org_id = auth.uid());
$$;

create or replace function public.is_event_public(eid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from events e join organizations o on o.id = e.org_id
    where e.id = eid and e.status = 'published' and o.is_active
  );
$$;

alter table public.organizations     enable row level security;
alter table public.events            enable row level security;
alter table public.landing_pages     enable row level security;
alter table public.event_sections    enable row level security;
alter table public.ticket_categories enable row level security;
alter table public.form_fields       enable row level security;
alter table public.registrations     enable row level security;

-- organizations: an org can read/insert/update only its own row. The public page
-- does NOT read this table (it uses the event's own organizer/contact fields),
-- so org email and phone are never exposed to visitors.
create policy org_select_own   on public.organizations for select using (id = auth.uid());
create policy org_insert_own   on public.organizations for insert with check (id = auth.uid());
create policy org_update_own   on public.organizations for update
  using (id = auth.uid()) with check (id = auth.uid() and is_admin = false);

-- events
create policy events_owner_all on public.events for all
  using (org_id = auth.uid()) with check (org_id = auth.uid());
create policy events_public_read on public.events for select
  using (status = 'published');

-- landing_pages / sections / tickets / form fields: owner full access, public read when published
create policy lp_owner_all on public.landing_pages for all
  using (public.owns_event(event_id)) with check (public.owns_event(event_id));
create policy lp_public_read on public.landing_pages for select
  using (public.is_event_public(event_id));

create policy sec_owner_all on public.event_sections for all
  using (public.owns_event(event_id)) with check (public.owns_event(event_id));
create policy sec_public_read on public.event_sections for select
  using (public.is_event_public(event_id) and is_visible);

create policy tix_owner_all on public.ticket_categories for all
  using (public.owns_event(event_id)) with check (public.owns_event(event_id));
create policy tix_public_read on public.ticket_categories for select
  using (public.is_event_public(event_id));

create policy ff_owner_all on public.form_fields for all
  using (public.owns_event(event_id)) with check (public.owns_event(event_id));
create policy ff_public_read on public.form_fields for select
  using (public.is_event_public(event_id));

-- registrations: organizers can read/delete their own event's registrations.
-- NOBODY can insert directly: visitors go through register_for_event() below.
create policy reg_owner_select on public.registrations for select
  using (public.owns_event(event_id));
create policy reg_owner_delete on public.registrations for delete
  using (public.owns_event(event_id));

-- =====================================================================
-- ATOMIC REGISTRATION
-- Locks the event row so two people cannot take the last seat at once, and
-- re-checks every rule on the server (status, window, capacity, ticket stock).
-- =====================================================================
create or replace function public.register_for_event(
  p_event_id  uuid,
  p_ticket_id uuid,
  p_name      text,
  p_email     text,
  p_phone     text,
  p_data      jsonb
) returns text
language plpgsql security definer set search_path = public as $$
declare
  ev        events%rowtype;
  tk        ticket_categories%rowtype;
  total_cnt integer;
  tk_cnt    integer;
  code      text;
begin
  select * into ev from events where id = p_event_id for update;  -- serialises concurrent signups
  if not found or ev.status <> 'published' then
    raise exception 'EVENT_NOT_AVAILABLE';
  end if;
  if not exists (select 1 from organizations where id = ev.org_id and is_active) then
    raise exception 'EVENT_NOT_AVAILABLE';
  end if;
  if not ev.registrations_open then
    raise exception 'REGISTRATIONS_CLOSED';
  end if;
  if ev.registration_start is not null and now() < ev.registration_start then
    raise exception 'REGISTRATIONS_NOT_STARTED';
  end if;
  if ev.registration_end is not null and now() > ev.registration_end then
    raise exception 'REGISTRATIONS_CLOSED';
  end if;

  select * into tk from ticket_categories where id = p_ticket_id and event_id = p_event_id;
  if not found then
    raise exception 'INVALID_TICKET';
  end if;

  if ev.max_registrations is not null then
    select count(*) into total_cnt from registrations where event_id = p_event_id;
    if total_cnt >= ev.max_registrations then
      raise exception 'EVENT_FULL';
    end if;
  end if;

  select count(*) into tk_cnt from registrations where ticket_category_id = p_ticket_id;
  if tk_cnt >= tk.quantity then
    raise exception 'TICKET_SOLD_OUT';
  end if;

  loop
    code := 'REG-' || upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
    exit when not exists (select 1 from registrations where registration_code = code);
  end loop;

  begin
    insert into registrations(registration_code, event_id, ticket_category_id, name, email, phone, data)
    values (code, p_event_id, p_ticket_id, p_name, p_email, p_phone, coalesce(p_data, '{}'::jsonb));
  exception when unique_violation then
    raise exception 'ALREADY_REGISTERED';
  end;

  return code;
end $$;

-- Public seat counts for the landing page (counts only, no personal data)
create or replace function public.get_seat_availability(p_event_id uuid)
returns table (ticket_category_id uuid, remaining integer, event_remaining integer)
language sql stable security definer set search_path = public as $$
  select
    t.id,
    greatest(t.quantity - (select count(*) from registrations r where r.ticket_category_id = t.id), 0)::int,
    case when e.max_registrations is null then null
         else greatest(e.max_registrations - (select count(*) from registrations r where r.event_id = e.id), 0)::int
    end
  from ticket_categories t
  join events e on e.id = t.event_id
  where t.event_id = p_event_id and e.status = 'published';
$$;

grant execute on function public.register_for_event(uuid,uuid,text,text,text,jsonb) to anon, authenticated;
grant execute on function public.get_seat_availability(uuid) to anon, authenticated;

-- =====================================================================
-- STORAGE: public-read buckets, writes only inside a folder named after the user's id
-- File path convention: <user_id>/<filename>
-- =====================================================================
insert into storage.buckets (id, name, public) values
  ('org-logos', 'org-logos', true),
  ('event-media', 'event-media', true)
on conflict (id) do nothing;

create policy "public read media" on storage.objects for select
  using (bucket_id in ('org-logos','event-media'));

create policy "owner upload media" on storage.objects for insert to authenticated
  with check (bucket_id in ('org-logos','event-media')
              and (storage.foldername(name))[1] = auth.uid()::text);

create policy "owner update media" on storage.objects for update to authenticated
  using (bucket_id in ('org-logos','event-media')
         and (storage.foldername(name))[1] = auth.uid()::text);

create policy "owner delete media" on storage.objects for delete to authenticated
  using (bucket_id in ('org-logos','event-media')
         and (storage.foldername(name))[1] = auth.uid()::text);
