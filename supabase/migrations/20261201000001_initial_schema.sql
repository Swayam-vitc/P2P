-- RozgaarHub Initial Schema & RLS Policies
-- Compatible with Supabase Auth + PostgreSQL

create extension if not exists "uuid-ossp";

-- ============================================================
-- 1. PROFILES
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'recruiter', 'admin')),
  full_name text not null default '',
  email text not null default '',
  avatar_url text,
  phone text,
  bio text,
  -- Student fields
  college text,
  department text,
  graduation_year integer,
  cgpa numeric(4,2),
  target_roles text[] not null default '{}',
  skills text[] not null default '{}',
  skill_proficiencies jsonb not null default '{}'::jsonb,
  career_goals text,
  leetcode_username text,
  github_username text,
  linkedin_url text,
  portfolio_url text,
  resume_summary jsonb,
  -- Recruiter fields
  company_name text,
  designation text,
  company_website text,
  -- Metadata
  profile_completeness integer not null default 20,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper to avoid recursive RLS lookups on profiles
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Recruiters and admins can view profiles"
  on public.profiles for select
  using (public.get_my_role() in ('recruiter', 'admin'));

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id and role in ('student', 'recruiter'));

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and (
      role = (select p.role from public.profiles p where p.id = auth.uid())
    )
  );

-- Auto-create profile on signup (blocks self-assigning admin role)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  if requested_role = 'recruiter' then
    safe_role := 'recruiter';
  else
    safe_role := 'student';
  end if;

  insert into public.profiles (
    id, role, full_name, email, college, department, graduation_year,
    leetcode_username, github_username, company_name, designation
  ) values (
    new.id,
    safe_role,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    new.raw_user_meta_data->>'college',
    new.raw_user_meta_data->>'department',
    nullif(new.raw_user_meta_data->>'graduation_year', '')::integer,
    new.raw_user_meta_data->>'leetcode_username',
    new.raw_user_meta_data->>'github_username',
    new.raw_user_meta_data->>'company_name',
    new.raw_user_meta_data->>'designation'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- 2. LEETCODE STATS CACHE
-- ============================================================
create table if not exists public.leetcode_stats (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  username text not null,
  real_name text,
  avatar text,
  total_solved integer not null default 0,
  easy_solved integer not null default 0,
  medium_solved integer not null default 0,
  hard_solved integer not null default 0,
  streak integer not null default 0,
  contest_rating integer not null default 0,
  global_rank integer not null default 0,
  contests_attended integer not null default 0,
  languages jsonb not null default '[]'::jsonb,
  topic_stats jsonb not null default '[]'::jsonb,
  badges jsonb not null default '[]'::jsonb,
  recent_submissions jsonb not null default '[]'::jsonb,
  submission_calendar jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.leetcode_stats enable row level security;

create policy "Students manage own leetcode stats"
  on public.leetcode_stats for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Recruiters and admins view leetcode stats"
  on public.leetcode_stats for select
  using (public.get_my_role() in ('recruiter', 'admin'));

-- ============================================================
-- 3. RESUMES (ANALYSES) & RESUME DRAFTS (BUILDER)
-- ============================================================
create table if not exists public.resumes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  target_role text,
  ats_score integer not null default 0,
  parsed_data jsonb not null default '{}'::jsonb,
  section_scores jsonb not null default '{}'::jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  missing_keywords text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.resumes enable row level security;

create policy "Students manage own resumes"
  on public.resumes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Recruiters and admins view resumes"
  on public.resumes for select
  using (public.get_my_role() in ('recruiter', 'admin'));

create table if not exists public.resume_drafts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'My Resume',
  template_id text not null default 'modern-amber',
  accent_color text not null default '#f59e0b',
  font_family text not null default 'Plus Jakarta Sans',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.resume_drafts enable row level security;

create policy "Students manage own resume drafts"
  on public.resume_drafts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- 4. SKILL GAP ANALYSES
-- ============================================================
create table if not exists public.skill_gap_analyses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_role text not null,
  readiness_score integer not null default 0,
  role_match_pct integer not null default 0,
  current_skills text[] not null default '{}',
  missing_skills text[] not null default '{}',
  gaps jsonb not null default '[]'::jsonb,
  radar_data jsonb not null default '[]'::jsonb,
  project_recommendations jsonb not null default '[]'::jsonb,
  market_trends jsonb not null default '[]'::jsonb,
  recruiter_summary text,
  advanced_insights jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.skill_gap_analyses enable row level security;

create policy "Students manage own skill gap analyses"
  on public.skill_gap_analyses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Recruiters and admins view skill gap analyses"
  on public.skill_gap_analyses for select
  using (public.get_my_role() in ('recruiter', 'admin'));

-- ============================================================
-- 5. LEARNING ROADMAPS
-- ============================================================
create table if not exists public.roadmaps (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_role text not null,
  milestones jsonb not null default '[]'::jsonb,
  completed_tasks text[] not null default '{}',
  progress_pct integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.roadmaps enable row level security;

create policy "Students manage own roadmaps"
  on public.roadmaps for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- 6. MOCK INTERVIEWS, MESSAGES & CODE SUBMISSIONS
-- ============================================================
create table if not exists public.mock_interviews (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  interview_type text not null,
  company_mode text not null default 'MNC',
  company_name text,
  target_role text not null default 'Software Engineer',
  difficulty text not null default 'medium',
  duration_minutes integer not null default 20,
  technologies text[] not null default '{}',
  status text not null default 'in_progress' check (status in ('in_progress', 'paused', 'completed')),
  overall_score integer,
  report jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.mock_interviews enable row level security;

create policy "Students manage own mock interviews"
  on public.mock_interviews for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Admins view mock interviews"
  on public.mock_interviews for select
  using (public.get_my_role() = 'admin');

create table if not exists public.interview_messages (
  id uuid primary key default uuid_generate_v4(),
  interview_id uuid not null references public.mock_interviews(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('interviewer', 'candidate', 'system')),
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.interview_messages enable row level security;

create policy "Students manage own interview messages"
  on public.interview_messages for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.code_submissions (
  id uuid primary key default uuid_generate_v4(),
  interview_id uuid references public.mock_interviews(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  language text not null,
  code text not null,
  stdin text default '',
  stdout text default '',
  stderr text default '',
  status text not null default 'ran',
  ai_feedback text,
  created_at timestamptz not null default now()
);

alter table public.code_submissions enable row level security;

create policy "Students manage own code submissions"
  on public.code_submissions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- 7. PLACEMENT PREDICTIONS
-- ============================================================
create table if not exists public.placement_predictions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  probability integer not null default 0,
  confidence text not null default 'medium',
  factors jsonb not null default '{}'::jsonb,
  strengths text[] not null default '{}',
  risks text[] not null default '{}',
  next_actions text[] not null default '{}',
  target_companies jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.placement_predictions enable row level security;

create policy "Students manage own placement predictions"
  on public.placement_predictions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- 8. COMPANY TRACKER (STUDENT)
-- ============================================================
create table if not exists public.company_tracker (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  company_name text not null,
  role text not null,
  status text not null default 'interested' check (status in ('interested', 'applied', 'assessment', 'interview', 'offer', 'rejected')),
  application_date date,
  deadline date,
  next_action text,
  notes text,
  url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.company_tracker enable row level security;

create policy "Students manage own company tracker"
  on public.company_tracker for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- 9. JOBS & JOB APPLICATIONS
-- ============================================================
create table if not exists public.jobs (
  id uuid primary key default uuid_generate_v4(),
  recruiter_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  company text not null,
  location text not null default 'Remote',
  work_type text not null default 'Hybrid',
  job_type text not null default 'Full-time',
  experience_level text not null default 'Entry Level / Fresher',
  compensation text,
  description text not null,
  responsibilities text[] not null default '{}',
  requirements text[] not null default '{}',
  skills text[] not null default '{}',
  eligibility text,
  deadline date,
  apply_url text,
  status text not null default 'published' check (status in ('draft', 'published', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.jobs enable row level security;

create policy "Anyone authenticated can view published jobs"
  on public.jobs for select
  using (status = 'published' or auth.uid() = recruiter_id or public.get_my_role() = 'admin');

create policy "Recruiters manage own jobs"
  on public.jobs for insert
  with check (auth.uid() = recruiter_id and public.get_my_role() in ('recruiter', 'admin'));

create policy "Recruiters update own jobs"
  on public.jobs for update
  using (auth.uid() = recruiter_id or public.get_my_role() = 'admin');

create policy "Recruiters delete own jobs"
  on public.jobs for delete
  using (auth.uid() = recruiter_id or public.get_my_role() = 'admin');

create table if not exists public.job_applications (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'applied' check (status in ('saved', 'applied', 'shortlisted', 'interviewing', 'selected', 'rejected')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(job_id, student_id)
);

alter table public.job_applications enable row level security;

create policy "Students manage own job applications"
  on public.job_applications for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

create policy "Recruiters view and update applications for their jobs"
  on public.job_applications for select
  using (
    exists (select 1 from public.jobs j where j.id = job_id and j.recruiter_id = auth.uid())
    or public.get_my_role() = 'admin'
  );

create policy "Recruiters update application status for their jobs"
  on public.job_applications for update
  using (
    exists (select 1 from public.jobs j where j.id = job_id and j.recruiter_id = auth.uid())
    or public.get_my_role() = 'admin'
  );

-- ============================================================
-- 10. RECRUITER SHORTLISTED CANDIDATES
-- ============================================================
create table if not exists public.shortlisted_candidates (
  id uuid primary key default uuid_generate_v4(),
  recruiter_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete set null,
  stage text not null default 'shortlisted' check (stage in ('shortlisted', 'interviewing', 'selected', 'rejected', 'archived')),
  match_score integer not null default 0,
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(recruiter_id, student_id)
);

alter table public.shortlisted_candidates enable row level security;

create policy "Recruiters manage own shortlist"
  on public.shortlisted_candidates for all
  using (auth.uid() = recruiter_id)
  with check (auth.uid() = recruiter_id and public.get_my_role() in ('recruiter', 'admin'));

-- ============================================================
-- 11. NOTIFICATIONS
-- ============================================================
create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info' check (type in ('info', 'success', 'warning', 'job', 'interview')),
  read boolean not null default false,
  link text,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

create policy "Users manage own notifications"
  on public.notifications for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Indexes for common queries
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_resumes_user on public.resumes(user_id, created_at desc);
create index if not exists idx_skill_gap_user on public.skill_gap_analyses(user_id, created_at desc);
create index if not exists idx_mock_interviews_user on public.mock_interviews(user_id, created_at desc);
create index if not exists idx_jobs_status on public.jobs(status, created_at desc);
create index if not exists idx_notifications_user on public.notifications(user_id, read, created_at desc);
