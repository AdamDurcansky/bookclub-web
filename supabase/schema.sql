create extension if not exists pgcrypto;

create table if not exists public.club_members (
  email text primary key,
  role text not null default 'editor' check (role in ('editor', 'admin')),
  created_at timestamptz not null default now(),
  constraint club_members_email_lowercase check (email = lower(email))
);

alter table public.club_members
  alter column role set default 'editor';

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  author text not null check (length(trim(author)) > 0),
  genre text not null default 'iné',
  club_notes text,
  club_rating numeric(5,3) check (club_rating between 1 and 10),
  cover_url text,
  isbn text,
  read_on date,
  created_at timestamptz not null default now()
);

alter table public.books
  add column if not exists club_rating numeric(5,3),
  add column if not exists cover_url text,
  add column if not exists isbn text;

alter table public.books
  drop constraint if exists books_club_rating_check;

alter table public.books
  add constraint books_club_rating_check
  check (club_rating is null or club_rating between 1 and 10);

create table if not exists public.book_reviews (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 10),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, user_id)
);

do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conrelid = 'public.book_reviews'::regclass
      and conname = 'book_reviews_rating_check'
      and pg_get_constraintdef(oid) like '%<= 5%'
  ) then
    update public.book_reviews set rating = rating * 2;
  end if;
end;
$$;

alter table public.book_reviews
  drop constraint if exists book_reviews_rating_check;

alter table public.book_reviews
  add constraint book_reviews_rating_check
  check (rating between 1 and 10);

create or replace function public.is_club_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.club_members
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
      and role in ('editor', 'admin')
  );
$$;

revoke all on function public.is_club_editor() from public;
grant execute on function public.is_club_editor() to anon, authenticated;

create or replace function public.get_book_rating_averages()
returns table (book_id uuid, average_rating numeric, rating_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select reviews.book_id, round(avg(reviews.rating)::numeric, 1), count(*)
  from public.book_reviews as reviews
  group by reviews.book_id;
$$;

revoke all on function public.get_book_rating_averages() from public;
grant execute on function public.get_book_rating_averages() to anon, authenticated;

alter table public.club_members enable row level security;
alter table public.books enable row level security;
alter table public.book_reviews enable row level security;

drop policy if exists "Members can read their own role" on public.club_members;
create policy "Members can read their own role"
  on public.club_members for select to authenticated
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "Books are public to read" on public.books;
create policy "Books are public to read"
  on public.books for select to anon, authenticated using (true);

drop policy if exists "Editors can add books" on public.books;
create policy "Editors can add books"
  on public.books for insert to authenticated
  with check (public.is_club_editor());

drop policy if exists "Editors can update books" on public.books;
create policy "Editors can update books"
  on public.books for update to authenticated
  using (public.is_club_editor()) with check (public.is_club_editor());

drop policy if exists "Editors can delete books" on public.books;
create policy "Editors can delete books"
  on public.books for delete to authenticated
  using (public.is_club_editor());

drop policy if exists "Reviews are public to read" on public.book_reviews;
drop policy if exists "Members can read their own reviews" on public.book_reviews;
create policy "Members can read their own reviews"
  on public.book_reviews for select to authenticated
  using (public.is_club_editor() and user_id = auth.uid());

drop policy if exists "Editors can add their own reviews" on public.book_reviews;
create policy "Editors can add their own reviews"
  on public.book_reviews for insert to authenticated
  with check (public.is_club_editor() and user_id = auth.uid());

drop policy if exists "Editors can update their own reviews" on public.book_reviews;
create policy "Editors can update their own reviews"
  on public.book_reviews for update to authenticated
  using (public.is_club_editor() and user_id = auth.uid())
  with check (public.is_club_editor() and user_id = auth.uid());

drop policy if exists "Editors can delete their own reviews" on public.book_reviews;
create policy "Editors can delete their own reviews"
  on public.book_reviews for delete to authenticated
  using (public.is_club_editor() and user_id = auth.uid());

grant select on public.books to anon, authenticated;
revoke all on public.book_reviews from anon;
grant select on public.book_reviews to authenticated;
grant insert, update, delete on public.books, public.book_reviews to authenticated;
revoke all on public.club_members from anon, authenticated;
grant select on public.club_members to authenticated;

-- After users sign in at least once, grant editing access by adding their
-- lowercase email address. Run this in the Supabase SQL Editor:
-- insert into public.club_members (email, role)
-- values ('clen@vaszbor.sk', 'editor')
-- on conflict (email) do update set role = excluded.role;
