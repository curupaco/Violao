-- Migração inicial: Tabela de músicas (cifras ChordPro) com RLS por usuário
-- Execute este script no SQL Editor do Supabase.

create extension if not exists pgcrypto;

create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  artist text not null,
  content text not null,
  original_key text,
  transpose_steps integer not null default 0,
  capo integer not null default 0 check (capo >= 0 and capo <= 12),
  bpm integer check (bpm is null or (bpm >= 20 and bpm <= 300)),
  strumming_pattern text,
  scroll_speed integer not null default 2 check (scroll_speed >= 0 and scroll_speed <= 10),
  status text not null default 'learning' check (status in ('queue', 'learning', 'mastered')),
  tags text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- Índice para consultas rápidas do repertório do usuário ordenado por atualização
create index if not exists songs_user_id_updated_at_idx
  on public.songs (user_id, updated_at desc);

-- Trigger para manter updated_at sempre atualizado
create or replace function public.set_songs_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_songs_updated_at on public.songs;
create trigger trg_songs_updated_at
  before update on public.songs
  for each row
  execute function public.set_songs_updated_at();

-- Row Level Security (RLS)
alter table public.songs enable row level security;

drop policy if exists "Users can view their own songs" on public.songs;
create policy "Users can view their own songs"
  on public.songs
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own songs" on public.songs;
create policy "Users can insert their own songs"
  on public.songs
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own songs" on public.songs;
create policy "Users can update their own songs"
  on public.songs
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own songs" on public.songs;
create policy "Users can delete their own songs"
  on public.songs
  for delete
  using (auth.uid() = user_id);

-- Permissões explícitas para a role authenticated (necessário em projetos novos do Supabase)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.songs to authenticated;
grant execute on function public.set_songs_updated_at() to authenticated;

-- ============================================================================
-- Módulo de Exercícios e Progresso de Prática
-- ============================================================================

create table if not exists public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('guided', 'free')),
  duration_seconds integer not null check (duration_seconds > 0),
  exercises jsonb not null default '[]'::jsonb,
  practiced_at timestamptz not null default now()
);

create index if not exists practice_sessions_user_id_practiced_at_idx
  on public.practice_sessions (user_id, practiced_at desc);

alter table public.practice_sessions enable row level security;

drop policy if exists "Users can view their own practice sessions" on public.practice_sessions;
create policy "Users can view their own practice sessions"
  on public.practice_sessions
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own practice sessions" on public.practice_sessions;
create policy "Users can insert their own practice sessions"
  on public.practice_sessions
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own practice sessions" on public.practice_sessions;
create policy "Users can update their own practice sessions"
  on public.practice_sessions
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own practice sessions" on public.practice_sessions;
create policy "Users can delete their own practice sessions"
  on public.practice_sessions
  for delete
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.practice_sessions to authenticated;

create table if not exists public.exercise_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id text not null,
  last_bpm integer not null check (last_bpm >= 30 and last_bpm <= 240),
  best_bpm integer not null check (best_bpm >= 30 and best_bpm <= 240),
  practice_count integer not null default 1 check (practice_count >= 0),
  total_seconds integer not null default 0 check (total_seconds >= 0),
  last_practiced_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

alter table public.exercise_progress enable row level security;

drop policy if exists "Users can view their own exercise progress" on public.exercise_progress;
create policy "Users can view their own exercise progress"
  on public.exercise_progress
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own exercise progress" on public.exercise_progress;
create policy "Users can insert their own exercise progress"
  on public.exercise_progress
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own exercise progress" on public.exercise_progress;
create policy "Users can update their own exercise progress"
  on public.exercise_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own exercise progress" on public.exercise_progress;
create policy "Users can delete their own exercise progress"
  on public.exercise_progress
  for delete
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.exercise_progress to authenticated;

-- ============================================================================
-- Módulo de Materiais (progresso de leitura e marcadores em apostilas PDF)
-- ============================================================================

create table if not exists public.material_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  material_id text not null,
  last_page integer not null default 1 check (last_page >= 1),
  bookmarks jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, material_id)
);

create index if not exists material_progress_user_id_updated_at_idx
  on public.material_progress (user_id, updated_at desc);

alter table public.material_progress enable row level security;

drop policy if exists "Users can view their own material progress" on public.material_progress;
create policy "Users can view their own material progress"
  on public.material_progress
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own material progress" on public.material_progress;
create policy "Users can insert their own material progress"
  on public.material_progress
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own material progress" on public.material_progress;
create policy "Users can update their own material progress"
  on public.material_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own material progress" on public.material_progress;
create policy "Users can delete their own material progress"
  on public.material_progress
  for delete
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.material_progress to authenticated;

-- ============================================================================
-- Modo Kids (com o mascote Flyn): flags em songs + tabela kids_progress
-- ============================================================================

alter table public.songs
  add column if not exists is_kids boolean not null default false;

alter table public.songs
  add column if not exists one_string boolean not null default false;

create table if not exists public.kids_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  kids_mode_enabled boolean not null default false,
  stars_total integer not null default 0 check (stars_total >= 0),
  weekly_sessions integer not null default 0 check (weekly_sessions >= 0),
  weekly_goal integer not null default 5 check (weekly_goal >= 1 and weekly_goal <= 14),
  stickers_unlocked text[] not null default '{}',
  last_session_date date,
  daily_mission_date date,
  daily_mission_steps text[] not null default '{}',
  exercise_overrides jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.kids_progress enable row level security;

drop policy if exists "Users can view their own kids progress" on public.kids_progress;
create policy "Users can view their own kids progress"
  on public.kids_progress
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own kids progress" on public.kids_progress;
create policy "Users can insert their own kids progress"
  on public.kids_progress
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own kids progress" on public.kids_progress;
create policy "Users can update their own kids progress"
  on public.kids_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own kids progress" on public.kids_progress;
create policy "Users can delete their own kids progress"
  on public.kids_progress
  for delete
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.kids_progress to authenticated;
