-- ClearJob adatbázis séma
-- Futtatás: Supabase Dashboard → SQL Editor → New query → beillesztés → Run

-- ============ PROFILOK ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('candidate','employer')),
  name text not null default '',
  email text not null default '',
  phone text default '',
  location text default '',
  title text default '',
  experience_years int default 0,
  expected_salary text default '',
  skills text[] default '{}',
  bio text default '',
  cv_path text,
  experience_history jsonb default '[]',
  general_motivation text default '',
  work_likes text default '',
  work_dislikes text default '',
  personality_profile jsonb,
  -- munkáltatói adatok
  company_name text default '',
  company_logo_text text default '',
  reliability_rate int default 100,
  reliability_incidents int default 0,
  created_at timestamptz default now()
);

-- Új felhasználó → automatikus profil (a regisztrációkor megadott metaadatokból)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, name, email, company_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'role','candidate'),
    coalesce(new.raw_user_meta_data->>'name',''),
    new.email,
    coalesce(new.raw_user_meta_data->>'company_name','')
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ ÁLLÁSOK ============
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  company text not null,
  company_logo_text text default '',
  location text default '',
  work_mode text check (work_mode in ('Távmunka','Hibrid','Irodai')),
  experience_level text check (experience_level in ('Junior','Medior','Senior','Lead')),
  salary_range text default '',
  salary_min int default 0,
  salary_max int default 0,
  feedback_guarantee_days int default 3,
  is_closed boolean default false,
  description text default '',
  requirements text[] default '{}',
  benefits text[] default '{}',
  available_slots text[] default '{}',
  package_tier text,
  screening_questions jsonb default '[]',
  created_at timestamptz default now()
);

-- ============ JELENTKEZÉSEK ============
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  candidate_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'received' check (status in
    ('received','ai_screening','in_review','confirmed','rejected','position_filled','no_show')),
  ai_match_score int default 0,
  ai_strengths text[] default '{}',
  ai_missing_skills text[] default '{}',
  ai_experience_fit text default '',
  selected_interview_slot text,
  hr_rejection_reason text,
  no_show_reported_by text check (no_show_reported_by in ('candidate','employer')),
  no_show_reason text,
  candidate_internal_warning text,
  screening_answers jsonb default '[]',
  timeline jsonb default '[]',
  applied_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (job_id, candidate_id)
);

-- ============ ÉRTESÍTÉSEK ============
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  message text default '',
  email_body text default '',
  type text,
  read boolean default false,
  created_at timestamptz default now()
);

-- ============ JOGOSULTSÁGOK (RLS) ============
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.notifications enable row level security;

-- Profilok: saját profil; munkáltató láthatja a hozzá jelentkezők profilját
create policy "profile_self_select" on public.profiles for select
  using (id = auth.uid() or role = 'employer' or exists (
    select 1 from public.applications a join public.jobs j on j.id = a.job_id
    where a.candidate_id = profiles.id and j.employer_id = auth.uid()));
create policy "profile_self_update" on public.profiles for update using (id = auth.uid());

-- Állások: bárki olvashatja; csak a saját cég szerkesztheti
create policy "jobs_public_read" on public.jobs for select using (true);
create policy "jobs_employer_insert" on public.jobs for insert
  with check (employer_id = auth.uid() and exists
    (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'employer'));
create policy "jobs_employer_update" on public.jobs for update using (employer_id = auth.uid());
create policy "jobs_employer_delete" on public.jobs for delete using (employer_id = auth.uid());

-- Jelentkezések: jelölt a sajátját, cég a saját állásaira érkezőket
create policy "apps_read" on public.applications for select using (
  candidate_id = auth.uid() or exists
    (select 1 from public.jobs j where j.id = job_id and j.employer_id = auth.uid()));
create policy "apps_candidate_insert" on public.applications for insert
  with check (candidate_id = auth.uid());
create policy "apps_update" on public.applications for update using (
  candidate_id = auth.uid() or exists
    (select 1 from public.jobs j where j.id = job_id and j.employer_id = auth.uid()));

-- Értesítések: csak a címzett olvashatja; bejelentkezett felhasználó küldhet
create policy "notif_read" on public.notifications for select using (recipient_id = auth.uid());
create policy "notif_update" on public.notifications for update using (recipient_id = auth.uid());
create policy "notif_insert" on public.notifications for insert with check (auth.uid() is not null);

-- ============ CV TÁRHELY ============
insert into storage.buckets (id, name, public) values ('cvs','cvs', false)
  on conflict (id) do nothing;
create policy "cv_owner_write" on storage.objects for insert
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "cv_owner_read" on storage.objects for select
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "cv_employer_read" on storage.objects for select
  using (
    bucket_id = 'cvs'
    and exists (
      select 1
      from public.applications a
      join public.jobs j on j.id = a.job_id
      where j.employer_id = auth.uid()
        and (storage.foldername(name))[1] = a.candidate_id::text
    )
  );
