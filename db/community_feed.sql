-- Community feed: photo, video and text posts, reactions, comments, reports and the founder's review.
-- Nobody can read or write these tables directly. The browser may only call the public.feed_* functions.
-- Needs db/live_people.sql first (it shares live.keyof, live.pubof and the hourly network limit live.allow).
create schema if not exists feed;
revoke all on schema feed from public, anon, authenticated;

create table feed.person (key bytea primary key, pub text not null unique, name text not null, face smallint not null default 0, boss boolean not null default false, trusted boolean not null default false, banned boolean not null default false, at timestamptz not null default now());
create table feed.post (seq bigint generated always as identity primary key, id text not null unique default encode(extensions.gen_random_bytes(6), 'hex'), who text not null references feed.person (pub), kind text not null check (kind in ('photo', 'video', 'text')), body text not null default '',
  state text not null default 'new' check (state in ('new', 'wait', 'live', 'held', 'gone')), okay boolean not null default false, at timestamptz not null default now());
create index on feed.post (state, seq desc);
create index on feed.post (who, seq desc);
create table feed.file (path text primary key, post text not null references feed.post (id) on delete cascade, ord smallint not null, kind text not null check (kind in ('photo', 'video', 'cover')), w int not null, h int not null);
create index on feed.file (post);
create table feed.react (post text not null references feed.post (id) on delete cascade, who text not null, kind smallint not null check (kind between 1 and 6), primary key (post, who));
create table feed.note (id text primary key default encode(extensions.gen_random_bytes(6), 'hex'), post text not null references feed.post (id) on delete cascade, who text not null references feed.person (pub), body text not null, state text not null default 'live' check (state in ('live', 'held', 'gone')), okay boolean not null default false, at timestamptz not null default now());
create index on feed.note (post, at);
create index on feed.note (who, at);
create table feed.report (what text not null, id text not null, who text not null, why smallint not null, at timestamptz not null default now(), primary key (id, who));
-- one-time codes that make a browser the founder's; only the hash is kept
create table feed.code (hash bytea primary key, ends timestamptz not null default now() + interval '30 days');
alter table feed.person enable row level security; alter table feed.post enable row level security; alter table feed.file enable row level security; alter table feed.react enable row level security;
alter table feed.note enable row level security; alter table feed.report enable row level security; alter table feed.code enable row level security;

create function feed.boss(k text) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from feed.person where key = live.keyof(k) and boss) $$;
-- returns why a text cannot be published, or null. Everything goes to a person as well: this only stops the plain cases.
create function feed.refuse(t text) returns text language sql immutable set search_path = '' as $$ select case
  when t ~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069]' then 'It has hidden characters in it.'
  when t ~* '(https?:|www\.|\m[a-z0-9-]+\.(com|in|net|org|me|io|ly|gg|xyz|app|link|site|shop|online)\M)' then 'Links are not allowed here.'
  when t ~* '[a-z0-9._%+-]+@[a-z0-9-]+\.' then 'Do not share an email address in public.'
  when regexp_replace(t, '[ ().+-]', '', 'g') ~ '[0-9०-९]{9,}' then 'Do not share a phone number in public.'
  when t ~* '\m(fuck\w*|motherf\w*|shit\w*|bitch\w*|cunt\w*|nigg\w*|faggot\w*|whore|slut\w*|rape\w*|porn\w*|xxx|nudes?|madarch\w*|maderch\w*|bhench\w*|behench\w*|bhosd\w*|bhosad\w*|chut\w{0,3}|chutiy\w*|gaand\w*|gandu|randi|lund|harami\w*|kill yourself|kys)\M' or t ~ '(मादरचोद|बहनचोद|भेनचोद|भोसड|चूतिय|रंडी|गांडू)' then 'It has a word that is not allowed here.' end $$;

create function public.feed_me(k text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('pub', p.pub, 'name', p.name, 'face', p.face, 'boss', p.boss, 'trusted', p.trusted, 'banned', p.banned,
    'mine', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'kind', o.kind, 'body', left(o.body, 80), 'state', o.state) order by o.seq desc), '[]') from feed.post o where o.who = p.pub and o.state in ('wait', 'held')),
    'todo', case when p.boss then (select count(*) from feed.post where state in ('wait', 'held')) + (select count(*) from feed.note where state = 'held') end)
    from feed.person p where p.key = live.keyof(k)), jsonb_build_object('pub', live.pubof(k))) $$;

create function public.feed_name(k text, name text, face int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bytea := live.keyof(k); n text := btrim(regexp_replace(coalesce(name, ''), '\s+', ' ', 'g')); r text;
begin
  if char_length(n) not between 2 and 24 then return jsonb_build_object('no', 'A name has 2 to 24 letters.'); end if;
  if coalesce(face between 0 and 23, false) = false then raise exception 'bad value' using errcode = '22023'; end if;
  r := feed.refuse(n); if r is not null then return jsonb_build_object('no', r); end if;
  if n ~ '[<>@#/\\]' then return jsonb_build_object('no', 'Use only letters, numbers and spaces.'); end if;
  if not feed.boss(k) and regexp_replace(lower(n), '[^a-z]', '', 'g') ~ '(founder|admin|moderator|official|apnama|shankarkumar)' then return jsonb_build_object('no', 'That name is kept for the team.'); end if;
  if not exists (select 1 from feed.person p where p.key = me) and not live.allow(20::smallint, 20) then return jsonb_build_object('no', 'Too many new people from your network. Try again in an hour.'); end if;
  insert into feed.person (key, pub, name, face) values (me, live.pubof(k), n, feed_name.face) on conflict (key) do update set name = excluded.name, face = excluded.face;
  return public.feed_me(k);
end $$;

-- step 1 of posting: reserve the post and the exact file names that may be uploaded
create function public.feed_new(k text, body text, kind text, files jsonb default '[]') returns jsonb language plpgsql security definer set search_path = '' as $$
declare p feed.person; b text := btrim(coalesce(body, '')); o feed.post; f jsonb; i int := 0; ext text; r text; out jsonb := '[]'; nm text; n int;
begin
  select * into p from feed.person where key = live.keyof(k); if p.pub is null then return jsonb_build_object('no', 'Choose a name first.'); end if;
  if p.banned then return jsonb_build_object('no', 'This account can no longer post.'); end if;
  if char_length(b) > 1000 then return jsonb_build_object('no', 'The text is longer than 1000 letters.'); end if;
  if not p.boss then r := feed.refuse(b); if r is not null then return jsonb_build_object('no', r); end if; end if;
  if jsonb_typeof(files) is distinct from 'array' then raise exception 'bad value' using errcode = '22023'; end if; n := jsonb_array_length(files);
  if kind is null or not ((kind = 'text' and n = 0 and char_length(b) >= 2) or (kind = 'photo' and n between 1 and 4) or (kind = 'video' and n = 2)) then raise exception 'bad value' using errcode = '22023'; end if;
  if not p.boss and (select count(*) from feed.post q where q.who = p.pub and q.at > now() - interval '1 day') >= 10 then return jsonb_build_object('no', 'You can post 10 times a day. Come back tomorrow.'); end if;
  if not live.allow(21::smallint, 20) then return jsonb_build_object('no', 'Too many posts from your network. Try again in an hour.'); end if;
  if n > 0 and (select coalesce(sum((s.metadata->>'size')::bigint), 0) from storage.objects s where s.bucket_id = 'feed') > 850000000 then return jsonb_build_object('no', 'The photo and video space is full right now. You can still post text.'); end if;
  insert into feed.post (who, kind, body) values (p.pub, feed_new.kind, b) returning * into o;
  for f in select * from jsonb_array_elements(files) loop
    if kind = 'photo' or i = 1 then ext := 'jpg'; elsif f->>'t' in ('mp4', 'webm') then ext := f->>'t'; else raise exception 'bad value' using errcode = '22023'; end if;
    nm := o.id || '/' || encode(extensions.gen_random_bytes(16), 'hex') || '.' || ext;
    insert into feed.file (path, post, ord, kind, w, h) values (nm, o.id, i, case when kind = 'photo' then 'photo' when i = 0 then 'video' else 'cover' end, greatest(1, least(4000, (f->>'w')::int)), greatest(1, least(4000, (f->>'h')::int)));
    out := out || to_jsonb(nm); i := i + 1;
  end loop;
  return jsonb_build_object('id', o.id, 'paths', out);
end $$;

-- step 2: all files are there, so the post goes to review (or straight out for the founder and trusted people)
create function public.feed_done(k text, id text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p feed.person; s text;
begin
  select * into p from feed.person where key = live.keyof(k); if p.pub is null or p.banned then return jsonb_build_object('no', 'This account cannot post.'); end if;
  if exists (select 1 from feed.file f where f.post = feed_done.id and not exists (select 1 from storage.objects s where s.bucket_id = 'feed' and s.name = f.path)) then return jsonb_build_object('no', 'A file did not arrive. Try again.'); end if;
  s := case when p.boss or p.trusted then 'live' else 'wait' end;
  update feed.post o set state = s, okay = p.boss where o.id = feed_done.id and o.who = p.pub and o.state = 'new'; if not found then return jsonb_build_object('no', 'This post was not found.'); end if;
  return jsonb_build_object('state', s);
end $$;

create function feed.show(o feed.post, me text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', o.id, 'seq', o.seq, 'kind', o.kind, 'body', o.body, 'at', o.at, 'state', o.state, 'mine', o.who = me, 'by', (select jsonb_build_object('pub', p.pub, 'name', p.name, 'face', p.face, 'boss', p.boss, 'trusted', p.trusted) from feed.person p where p.pub = o.who),
    'files', (select coalesce(jsonb_agg(jsonb_build_object('path', f.path, 'kind', f.kind, 'w', f.w, 'h', f.h) order by f.ord), '[]') from feed.file f where f.post = o.id),
    'react', (select coalesce(jsonb_object_agg(q.kind, q.n), '{}') from (select r.kind, count(*) n from feed.react r where r.post = o.id group by 1) q), 'my', (select r.kind from feed.react r where r.post = o.id and r.who = me),
    'notes', (select count(*) from feed.note n where n.post = o.id and n.state = 'live')) $$;

create function public.feed_list(k text default null, before bigint default null, only_kind text default null, by_pub text default null, one text default null) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(feed.show(o, case when k is null then null else live.pubof(k) end) order by o.seq desc), '[]') from (
    select o.* from feed.post o where o.state = 'live' and (before is null or o.seq < before) and (only_kind is null or o.kind = only_kind) and (by_pub is null or o.who = by_pub) and (one is null or o.id = one) order by o.seq desc limit 10) o $$;

create function public.feed_react(k text, id text, kind int) returns boolean language plpgsql security definer set search_path = '' as $$
declare p text := live.pubof(k);
begin
  if not exists (select 1 from feed.post o where o.id = feed_react.id and o.state = 'live') then return false; end if;
  if coalesce(kind, 0) = 0 then delete from feed.react r where r.post = feed_react.id and r.who = p; return true; end if;
  if kind not between 1 and 6 then return false; end if;
  if not exists (select 1 from feed.react r where r.post = feed_react.id and r.who = p) and not live.allow(22::smallint, 200) then return false; end if;
  insert into feed.react (post, who, kind) values (feed_react.id, p, feed_react.kind) on conflict (post, who) do update set kind = excluded.kind; return true;
end $$;

create function public.feed_notes(k text, id text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'body', n.body, 'at', n.at, 'mine', k is not null and n.who = live.pubof(k), 'by', jsonb_build_object('pub', p.pub, 'name', p.name, 'face', p.face, 'boss', p.boss)) order by n.at), '[]')
  from (select n.* from feed.note n join feed.post o on o.id = n.post and o.state = 'live' where n.post = feed_notes.id and n.state = 'live' order by n.at desc limit 100) n join feed.person p on p.pub = n.who $$;

create function public.feed_note(k text, id text, body text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p feed.person; b text := btrim(regexp_replace(coalesce(body, ''), '\s+', ' ', 'g')); r text;
begin
  select * into p from feed.person where key = live.keyof(k); if p.pub is null then return jsonb_build_object('no', 'Choose a name first.'); end if;
  if p.banned then return jsonb_build_object('no', 'This account can no longer comment.'); end if;
  if char_length(b) not between 1 and 300 then return jsonb_build_object('no', 'A comment has 1 to 300 letters.'); end if;
  if not p.boss then r := feed.refuse(b); if r is not null then return jsonb_build_object('no', r); end if; end if;
  if not exists (select 1 from feed.post o where o.id = feed_note.id and o.state = 'live') then return jsonb_build_object('no', 'This post is gone.'); end if;
  if exists (select 1 from feed.note n where n.who = p.pub and n.at > now() - interval '5 seconds') or not live.allow(23::smallint, 40) then return jsonb_build_object('no', 'Slow down a little and try again.'); end if;
  insert into feed.note (post, who, body, okay) values (feed_note.id, p.pub, b, p.boss); return jsonb_build_object('ok', true);
end $$;

create function public.feed_drop(k text, what text, id text) returns boolean language plpgsql security definer set search_path = '' as $$
declare p text := live.pubof(k); b boolean := feed.boss(k);
begin
  if what = 'post' then update feed.post o set state = 'gone' where o.id = feed_drop.id and (o.who = p or b) and o.state <> 'gone';
  else update feed.note n set state = 'gone' where n.id = feed_drop.id and (n.who = p or b) and n.state <> 'gone'; end if; return found;
end $$;

-- three different people report: it is hidden until the founder has looked. What the founder has already approved after a report stays.
create function public.feed_report(k text, what text, id text, why int) returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if coalesce(why between 1 and 6, false) = false or what is null or what not in ('post', 'note') or not live.allow(24::smallint, 15) then return false; end if;
  if (what = 'post' and not exists (select 1 from feed.post o where o.id = feed_report.id and o.state = 'live')) or (what = 'note' and not exists (select 1 from feed.note o where o.id = feed_report.id and o.state = 'live')) then return false; end if;
  insert into feed.report (what, id, who, why) values (feed_report.what, feed_report.id, live.pubof(k), feed_report.why) on conflict do nothing;
  select count(*) into n from feed.report r where r.id = feed_report.id;
  if n >= 3 or why = 1 then update feed.post o set state = 'held' where o.id = feed_report.id and o.state = 'live' and not o.okay; update feed.note o set state = 'held' where o.id = feed_report.id and o.state = 'live' and not o.okay; end if;
  return true;
end $$;

-- ---------- the founder ----------
create function public.feed_claim(k text, code text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not live.allow(25::smallint, 10) then return false; end if;
  delete from feed.code c where c.hash = sha256(convert_to(coalesce(code, ''), 'UTF8')) and c.ends > now(); if not found then return false; end if;
  insert into feed.person (key, pub, name, face, boss) values (live.keyof(k), live.pubof(k), 'Shankar Kumar', 0, true) on conflict (key) do update set boss = true, name = 'Shankar Kumar', banned = false; return true;
end $$;

create function public.feed_queue(k text) returns jsonb language sql stable security definer set search_path = '' as $$
  select case when feed.boss(k) then jsonb_build_object(
    'posts', (select coalesce(jsonb_agg(feed.show(o, null) || jsonb_build_object('why', (select coalesce(jsonb_agg(r.why), '[]') from feed.report r where r.id = o.id)) order by o.seq), '[]') from (select o.* from feed.post o where o.state in ('wait', 'held') order by o.seq limit 20) o),
    'notes', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'post', n.post, 'body', n.body, 'by', p.name, 'pub', p.pub, 'why', (select coalesce(jsonb_agg(r.why), '[]') from feed.report r where r.id = n.id)) order by n.at), '[]') from feed.note n join feed.person p on p.pub = n.who where n.state = 'held')) end $$;

create function public.feed_judge(k text, id text, say text) returns boolean language plpgsql security definer set search_path = '' as $$
declare w text;
begin
  if not feed.boss(k) or say is null or say not in ('ok', 'no', 'trust', 'ban') then return false; end if;
  select o.who into w from feed.post o where o.id = feed_judge.id; if w is null then select n.who into w from feed.note n where n.id = feed_judge.id; end if; if w is null then return false; end if;
  if say in ('ok', 'trust') then
    update feed.post o set state = 'live', okay = o.state = 'held' where o.id = feed_judge.id and o.state in ('wait', 'held'); update feed.note n set state = 'live', okay = true where n.id = feed_judge.id and n.state = 'held'; delete from feed.report r where r.id = feed_judge.id;
    if say = 'trust' then update feed.person p set trusted = true where p.pub = w; end if;
  else
    update feed.post o set state = 'gone' where o.id = feed_judge.id; update feed.note n set state = 'gone' where n.id = feed_judge.id;
    if say = 'ban' then update feed.person p set banned = true, trusted = false where p.pub = w and not p.boss; if found then update feed.post o set state = 'gone' where o.who = w; update feed.note n set state = 'gone' where n.who = w; end if; end if;
  end if; return true;
end $$;

-- ---------- files ----------
create function feed.slot(p text) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from feed.file f join feed.post o on o.id = f.post where f.path = p and o.state = 'new' and o.at > now() - interval '30 minutes') $$;
create function feed.shown(p text) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from feed.file f join feed.post o on o.id = f.post where f.path = p and o.state = 'live') $$;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('feed', 'feed', false, 12582912, array['image/jpeg', 'video/mp4', 'video/webm']);
create policy "feed: upload only a reserved file" on storage.objects for insert to anon with check (bucket_id = 'feed' and feed.slot(name));
create policy "feed: see only published files" on storage.objects for select to anon using (bucket_id = 'feed' and feed.shown(name));

-- used by the edge function "feed-files" (service role only): which files must go, and forget them
create function public.feed_doomed() returns setof text language sql stable security definer set search_path = '' as $$ select f.path from feed.file f join feed.post o on o.id = f.post where o.state = 'gone' or (o.state = 'new' and o.at < now() - interval '1 hour') limit 100 $$;
create function public.feed_swept(paths text[]) returns void language sql security definer set search_path = '' as $$
  delete from feed.file where path = any (paths); $$;

revoke execute on all functions in schema feed from public, anon, authenticated;
grant execute on function feed.slot(text), feed.shown(text) to anon;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'feed\_%' loop
    execute format('revoke execute on function %s from public, authenticated, anon', f); execute format('grant execute on function %s to %s', f, case when f::text like '%feed_doomed%' or f::text like '%feed_swept%' then 'service_role' else 'anon, service_role' end); end loop; end $$;

create extension if not exists pg_net;
select cron.schedule('feed-clean', '23 * * * *', $$
  select net.http_post(url := 'https://zsnltxufxeqgdlpdgrsk.supabase.co/functions/v1/feed-files', body := '{"do":"sweep"}'::jsonb);
  delete from feed.note where state = 'gone' and at < now() - interval '7 days';
  delete from feed.post o where (o.state = 'gone' or (o.state = 'new' and o.at < now() - interval '2 hours')) and not exists (select 1 from feed.file f where f.post = o.id);
  delete from feed.report where at < now() - interval '90 days' $$);
