
-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Student',
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles readable" on public.profiles for select using (true);
create policy "profiles self update" on public.profiles for update using (auth.uid() = id);
create policy "profiles self insert" on public.profiles for insert with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Colleges
create table public.colleges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  city text not null,
  state text not null,
  type text not null check (type in ('Government','Private','Deemed','Autonomous')),
  category text not null check (category in ('Engineering','Medical','Management','Arts','Law','Science')),
  fees_min int not null default 0,
  fees_max int not null default 0,
  rating numeric(2,1) not null default 0,
  rating_count int not null default 0,
  established int,
  ranking int,
  accreditation text,
  description text,
  hero_image_url text,
  avg_package int default 0,
  highest_package int default 0,
  placement_rate int default 0,
  top_recruiters text[] default '{}',
  created_at timestamptz not null default now()
);
create index colleges_search_idx on public.colleges using gin (to_tsvector('english', name || ' ' || city || ' ' || state));
create index colleges_filter_idx on public.colleges (category, state, rating);
alter table public.colleges enable row level security;
create policy "colleges public read" on public.colleges for select using (true);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  name text not null,
  duration text not null,
  fees int not null default 0,
  seats int default 0
);
alter table public.courses enable row level security;
create policy "courses public read" on public.courses for select using (true);

create table public.exam_cutoffs (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  exam text not null,
  branch text not null,
  category text not null default 'General',
  closing_rank int not null,
  year int not null default 2024
);
create index cutoffs_lookup on public.exam_cutoffs (exam, closing_rank);
alter table public.exam_cutoffs enable row level security;
create policy "cutoffs public read" on public.exam_cutoffs for select using (true);

-- Reviews
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);
alter table public.reviews enable row level security;
create policy "reviews public read" on public.reviews for select using (true);
create policy "reviews insert own" on public.reviews for insert with check (auth.uid() = user_id);
create policy "reviews delete own" on public.reviews for delete using (auth.uid() = user_id);

-- Q&A
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  college_id uuid references public.colleges(id) on delete set null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);
alter table public.questions enable row level security;
create policy "questions public read" on public.questions for select using (true);
create policy "questions insert own" on public.questions for insert with check (auth.uid() = user_id);
create policy "questions delete own" on public.questions for delete using (auth.uid() = user_id);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
alter table public.answers enable row level security;
create policy "answers public read" on public.answers for select using (true);
create policy "answers insert own" on public.answers for insert with check (auth.uid() = user_id);
create policy "answers delete own" on public.answers for delete using (auth.uid() = user_id);

-- Saved items
create table public.saved_colleges (
  user_id uuid not null references auth.users(id) on delete cascade,
  college_id uuid not null references public.colleges(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, college_id)
);
alter table public.saved_colleges enable row level security;
create policy "saved self read" on public.saved_colleges for select using (auth.uid() = user_id);
create policy "saved self insert" on public.saved_colleges for insert with check (auth.uid() = user_id);
create policy "saved self delete" on public.saved_colleges for delete using (auth.uid() = user_id);

create table public.saved_comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Comparison',
  college_ids uuid[] not null,
  created_at timestamptz not null default now()
);
alter table public.saved_comparisons enable row level security;
create policy "comp self read" on public.saved_comparisons for select using (auth.uid() = user_id);
create policy "comp self insert" on public.saved_comparisons for insert with check (auth.uid() = user_id);
create policy "comp self delete" on public.saved_comparisons for delete using (auth.uid() = user_id);
