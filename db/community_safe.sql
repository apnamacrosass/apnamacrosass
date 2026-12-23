-- Photos, videos and own songs of new posts are locked in the browser before they are sent (js/feed-safe.js). Run after db/community_open.sql.
-- The key belongs to the post and is given to everyone who may see the post. It keeps download tools out; it is not a secret.
alter table feed.post add column seal text check (seal ~ '^[0-9a-f]{32}$');
-- sealed = true: posts from a page without the lock are refused. Switch it on when the new page has been live for some time.
alter table feed.setting add column sealed boolean not null default false;
update storage.buckets set allowed_mime_types = array['image/jpeg', 'video/mp4', 'video/webm', 'audio/wav', 'application/octet-stream'] where id = 'feed';

-- extra as before, and {"seal": true}: the answer then holds the key, and the files get a name that says nothing about what is inside
create or replace function public.feed_new(k text, body text, kind text, files jsonb default '[]', extra jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare p feed.person; b text := btrim(coalesce(body, '')); o feed.post; f jsonb; i int := 0; ext text; r text; out jsonb := '[]'; nm text; n int; own boolean := coalesce(extra->>'sound', '') = 'true'; st boolean := coalesce(extra->>'story', '') = 'true'; sl boolean := coalesce(extra->>'seal', '') = 'true' and kind <> 'face'; tn text := extra->>'tune'; ti text := btrim(regexp_replace(coalesce(extra->>'title', ''), '\s+', ' ', 'g'));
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
  if (n > 0 or own) and kind <> 'face' and not sl and (select t.sealed from feed.setting t) then return jsonb_build_object('no', 'This page is older than the website. Reload it, then post again.'); end if;
  if not live.allow(21::smallint, 20) then return jsonb_build_object('no', 'Too many posts from your network. Try again in an hour.'); end if;
  if (n > 0 or own) and (select coalesce(sum((s.metadata->>'size')::bigint), 0) from storage.objects s where s.bucket_id = 'feed') > 850000000 then return jsonb_build_object('no', 'The photo and video space is full right now. You can still post text.'); end if;
  insert into feed.post (who, kind, body, story, tune, title, seal) values (p.pub, feed_new.kind, b, st, tn, ti, case when sl and (n > 0 or own) then encode(extensions.gen_random_bytes(16), 'hex') end) returning * into o;
  for f in select * from jsonb_array_elements(files) loop
    if kind in ('photo', 'face') or i = 1 then ext := 'jpg'; elsif f->>'t' in ('mp4', 'webm') then ext := f->>'t'; else raise exception 'bad value' using errcode = '22023'; end if;
    nm := o.id || '/' || encode(extensions.gen_random_bytes(16), 'hex') || '.' || case when o.seal is null then ext else 'bin' end;
    insert into feed.file (path, post, ord, kind, w, h) values (nm, o.id, i, case when kind in ('photo', 'face') then 'photo' when i = 0 then 'video' else 'cover' end, greatest(1, least(4000, (f->>'w')::int)), greatest(1, least(4000, (f->>'h')::int)));
    out := out || to_jsonb(nm); i := i + 1;
  end loop;
  if own then nm := o.id || '/' || encode(extensions.gen_random_bytes(16), 'hex') || case when o.seal is null then '.wav' else '.bin' end; insert into feed.file (path, post, ord, kind, w, h) values (nm, o.id, 9, 'sound', 1, 1); out := out || to_jsonb(nm); end if;
  return jsonb_build_object('id', o.id, 'paths', out, 'seal', o.seal);
end $$;

create or replace function feed.show(o feed.post, me text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', o.id, 'seq', o.seq, 'kind', o.kind, 'body', o.body, 'at', coalesce(o.live_at, o.at), 'state', o.state, 'mine', o.who = me, 'by', (select feed.card(p) from feed.person p where p.pub = o.who), 'story', o.story, 'tune', o.tune, 'title', o.title, 'seal', o.seal,
    'sound', (select f.path from feed.file f where f.post = o.id and f.kind = 'sound'),
    'files', (select coalesce(jsonb_agg(jsonb_build_object('path', f.path, 'kind', f.kind, 'w', f.w, 'h', f.h) order by f.ord), '[]') from feed.file f where f.post = o.id and f.kind <> 'sound'),
    'react', (select coalesce(jsonb_object_agg(q.kind, q.n), '{}') from (select r.kind, count(*) n from feed.react r where r.post = o.id group by 1) q), 'my', (select r.kind from feed.react r where r.post = o.id and r.who = me),
    'notes', (select count(*) from feed.note n where n.post = o.id and n.state = 'live')) $$;
