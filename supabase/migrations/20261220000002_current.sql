create or replace function public.goa_live_current() returns text language sql security definer set search_path = pg_catalog as $$ select id from game_of_agents.live_games order by created_at desc limit 1 $$;
revoke all on function public.goa_live_current() from public,anon,authenticated;
grant execute on function public.goa_live_current() to service_role;
