-- =====================================================================
-- OPTIONAL SECURITY HARDENING (run once in Supabase > SQL Editor)
--
-- Phase 0 allowed anyone with the public (anon) key to call register_for_event() directly.
-- That would let a script skip the website form and its validation.
-- The website now calls the function from the SERVER with the service-role key, so the public
-- keys no longer need access. After running this, registering works only through the app.
--
-- To undo: re-run the two GRANT lines from 0001_schema.sql.
-- =====================================================================
revoke all on function public.register_for_event(uuid, uuid, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.register_for_event(uuid, uuid, text, text, text, jsonb) to service_role;
