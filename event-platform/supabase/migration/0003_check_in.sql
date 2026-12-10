-- QR ticket check-in (run once in Supabase > SQL Editor)
-- null = not checked in yet. Only the server (service role) writes it, after confirming the
-- logged-in user owns the event, so no new RLS policy is needed.
alter table public.registrations add column if not exists checked_in_at timestamptz;
