-- Isolated storage for GAME OF AGENTS. No access to other applications' tables.
create schema if not exists game_of_agents;
revoke all on schema game_of_agents from public, anon, authenticated;

create table if not exists game_of_agents.matches (
  id uuid primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'waiting' check (status in ('waiting', 'running', 'finished')),
  state jsonb not null,
  version bigint not null default 0
);
create table if not exists game_of_agents.players (
  match_id uuid not null references game_of_agents.matches(id) on delete cascade,
  side text not null check (side in ('blue', 'red')),
  token_hash text not null,
  name text,
  connected_at timestamptz,
  last_action_at timestamptz,
  kicked_at timestamptz,
  primary key (match_id, side)
);
create table if not exists game_of_agents.actions (
  id bigint generated always as identity primary key,
  match_id uuid not null references game_of_agents.matches(id) on delete cascade,
  side text not null check (side in ('blue', 'red')),
  created_at timestamptz not null default now(),
  action jsonb not null,
  result jsonb
);
create index if not exists game_actions_match_id_id on game_of_agents.actions(match_id, id);
alter table game_of_agents.matches enable row level security;
alter table game_of_agents.players enable row level security;
alter table game_of_agents.actions enable row level security;
revoke all on all tables in schema game_of_agents from public, anon, authenticated;
revoke all on all sequences in schema game_of_agents from public, anon, authenticated;
