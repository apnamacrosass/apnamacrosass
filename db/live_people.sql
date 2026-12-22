-- World Explorer: who is on the map now. Nothing here is reachable except through the functions at the end.
create schema if not exists live;
revoke all on schema live from public, anon, authenticated;

create unlogged table live.player (
  key bytea primary key, pub text not null unique, name int not null, avatar smallint not null, mode smallint not null, going boolean not null,
  found bigint, lat float8 not null, lng float8 not null, head real not null, seen timestamptz not null default now(), sent timestamptz not null default '-infinity');
create index on live.player (lat, lng);
create index on live.player (seen);
create unlogged table live.signal (id bigint generated always as identity primary key, src text not null, dst text not null, kind smallint not null, at timestamptz not null default now());
create index on live.signal (dst);
create index on live.signal (src, at);
create table live.block (a text not null, b text not null, at timestamptz not null default now(), primary key (a, b));
create index on live.block (b);
create table live.report (a text not null, b text not null, reason smallint not null, name int, at timestamptz not null default now(), primary key (a, b));
create unlogged table live.entry (id bigint generated always as identity primary key, who bytea not null, what smallint not null, at timestamptz not null default now());
create index on live.entry (who, what, at);
create table live.salt (one boolean primary key default true check (one), v bytea not null default sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')));
insert into live.salt default values;
-- a friend's private live position: only encrypted text, the server never has the key
create unlogged table live.share (id text primary key, body text, at timestamptz not null default now(), ends timestamptz not null default now() + interval '1 hour');
create index on live.share (ends);
alter table live.player enable row level security; alter table live.signal enable row level security; alter table live.block enable row level security;
alter table live.report enable row level security; alter table live.entry enable row level security; alter table live.salt enable row level security; alter table live.share enable row level security;

create function live.keyof(k text) returns bytea language plpgsql immutable set search_path = '' as $$
begin if k is null or k !~ '^[0-9a-f]{32}$' then raise exception 'bad key' using errcode = '22023'; end if; return sha256(convert_to('key' || k, 'UTF8')); end $$;
create function live.pubof(k text) returns text language sql immutable set search_path = '' as $$ select substr(encode(sha256(convert_to('pub' || k, 'UTF8')), 'hex'), 1, 24) $$;

-- how many times one network may do a thing in an hour (the address is kept only as a salted hash, for one hour)
create function live.allow(w smallint, most int) returns boolean language plpgsql set search_path = '' as $$
declare h json := nullif(current_setting('request.headers', true), '')::json; ip text; x bytea;
begin
  ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'none');
  select sha256(s.v || convert_to(ip, 'UTF8')) into x from live.salt s;
  if (select count(*) from live.entry e where e.who = x and e.what = w and e.at > now() - interval '1 hour') >= most then return false; end if;
  insert into live.entry (who, what) values (x, w); return true;
end $$;

create function public.live_ping(k text, la float8, ln float8, hd real, md int, mv boolean, nm int, av int, fd bigint default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me bytea := live.keyof(k); p text := live.pubof(k); was timestamptz; near jsonb; msgs jsonb; dx float8;
begin
  if la is null or ln is null or not (la between -85 and 85 and ln between -180 and 180) or coalesce(hd between -720 and 720, false) = false or coalesce(md between 0 and 2, false) = false
    or coalesce(nm between 0 and 99999, false) = false or coalesce(av between 0 and 31, false) = false or mv is null then raise exception 'bad value' using errcode = '22023'; end if;
  select seen into was from live.player where key = me;
  if was > now() - interval '1 second' then return jsonb_build_object('wait', true); end if;
  if was is null and not live.allow(1::smallint, 120) then return jsonb_build_object('full', true); end if;
  insert into live.player as t (key, pub, name, avatar, mode, going, found, lat, lng, head) values (me, p, nm, av, md, mv, fd, la, ln, hd)
    on conflict (key) do update set name = excluded.name, avatar = excluded.avatar, mode = excluded.mode, going = excluded.going, found = excluded.found, lat = excluded.lat, lng = excluded.lng, head = excluded.head, seen = now();
  dx := greatest(cos(radians(la)), 0.05);
  select coalesce(jsonb_agg(jsonb_build_object('id', q.pub, 'n', q.name, 'a', q.avatar, 'm', q.mode, 'g', q.going, 'f', q.found, 'y', round(q.lat::numeric, 6), 'x', round(q.lng::numeric, 6), 'h', round(q.head))), '[]') into near from (
    select o.* from live.player o where o.key <> me and o.seen > now() - interval '20 seconds' and o.lat between la - 0.05 and la + 0.05 and o.lng between ln - 0.05 / dx and ln + 0.05 / dx
      and not exists (select 1 from live.block b where (b.a = p and b.b = o.pub) or (b.a = o.pub and b.b = p))
    order by (o.lat - la) ^ 2 + ((o.lng - ln) * dx) ^ 2 limit 40) q;
  with d as (delete from live.signal s where s.dst = p returning s.*)
    select coalesce(jsonb_agg(jsonb_build_object('id', o.pub, 'k', d.kind, 'n', o.name, 'a', o.avatar, 'm', o.mode, 'y', o.lat, 'x', o.lng) order by d.id), '[]') into msgs
    from d join live.player o on o.pub = d.src where d.at > now() - interval '40 seconds' and not exists (select 1 from live.block b where (b.a = p and b.b = d.src) or (b.a = d.src and b.b = p));
  return jsonb_build_object('me', p, 'near', near, 'msgs', msgs);
end $$;

create function public.live_leave(k text) returns void language sql security definer set search_path = '' as $$ delete from live.player where key = live.keyof(k) $$;

create function public.live_say(k text, who text, kind int) returns boolean language plpgsql security definer set search_path = '' as $$
declare me bytea := live.keyof(k); p text := live.pubof(k);
begin
  if coalesce(kind between 1 and 8, false) = false or who is null or who = p then return false; end if;
  update live.player set sent = now() where key = me and sent < now() - interval '1.5 seconds' and seen > now() - interval '30 seconds'; if not found then return false; end if;
  if not exists (select 1 from live.player where pub = who and seen > now() - interval '30 seconds') or exists (select 1 from live.block b where (b.a = p and b.b = who) or (b.a = who and b.b = p))
    or (select count(*) from live.signal where dst = who) >= 20 or (select count(*) from live.signal where dst = who and src = p) >= 3 then return false; end if;
  insert into live.signal (src, dst, kind) values (p, who, kind); return true;
end $$;

create function public.live_block(k text, who text, why int default 0) returns boolean language plpgsql security definer set search_path = '' as $$
declare me bytea := live.keyof(k); p text := live.pubof(k); n int;
begin
  if who is null or who !~ '^[0-9a-f]{24}$' or who = p or coalesce(why between 0 and 4, false) = false then return false; end if;
  if not exists (select 1 from live.player where key = me) or not live.allow(2::smallint, 60) then return false; end if;
  insert into live.block (a, b) values (p, who) on conflict do nothing;
  if why > 0 then select name into n from live.player where pub = who; insert into live.report (a, b, reason, name) values (p, who, why, n) on conflict do nothing; end if; return true;
end $$;
create function public.live_unblock(k text) returns void language sql security definer set search_path = '' as $$ delete from live.block where live.keyof(k) is not null and a = live.pubof(k) $$;

-- where on Earth people are now, in squares of about 25 km
create function public.live_world() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('n', q.n, 'y', q.y, 'x', q.x)), '[]') from (
    select count(*) n, round(avg(lat)::numeric, 2) y, round(avg(lng)::numeric, 2) x from live.player where seen > now() - interval '45 seconds' group by floor(lat * 4), floor(lng * 4) order by 1 desc limit 60) q $$;

create function public.live_share_new(w text) returns text language plpgsql security definer set search_path = '' as $$
declare r text := encode(live.keyof(w), 'hex');
begin if not live.allow(3::smallint, 20) or (select count(*) from live.share) > 5000 then return null; end if; insert into live.share (id) values (r); return r; end $$;
create function public.live_share_put(w text, body text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if live_share_put.body is null or length(live_share_put.body) > 400 or live_share_put.body !~ '^[A-Za-z0-9_-]+$' then return false; end if;
  update live.share s set body = live_share_put.body, at = now() where s.id = encode(live.keyof(w), 'hex') and s.ends > now(); return found;
end $$;
create function public.live_share_get(r text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('b', s.body, 'ago', extract(epoch from now() - s.at)::int, 'left', extract(epoch from s.ends - now())::int) from live.share s where s.id = r and s.ends > now() $$;
create function public.live_share_end(w text) returns void language sql security definer set search_path = '' as $$ delete from live.share where id = encode(live.keyof(w), 'hex') $$;

revoke execute on all functions in schema live from public, anon, authenticated;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'live\_%' loop
    execute format('revoke execute on function %s from public, authenticated', f); execute format('grant execute on function %s to anon', f); end loop; end $$;

-- the cleaner: positions go after a minute, everything else soon after it stops being useful
create extension if not exists pg_cron;
select cron.schedule('live-clean', '* * * * *', $$
  delete from live.player where seen < now() - interval '1 minute'; delete from live.signal where at < now() - interval '1 minute';
  delete from live.entry where at < now() - interval '1 hour'; delete from live.share where ends < now();
  delete from live.block where at < now() - interval '90 days'; delete from live.report where at < now() - interval '90 days' $$);
select cron.schedule('live-log', '17 3 * * *', $$ delete from cron.job_run_details where end_time < now() - interval '2 days' $$);
