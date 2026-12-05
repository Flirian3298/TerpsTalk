-- In Supabase: SQL Editor -> einfuegen -> Run
create table profiles(id uuid primary key references auth.users on delete cascade,
  username text unique not null, is_adult boolean not null default false, created_at timestamptz default now());
create table entries(id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade,
  kind text not null check (kind in ('use','order')), day date not null default current_date,
  strain text not null, grams numeric not null check (grams > 0), note text, created_at timestamptz default now());
create table posts(id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade,
  category text not null check (category in ('Post','Erfahrung')), strain text, body text not null, created_at timestamptz default now());
create table likes(post_id uuid references posts on delete cascade, user_id uuid references profiles on delete cascade, primary key(post_id,user_id));
create table comments(id uuid primary key default gen_random_uuid(), target_id uuid not null,
  user_id uuid not null references profiles on delete cascade, body text not null, created_at timestamptz default now());
create table follows(follower uuid references profiles on delete cascade, followee uuid references profiles on delete cascade, primary key(follower,followee));

create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,username,is_adult) values(new.id,
  coalesce(new.raw_user_meta_data->>'username','user'||substr(new.id::text,1,6)),
  coalesce((new.raw_user_meta_data->>'adult')::boolean,false)); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

alter table profiles enable row level security; alter table entries enable row level security; alter table posts enable row level security;
alter table likes enable row level security; alter table comments enable row level security; alter table follows enable row level security;

create policy "read profiles" on profiles for select to authenticated using (true);
create policy "read entries" on entries for select to authenticated using (true);
create policy "read posts" on posts for select to authenticated using (true);
create policy "read likes" on likes for select to authenticated using (true);
create policy "read comments" on comments for select to authenticated using (true);
create policy "read own follows" on follows for select to authenticated using (follower = auth.uid());

-- Schreiben nur als eigener Nutzer und nur wenn 18+ bestaetigt
create function is_adult() returns boolean language sql security definer set search_path=public as
  $$ select coalesce((select is_adult from profiles where id = auth.uid()), false) $$;
create policy "own entries" on entries for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and is_adult());
create policy "own posts" on posts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and is_adult());
create policy "own likes" on likes for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and is_adult());
create policy "own comments" on comments for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and is_adult());
create policy "own follows" on follows for all to authenticated using (follower = auth.uid()) with check (follower = auth.uid());

-- Offizielle Rangliste, serverseitig berechnet (10 Punkte pro Post, 10 pro Like)
create view leaderboard as
select p.id, p.username,
  (select count(*) from posts x where x.user_id = p.id) * 10
  + (select count(*) from likes l join posts x on x.id = l.post_id where x.user_id = p.id) * 10 as points
from profiles p;
grant select on leaderboard to authenticated;

-- ===== Sicherheit & Pflichtfunktionen =====
alter table posts add check (char_length(body) <= 1000);
alter table comments add check (char_length(body) <= 500);
alter table entries add check (grams <= 1000 and char_length(coalesce(note,'')) <= 300);

create table reports(id uuid primary key default gen_random_uuid(), reporter uuid not null references profiles on delete cascade,
  target_type text not null, target_id uuid not null, reason text, created_at timestamptz default now());
alter table reports enable row level security;
create policy "send reports" on reports for insert to authenticated with check (reporter = auth.uid());
-- Meldungen liest nur du im Supabase-Dashboard (Table Editor -> reports)

create table blocks(blocker uuid references profiles on delete cascade, blocked uuid references profiles on delete cascade, primary key(blocker, blocked));
alter table blocks enable row level security;
create policy "own blocks" on blocks for all to authenticated using (blocker = auth.uid()) with check (blocker = auth.uid());

-- Konto komplett loeschen (loescht auch alle Eintraege, Posts, Kommentare)
create function delete_my_account() returns void language sql security definer set search_path = public, auth as
  $$ delete from auth.users where id = auth.uid() $$;
grant execute on function delete_my_account() to authenticated;
