-- Community accounts, follows, 24-hour stories and songs. Run after db/community_feed.sql.
-- An account is a username and a password. No email or phone number is asked, so a lost password is replaced with a recovery code.
-- The browser keeps a random session key. Only hashes of passwords, recovery codes and session keys are stored.
alter table feed.person add column bio text not null default '', add column pic text;
alter table feed.post add column story boolean not null default false, add column tune text, add column title text not null default '', add column live_at timestamptz;
update feed.post set live_at = at where state = 'live';
alter table feed.post drop constraint post_kind_check, add constraint post_kind_check check (kind in ('photo', 'video', 'text', 'song', 'face'));
alter table feed.file drop constraint file_kind_check, add constraint file_kind_check check (kind in ('photo', 'video', 'cover', 'sound'));
create index on feed.post (live_at) where story and state = 'live';

create table feed.account (pub text primary key references feed.person (pub) on delete cascade, handle text not null unique check (handle ~ '^[a-z][a-z0-9_]{2,19}$'), pass text not null, code bytea not null, at timestamptz not null default now());
create table feed.session (key bytea primary key, pub text not null references feed.account (pub) on delete cascade, at timestamptz not null default now(), used timestamptz not null default now());
create index on feed.session (pub, used);
create table feed.miss (handle text not null, at timestamptz not null default now());
create index on feed.miss (handle, at);
create table feed.follow (who text not null references feed.person (pub) on delete cascade, whom text not null references feed.person (pub) on delete cascade, at timestamptz not null default now(), primary key (who, whom), check (who <> whom));
create index on feed.follow (whom);
create table feed.seen (post text not null references feed.post (id) on delete cascade, who text not null, primary key (post, who));
alter table feed.account enable row level security; alter table feed.session enable row level security; alter table feed.miss enable row level security; alter table feed.follow enable row level security; alter table feed.seen enable row level security;

-- who a key belongs to: a signed-in session, or a person without an account. The old key of someone who made an account stops working.
create function feed.pubof(k text) returns text language sql stable set search_path = '' as $$
  select coalesce((select s.pub from feed.session s where s.key = live.keyof(k)), (select q.p from (select live.pubof(k) p) q where not exists (select 1 from feed.account a where a.pub = q.p))) $$;
create function feed.hash(pass text) returns text language sql volatile set search_path = '' as $$ select extensions.crypt(encode(sha256(convert_to(pass, 'UTF8')), 'hex'), extensions.gen_salt('bf', 10)) $$;
create function feed.same(pass text, hash text) returns boolean language sql immutable set search_path = '' as $$ select extensions.crypt(encode(sha256(convert_to(pass, 'UTF8')), 'hex'), hash) = hash $$;
create function feed.weak(pass text, handle text) returns text language sql immutable set search_path = '' as $$ select case
  when coalesce(char_length(pass), 0) < 8 then 'A password has 8 letters or more.' when char_length(pass) > 200 then 'This password is too long.'
  when position(handle in lower(pass)) > 0 then 'Do not use your username inside the password.'
  when lower(pass) ~ '^(.)\1+$' or lower(pass) ~ '^(12345678(9|90)?|0?987654321|password[0-9!@]*|passw0rd|qwerty(uiop|[0-9]+)|1q2w3e4r(5t)?|abcd1234|abc12345|iloveyou[0-9]*|india@?[0-9]+|admin@?[0-9]+|welcome@?[0-9]+|humindhub[0-9]*|11223344|12341234|password)$' then 'This password is too easy to guess.' end $$;
create function feed.start(p text) returns text language plpgsql set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(16), 'hex');
begin
  insert into feed.session (key, pub) values (live.keyof(t), p);
  delete from feed.session s where s.pub = p and s.key not in (select x.key from feed.session x where x.pub = p order by x.used desc limit 10); return t;
end $$;
create function feed.newcode(p text) returns text language plpgsql set search_path = '' as $$
declare c text := encode(extensions.gen_random_bytes(10), 'hex'); begin update feed.account a set code = sha256(convert_to(c, 'UTF8')) where a.pub = p; return c; end $$;
create function feed.card(p feed.person) returns jsonb language sql stable set search_path = '' as $$ select jsonb_build_object('pub', p.pub, 'name', p.name, 'face', p.face, 'pic', p.pic, 'boss', p.boss, 'trusted', p.trusted, 'handle', (select a.handle from feed.account a where a.pub = p.pub)) $$;
create or replace function feed.boss(k text) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from feed.person where pub = feed.pubof(k) and boss) $$;

-- the 24 hours of a story start when it is published; a published profile photo replaces the one before
create function feed.turned() returns trigger language plpgsql set search_path = '' as $$
declare f text;
begin
  if new.state = 'live' and new.live_at is null then new.live_at := now(); end if;
  if new.kind = 'face' then
    select x.path into f from feed.file x where x.post = new.id limit 1;
    if new.state = 'live' then update feed.post o set state = 'gone' where o.who = new.who and o.kind = 'face' and o.state = 'live' and o.id <> new.id; update feed.person p set pic = f where p.pub = new.who;
    else update feed.person p set pic = null where p.pub = new.who and p.pic = f; end if;
  end if; return new;
end $$;
create trigger turned before update of state on feed.post for each row when (old.state is distinct from new.state) execute function feed.turned();

-- ---------- accounts ----------
drop function public.feed_me(text); drop function public.feed_name(text, text, int);
create function public.feed_me(k text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := feed.pubof(k); p feed.person;
begin
  if me is null then return jsonb_build_object('out', true); end if;
  update feed.session s set used = now() where s.key = live.keyof(k) and s.used < now() - interval '1 day';
  select * into p from feed.person x where x.pub = me; if p.pub is null then return jsonb_build_object('pub', me); end if;
  return feed.card(p) || jsonb_build_object('banned', p.banned, 'bio', p.bio, 'followers', (select count(*) from feed.follow f where f.whom = me), 'following', (select count(*) from feed.follow f where f.who = me),
    'mine', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'kind', o.kind, 'story', o.story, 'body', left(o.body, 80), 'state', o.state) order by o.seq desc), '[]') from feed.post o where o.who = me and o.state in ('wait', 'held')),
    'todo', case when p.boss then (select count(*) from feed.post where state in ('wait', 'held')) + (select count(*) from feed.note where state = 'held') + (select count(distinct r.id) from feed.report r where r.what = 'person') end);
end $$;

create function public.feed_name(k text, name text, face int, bio text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := feed.pubof(k); n text := btrim(regexp_replace(coalesce(name, ''), '\s+', ' ', 'g')); b text := btrim(regexp_replace(coalesce(bio, ''), '\s+', ' ', 'g')); r text;
begin
  if me is null then return jsonb_build_object('no', 'Please log in again.'); end if;
  if char_length(n) not between 2 and 24 then return jsonb_build_object('no', 'A name has 2 to 24 letters.'); end if;
  if char_length(b) > 150 then return jsonb_build_object('no', 'The text about you has up to 150 letters.'); end if;
  if coalesce(face between 0 and 23, false) = false then raise exception 'bad value' using errcode = '22023'; end if;
  r := coalesce(feed.refuse(n), feed.refuse(b)); if r is not null then return jsonb_build_object('no', r); end if;
  if n ~ '[<>@#/\\]' then return jsonb_build_object('no', 'Use only letters, numbers and spaces.'); end if;
  if not feed.boss(k) and regexp_replace(lower(n), '[^a-z]', '', 'g') ~ '(founder|admin|moderator|official|apnama|humindhub)' then return jsonb_build_object('no', 'That name is kept for the team.'); end if;
  if not exists (select 1 from feed.person p where p.pub = me) and not live.allow(20::smallint, 20) then return jsonb_build_object('no', 'Too many new people from your network. Try again in an hour.'); end if;
  insert into feed.person (key, pub, name, face) values (live.keyof(k), me, n, feed_name.face) on conflict (pub) do update set name = excluded.name, face = excluded.face;
  if feed_name.bio is not null then update feed.person p set bio = b where p.pub = me; end if;
  return public.feed_me(k);
end $$;

create function public.feed_join(k text, handle text, pass text, name text, face int, grown boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := feed.pubof(k); h text := lower(btrim(coalesce(handle, ''))); r text; o jsonb;
begin
  if me is null or exists (select 1 from feed.account a where a.pub = me) then return jsonb_build_object('no', 'You already have an account here. Log out first.'); end if;
  if grown is distinct from true then return jsonb_build_object('no', 'Please confirm your age first.'); end if;
  if h !~ '^[a-z][a-z0-9_]{2,19}$' then return jsonb_build_object('no', 'A username has 3 to 20 letters, numbers or _ and starts with a letter (a to z).'); end if;
  r := feed.refuse(replace(h, '_', ' ')); if r is not null then return jsonb_build_object('no', r); end if;
  if not feed.boss(k) and replace(h, '_', '') ~ '(founder|admin|moderator|official|support|apnama|humindhub)' then return jsonb_build_object('no', 'That username is kept for the team.'); end if;
  r := feed.weak(pass, h); if r is not null then return jsonb_build_object('no', r); end if;
  if not live.allow(26::smallint, 20) then return jsonb_build_object('no', 'Too many tries from your network. Try again in an hour.'); end if;
  if exists (select 1 from feed.account a where a.handle = h) then return jsonb_build_object('no', 'This username is taken. Try another one.'); end if;
  o := public.feed_name(k, name, face); if o ? 'no' then return o; end if; if (o->>'banned')::boolean then return jsonb_build_object('no', 'This account can no longer post.'); end if;
  begin insert into feed.account (pub, handle, pass, code) values (me, h, feed.hash(pass), ''); exception when unique_violation then return jsonb_build_object('no', 'This username is taken. Try another one.'); end;
  return jsonb_build_object('k', feed.start(me), 'code', feed.newcode(me));
end $$;

create function public.feed_login(handle text, pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h text := lower(btrim(coalesce(handle, ''), ' @')); a feed.account;
begin
  if char_length(h) > 20 or coalesce(char_length(pass), 0) not between 1 and 200 then return jsonb_build_object('no', 'The username or the password is wrong.'); end if;
  if not live.allow(27::smallint, 60) or (select count(*) from feed.miss m where m.handle = h and m.at > now() - interval '15 minutes') >= 10 then return jsonb_build_object('no', 'Too many tries. Wait 15 minutes, or use your recovery code.'); end if;
  select * into a from feed.account x where x.handle = h;
  -- the same work is done for a username that does not exist
  if not feed.same(pass, coalesce(a.pass, '$2a$10$abcdefghijklmnopqrstuuZ1ZJ8Yk0mYb7sQx5R1l8vQ2n6mT3a5C')) or a.pub is null then insert into feed.miss (handle) values (h); return jsonb_build_object('no', 'The username or the password is wrong.'); end if;
  delete from feed.miss m where m.handle = h; return jsonb_build_object('k', feed.start(a.pub));
end $$;

create function public.feed_reset(handle text, code text, pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a feed.account; r text;
begin
  if not live.allow(28::smallint, 10) then return jsonb_build_object('no', 'Too many tries. Try again in an hour.'); end if;
  select * into a from feed.account x where x.handle = lower(btrim(coalesce(feed_reset.handle, ''), ' @')) and x.code = sha256(convert_to(regexp_replace(lower(coalesce(feed_reset.code, '')), '[^0-9a-f]', '', 'g'), 'UTF8'));
  if a.pub is null then return jsonb_build_object('no', 'The username or the recovery code is wrong.'); end if;
  r := feed.weak(feed_reset.pass, a.handle); if r is not null then return jsonb_build_object('no', r); end if;
  update feed.account x set pass = feed.hash(feed_reset.pass) where x.pub = a.pub; delete from feed.session s where s.pub = a.pub; delete from feed.miss m where m.handle = a.handle;
  return jsonb_build_object('k', feed.start(a.pub), 'code', feed.newcode(a.pub));
end $$;

-- the signed-in account whose password was given again, or null
create function feed.sure(k text, pass text) returns feed.account language plpgsql set search_path = '' as $$
declare a feed.account;
begin
  select x.* into a from feed.session s join feed.account x on x.pub = s.pub where s.key = live.keyof(k); if a.pub is null then return null; end if;
  if not live.allow(27::smallint, 60) or (select count(*) from feed.miss m where m.handle = a.handle and m.at > now() - interval '15 minutes') >= 10 then return null; end if;
  if coalesce(feed.same(pass, a.pass), false) then return a; end if; insert into feed.miss (handle) values (a.handle); return null;
end $$;
create function public.feed_pass(k text, old text, pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a feed.account := feed.sure(k, old); r text;
begin
  if a.pub is null then return jsonb_build_object('no', 'The password you use now is not right.'); end if;
  r := feed.weak(pass, a.handle); if r is not null then return jsonb_build_object('no', r); end if;
  update feed.account x set pass = feed.hash(feed_pass.pass) where x.pub = a.pub; delete from feed.session s where s.pub = a.pub and s.key <> live.keyof(k); return jsonb_build_object('code', feed.newcode(a.pub));
end $$;
create function public.feed_out(k text, everywhere boolean default false) returns boolean language plpgsql security definer set search_path = '' as $$
declare p text; begin select s.pub into p from feed.session s where s.key = live.keyof(k); delete from feed.session s where s.key = live.keyof(k) or (everywhere and s.pub = p); return p is not null; end $$;
-- everything the person posted disappears at once; the hourly job removes the rest
create function public.feed_leave(k text, pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a feed.account := feed.sure(k, pass);
begin
  if a.pub is null then return jsonb_build_object('no', 'The password is not right.'); end if;
  update feed.post o set state = 'gone' where o.who = a.pub and o.state <> 'gone'; update feed.note n set state = 'gone' where n.who = a.pub; delete from feed.react r where r.who = a.pub; delete from feed.seen s where s.who = a.pub; delete from feed.report r where r.who = a.pub or r.id = a.pub;
  delete from feed.follow f where f.who = a.pub or f.whom = a.pub; delete from feed.account x where x.pub = a.pub;
  update feed.person p set name = '', bio = '', pic = null, boss = false, trusted = false, banned = true, key = extensions.gen_random_bytes(32) where p.pub = a.pub; return jsonb_build_object('ok', true);
end $$;

-- ---------- people ----------
create function public.feed_person(k text, u text) returns jsonb language sql stable security definer set search_path = '' as $$
  select feed.card(p) || jsonb_build_object('bio', p.bio, 'me', p.pub = feed.pubof(k), 'posts', (select count(*) from feed.post o where o.who = p.pub and o.state = 'live' and not o.story and o.kind <> 'face'),
    'followers', (select count(*) from feed.follow f where f.whom = p.pub), 'following', (select count(*) from feed.follow f where f.who = p.pub), 'followed', exists (select 1 from feed.follow f where f.whom = p.pub and f.who = feed.pubof(k)))
  from feed.person p where p.name <> '' and not p.banned and (p.pub = u or p.pub = (select a.pub from feed.account a where a.handle = lower(u))) $$;
create function public.feed_follow(k text, pub text, yes boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := feed.pubof(k);
begin
  if not exists (select 1 from feed.account a where a.pub = me) then return jsonb_build_object('no', 'Make an account or log in to follow people.'); end if;
  if yes is distinct from true then delete from feed.follow f where f.who = me and f.whom = feed_follow.pub; return jsonb_build_object('ok', true); end if;
  if me = feed_follow.pub or not exists (select 1 from feed.person p where p.pub = feed_follow.pub and p.name <> '' and not p.banned) or exists (select 1 from feed.person p where p.pub = me and p.banned) then return jsonb_build_object('no', 'This person cannot be followed.'); end if;
  if (select count(*) from feed.follow f where f.who = me) >= 2000 or not live.allow(29::smallint, 200) then return jsonb_build_object('no', 'That was a lot of people. Try again in an hour.'); end if;
  insert into feed.follow (who, whom) values (me, feed_follow.pub) on conflict do nothing; return jsonb_build_object('ok', true);
end $$;
create function public.feed_people(k text, pub text, what text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(feed.card(p) order by f.at desc), '[]') from (select case when what = 'followers' then x.who else x.whom end id, x.at from feed.follow x where (what = 'followers' and x.whom = feed_people.pub) or (what = 'following' and x.who = feed_people.pub) order by x.at desc limit 100) f join feed.person p on p.pub = f.id and not p.banned $$;
create function public.feed_find(k text, q text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s text := lower(regexp_replace(btrim(coalesce(q, ''), ' @'), '([%_\\])', '\\\1', 'g'));
begin
  if char_length(s) not between 2 and 40 or not live.allow(30::smallint, 300) then return '[]'; end if;
  return (select coalesce(jsonb_agg(feed.card(p)), '[]') from (select p.* from feed.person p join feed.account a on a.pub = p.pub where not p.banned and (a.handle like s || '%' or lower(p.name) like '%' || s || '%') order by a.handle like s || '%' desc, a.handle limit 20) p);
end $$;

-- ---------- posts, stories and songs ----------
drop function public.feed_new(text, text, text, jsonb);
-- extra: {"story": true, "tune": "code of a tune of this site" or "sound": true for an uploaded sound, "title": "name of the song"}
create function public.feed_new(k text, body text, kind text, files jsonb default '[]', extra jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare p feed.person; b text := btrim(coalesce(body, '')); o feed.post; f jsonb; i int := 0; ext text; r text; out jsonb := '[]'; nm text; n int; own boolean := coalesce(extra->>'sound', '') = 'true'; st boolean := coalesce(extra->>'story', '') = 'true'; tn text := extra->>'tune'; ti text := btrim(regexp_replace(coalesce(extra->>'title', ''), '\s+', ' ', 'g'));
begin
  select * into p from feed.person x where x.pub = feed.pubof(k); if p.pub is null then return jsonb_build_object('no', 'Choose a name first.'); end if;
  if p.banned then return jsonb_build_object('no', 'This account can no longer post.'); end if;
  if char_length(b) > (case when st then 200 else 1000 end) then return jsonb_build_object('no', case when st then 'The text of a story has up to 200 letters.' else 'The text is longer than 1000 letters.' end); end if;
  if char_length(ti) > 60 then return jsonb_build_object('no', 'The name of the song has up to 60 letters.'); end if;
  if own and char_length(ti) < 2 then return jsonb_build_object('no', 'Write the name of the song or the sound.'); end if;
  if not p.boss then r := coalesce(feed.refuse(b), feed.refuse(ti)); if r is not null then return jsonb_build_object('no', r); end if; end if;
  if jsonb_typeof(files) is distinct from 'array' or (own and tn is not null) or tn !~ '^[a-z][a-z0-9-]{1,29}$' then raise exception 'bad value' using errcode = '22023'; end if; n := jsonb_array_length(files);
  if kind is null or not ((kind = 'text' and n = 0 and char_length(b) >= 2) or (kind = 'photo' and n between 1 and case when st then 1 else 4 end) or (kind = 'video' and n = 2 and not own and tn is null) or (kind = 'song' and n = 0 and not st and (own or tn is not null)) or (kind = 'face' and n = 1 and not st and not own and tn is null and b = '')) then raise exception 'bad value' using errcode = '22023'; end if;
  if (st or kind = 'face') and not exists (select 1 from feed.account a where a.pub = p.pub) then return jsonb_build_object('no', 'Make an account or log in first.'); end if;
  if not p.boss and (select count(*) from feed.post q where q.who = p.pub and q.at > now() - interval '1 day' and q.story = st) >= 10 then return jsonb_build_object('no', case when st then 'You can share 10 stories a day. Come back tomorrow.' else 'You can post 10 times a day. Come back tomorrow.' end); end if;
  if not live.allow(21::smallint, 20) then return jsonb_build_object('no', 'Too many posts from your network. Try again in an hour.'); end if;
  if (n > 0 or own) and (select coalesce(sum((s.metadata->>'size')::bigint), 0) from storage.objects s where s.bucket_id = 'feed') > 850000000 then return jsonb_build_object('no', 'The photo and video space is full right now. You can still post text.'); end if;
  insert into feed.post (who, kind, body, story, tune, title) values (p.pub, feed_new.kind, b, st, tn, ti) returning * into o;
  for f in select * from jsonb_array_elements(files) loop
    if kind in ('photo', 'face') or i = 1 then ext := 'jpg'; elsif f->>'t' in ('mp4', 'webm') then ext := f->>'t'; else raise exception 'bad value' using errcode = '22023'; end if;
    nm := o.id || '/' || encode(extensions.gen_random_bytes(16), 'hex') || '.' || ext;
    insert into feed.file (path, post, ord, kind, w, h) values (nm, o.id, i, case when kind in ('photo', 'face') then 'photo' when i = 0 then 'video' else 'cover' end, greatest(1, least(4000, (f->>'w')::int)), greatest(1, least(4000, (f->>'h')::int)));
    out := out || to_jsonb(nm); i := i + 1;
  end loop;
  if own then nm := o.id || '/' || encode(extensions.gen_random_bytes(16), 'hex') || '.wav'; insert into feed.file (path, post, ord, kind, w, h) values (nm, o.id, 9, 'sound', 1, 1); out := out || to_jsonb(nm); end if;
  return jsonb_build_object('id', o.id, 'paths', out);
end $$;

create or replace function public.feed_done(k text, id text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p feed.person; s text;
begin
  select * into p from feed.person x where x.pub = feed.pubof(k); if p.pub is null or p.banned then return jsonb_build_object('no', 'This account cannot post.'); end if;
  if exists (select 1 from feed.file f where f.post = feed_done.id and not exists (select 1 from storage.objects s where s.bucket_id = 'feed' and s.name = f.path)) then return jsonb_build_object('no', 'A file did not arrive. Try again.'); end if;
  s := case when p.boss or p.trusted then 'live' else 'wait' end;
  update feed.post o set state = s, okay = p.boss where o.id = feed_done.id and o.who = p.pub and o.state = 'new'; if not found then return jsonb_build_object('no', 'This post was not found.'); end if;
  return jsonb_build_object('state', s);
end $$;

create or replace function feed.show(o feed.post, me text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', o.id, 'seq', o.seq, 'kind', o.kind, 'body', o.body, 'at', coalesce(o.live_at, o.at), 'state', o.state, 'mine', o.who = me, 'by', (select feed.card(p) from feed.person p where p.pub = o.who), 'story', o.story, 'tune', o.tune, 'title', o.title,
    'sound', (select f.path from feed.file f where f.post = o.id and f.kind = 'sound'),
    'files', (select coalesce(jsonb_agg(jsonb_build_object('path', f.path, 'kind', f.kind, 'w', f.w, 'h', f.h) order by f.ord), '[]') from feed.file f where f.post = o.id and f.kind <> 'sound'),
    'react', (select coalesce(jsonb_object_agg(q.kind, q.n), '{}') from (select r.kind, count(*) n from feed.react r where r.post = o.id group by 1) q), 'my', (select r.kind from feed.react r where r.post = o.id and r.who = me),
    'notes', (select count(*) from feed.note n where n.post = o.id and n.state = 'live')) $$;

drop function public.feed_list(text, bigint, text, text, text);
create function public.feed_list(k text default null, before bigint default null, only_kind text default null, by_pub text default null, one text default null, followed boolean default false) returns jsonb language sql stable security definer set search_path = '' as $$
  with me as materialized (select case when k is null then null else feed.pubof(k) end p)
  select coalesce(jsonb_agg(feed.show(o, (select p from me)) order by o.seq desc), '[]') from (
    select o.* from feed.post o where o.state = 'live' and not o.story and o.kind <> 'face' and (before is null or o.seq < before) and (only_kind is null or o.kind = only_kind) and (by_pub is null or o.who = by_pub) and (one is null or o.id = one)
      and (followed is not true or o.who in (select f.whom from feed.follow f where f.who = (select p from me))) order by o.seq desc limit 10) o $$;
create function public.feed_stories(k text) returns jsonb language sql stable security definer set search_path = '' as $$
  with me as materialized (select feed.pubof(k) p)
  select coalesce(jsonb_agg(feed.show(o, me.p) || jsonb_build_object('seen', o.who = me.p or exists (select 1 from feed.seen s where s.post = o.id and s.who = me.p), 'friend', exists (select 1 from feed.follow f where f.who = me.p and f.whom = o.who),
    'views', case when o.who = me.p then (select count(*) from feed.seen s where s.post = o.id) end) order by o.live_at), '[]')
  from me, lateral (select x.* from feed.post x where x.story and x.state = 'live' and x.live_at > now() - interval '24 hours' order by x.live_at desc limit 100) o $$;
create function public.feed_seen(k text, id text) returns void language plpgsql security definer set search_path = '' as $$
declare me text := feed.pubof(k);
begin
  if me is null or not live.allow(31::smallint, 1000) then return; end if;
  insert into feed.seen (post, who) select o.id, me from feed.post o where o.id = feed_seen.id and o.story and o.state = 'live' and o.who <> me on conflict do nothing;
end $$;

create or replace function public.feed_react(k text, id text, kind int) returns boolean language plpgsql security definer set search_path = '' as $$
declare p text := feed.pubof(k);
begin
  if p is null or not exists (select 1 from feed.post o where o.id = feed_react.id and o.state = 'live') then return false; end if;
  if coalesce(kind, 0) = 0 then delete from feed.react r where r.post = feed_react.id and r.who = p; return true; end if;
  if kind not between 1 and 6 then return false; end if;
  if not exists (select 1 from feed.react r where r.post = feed_react.id and r.who = p) and not live.allow(22::smallint, 200) then return false; end if;
  insert into feed.react (post, who, kind) values (feed_react.id, p, feed_react.kind) on conflict (post, who) do update set kind = excluded.kind; return true;
end $$;
create or replace function public.feed_notes(k text, id text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'body', n.body, 'at', n.at, 'mine', k is not null and n.who = feed.pubof(k), 'by', feed.card(p)) order by n.at), '[]')
  from (select n.* from feed.note n join feed.post o on o.id = n.post and o.state = 'live' where n.post = feed_notes.id and n.state = 'live' order by n.at desc limit 100) n join feed.person p on p.pub = n.who $$;
create or replace function public.feed_note(k text, id text, body text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p feed.person; b text := btrim(regexp_replace(coalesce(body, ''), '\s+', ' ', 'g')); r text;
begin
  select * into p from feed.person x where x.pub = feed.pubof(k); if p.pub is null then return jsonb_build_object('no', 'Choose a name first.'); end if;
  if p.banned then return jsonb_build_object('no', 'This account can no longer comment.'); end if;
  if char_length(b) not between 1 and 300 then return jsonb_build_object('no', 'A comment has 1 to 300 letters.'); end if;
  if not p.boss then r := feed.refuse(b); if r is not null then return jsonb_build_object('no', r); end if; end if;
  if not exists (select 1 from feed.post o where o.id = feed_note.id and o.state = 'live') then return jsonb_build_object('no', 'This post is gone.'); end if;
  if exists (select 1 from feed.note n where n.who = p.pub and n.at > now() - interval '5 seconds') or not live.allow(23::smallint, 40) then return jsonb_build_object('no', 'Slow down a little and try again.'); end if;
  insert into feed.note (post, who, body, okay) values (feed_note.id, p.pub, b, p.boss); return jsonb_build_object('ok', true);
end $$;
create or replace function public.feed_drop(k text, what text, id text) returns boolean language plpgsql security definer set search_path = '' as $$
declare p text := feed.pubof(k); b boolean := feed.boss(k);
begin
  if what = 'post' then update feed.post o set state = 'gone' where o.id = feed_drop.id and (o.who = p or b) and o.state <> 'gone';
  else update feed.note n set state = 'gone' where n.id = feed_drop.id and (n.who = p or b) and n.state <> 'gone'; end if; return found;
end $$;
-- a report about a person (name, username or text about them) goes to the team and hides nothing by itself
create or replace function public.feed_report(k text, what text, id text, why int) returns boolean language plpgsql security definer set search_path = '' as $$
declare n int; me text := feed.pubof(k);
begin
  if me is null or coalesce(why between 1 and 6, false) = false or what is null or what not in ('post', 'note', 'person') or not live.allow(24::smallint, 15) then return false; end if;
  if (what = 'post' and not exists (select 1 from feed.post o where o.id = feed_report.id and o.state = 'live')) or (what = 'note' and not exists (select 1 from feed.note o where o.id = feed_report.id and o.state = 'live')) or (what = 'person' and not exists (select 1 from feed.person p where p.pub = feed_report.id and not p.boss and not p.banned)) then return false; end if;
  insert into feed.report (what, id, who, why) values (feed_report.what, feed_report.id, me, feed_report.why) on conflict do nothing; if what = 'person' then return true; end if;
  select count(*) into n from feed.report r where r.id = feed_report.id;
  if n >= 3 or why = 1 then update feed.post o set state = 'held' where o.id = feed_report.id and o.state = 'live' and not o.okay; update feed.note o set state = 'held' where o.id = feed_report.id and o.state = 'live' and not o.okay; end if;
  return true;
end $$;

-- ---------- the team ----------
create or replace function public.feed_claim(k text, code text) returns boolean language plpgsql security definer set search_path = '' as $$
declare me text := feed.pubof(k);
begin
  if me is null or not live.allow(25::smallint, 10) then return false; end if;
  delete from feed.code c where c.hash = sha256(convert_to(coalesce(code, ''), 'UTF8')) and c.ends > now(); if not found then return false; end if;
  insert into feed.person (key, pub, name, face, boss) values (live.keyof(k), me, 'HumindHub', 0, true) on conflict (pub) do update set boss = true, name = 'HumindHub', banned = false; return true;
end $$;
create or replace function public.feed_queue(k text) returns jsonb language sql stable security definer set search_path = '' as $$
  select case when feed.boss(k) then jsonb_build_object(
    'posts', (select coalesce(jsonb_agg(feed.show(o, null) || jsonb_build_object('why', (select coalesce(jsonb_agg(r.why), '[]') from feed.report r where r.id = o.id)) order by o.seq), '[]') from (select o.* from feed.post o where o.state in ('wait', 'held') order by o.story desc, o.seq limit 20) o),
    'notes', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'post', n.post, 'body', n.body, 'by', p.name, 'pub', p.pub, 'why', (select coalesce(jsonb_agg(r.why), '[]') from feed.report r where r.id = n.id)) order by n.at), '[]') from feed.note n join feed.person p on p.pub = n.who where n.state = 'held'),
    'people', (select coalesce(jsonb_agg(feed.card(p) || jsonb_build_object('bio', p.bio, 'why', q.why)), '[]') from (select r.id, jsonb_agg(r.why) why from feed.report r where r.what = 'person' group by 1 limit 20) q join feed.person p on p.pub = q.id)) end $$;
create or replace function public.feed_judge(k text, id text, say text) returns boolean language plpgsql security definer set search_path = '' as $$
declare w text; one boolean := false;
begin
  if not feed.boss(k) or say is null or say not in ('ok', 'no', 'trust', 'ban') then return false; end if;
  select o.who into w from feed.post o where o.id = feed_judge.id; if w is null then select n.who into w from feed.note n where n.id = feed_judge.id; end if;
  if w is null then select p.pub into w from feed.person p where p.pub = feed_judge.id; one := true; end if; if w is null then return false; end if;
  if one then delete from feed.report r where r.id = w; end if;
  if say in ('ok', 'trust') then
    update feed.post o set state = 'live', okay = o.state = 'held' where o.id = feed_judge.id and o.state in ('wait', 'held'); update feed.note n set state = 'live', okay = true where n.id = feed_judge.id and n.state = 'held'; delete from feed.report r where r.id = feed_judge.id;
    if say = 'trust' then update feed.person p set trusted = true where p.pub = w; end if;
  else
    if one then update feed.person p set name = 'Member', bio = '' where p.pub = w and not p.boss; end if;
    update feed.post o set state = 'gone' where o.id = feed_judge.id; update feed.note n set state = 'gone' where n.id = feed_judge.id;
    if say = 'ban' then update feed.person p set banned = true, trusted = false where p.pub = w and not p.boss; if found then update feed.post o set state = 'gone' where o.who = w; update feed.note n set state = 'gone' where n.who = w; end if; end if;
  end if; return true;
end $$;

create or replace function feed.shown(p text) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from feed.file f join feed.post o on o.id = f.post where f.path = p and o.state = 'live' and (not o.story or o.live_at > now() - interval '24 hours')) $$;
update storage.buckets set allowed_mime_types = array['image/jpeg', 'video/mp4', 'video/webm', 'audio/wav'] where id = 'feed';

revoke execute on all functions in schema feed from public, anon, authenticated;
grant execute on function feed.slot(text), feed.shown(text) to anon;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'feed\_%' loop
    execute format('revoke execute on function %s from public, authenticated, anon', f); execute format('grant execute on function %s to %s', f, case when f::text like '%feed_doomed%' or f::text like '%feed_swept%' then 'service_role' else 'anon, service_role' end); end loop; end $$;

select cron.schedule('feed-clean', '23 * * * *', $$
  update feed.post set state = 'gone' where story and state = 'live' and live_at < now() - interval '24 hours';
  delete from feed.miss where at < now() - interval '1 day'; delete from feed.session where used < now() - interval '180 days';
  select net.http_post(url := 'https://zsnltxufxeqgdlpdgrsk.supabase.co/functions/v1/feed-files', body := '{"do":"sweep"}'::jsonb);
  delete from feed.note where state = 'gone' and at < now() - interval '7 days';
  delete from feed.post o where (o.state = 'gone' or (o.state = 'new' and o.at < now() - interval '2 hours')) and not exists (select 1 from feed.file f where f.post = o.id);
  delete from feed.person p where p.name = '' and not exists (select 1 from feed.post o where o.who = p.pub) and not exists (select 1 from feed.note n where n.who = p.pub);
  delete from feed.report where at < now() - interval '90 days' $$);
