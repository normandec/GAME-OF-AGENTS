-- Match history for spectators and the organiser dashboard.
create or replace function public.goa_live_list(p_limit integer default 20)
returns jsonb
language sql
security definer
set search_path = pg_catalog
as $$
  select coalesce(jsonb_agg(row_to_json(t) order by t.created_at desc), '[]'::jsonb)
  from (
    select
      l.id,
      l.data->>'status' as status,
      l.data->>'winner' as winner,
      l.data->>'seed' as seed,
      l.data->>'createdAt' as created_at,
      l.data->>'startedAt' as started_at,
      l.created_at as stored_at,
      l.data->'players' as players
    from game_of_agents.live_games l
    order by l.created_at desc
    limit greatest(1, least(p_limit, 100))
  ) t;
$$;
revoke all on function public.goa_live_list(integer) from public, anon, authenticated;
grant execute on function public.goa_live_list(integer) to service_role;
