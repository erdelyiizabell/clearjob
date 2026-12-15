-- ClearJob migration: authentic general motivation + disguised work-style profile
-- Run in Supabase Dashboard -> SQL Editor -> New query -> Run

alter table public.profiles add column if not exists general_motivation text default '';
alter table public.profiles add column if not exists work_likes text default '';
alter table public.profiles add column if not exists work_dislikes text default '';
alter table public.profiles add column if not exists personality_profile jsonb;

