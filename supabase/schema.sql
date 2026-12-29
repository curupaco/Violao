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
