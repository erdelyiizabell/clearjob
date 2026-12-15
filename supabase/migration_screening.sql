-- ClearJob migration: concrete screening questions/answers + employer CV access
-- Run in Supabase Dashboard -> SQL Editor -> New query -> Run

alter table public.jobs add column if not exists screening_questions jsonb default '[]';
alter table public.applications add column if not exists screening_answers jsonb default '[]';

drop policy if exists "cv_employer_read" on storage.objects;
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

