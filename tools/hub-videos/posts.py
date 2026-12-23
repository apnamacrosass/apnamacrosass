# 100 posts in mixed order: writes order.json, add.sql (one transaction, with its own checks) and off.sql (hides them all)
import json, random, secrets, sys, pathlib
D = pathlib.Path(__file__).parent; T = json.load(open(D/'topics.json')); by = {t['id']: t for t in T}
SPACE = set('sun mercury venus earth moon mars jupiter saturn uranus neptune solarsystem'.split())
def group(t):
    i = t['id']
    if i in SPACE: return 'space'
    return {'robots': 'robot', 'lesson': 'tech', 'lab': 'energy', 'chain': 'energy', 'models': 'model', 'battle': 'game', 'amb': 'game'}[t['page']]
# the ten newest are the first page of the feed: one of each kind
FIRST = 'smartphone optimus saturn quantum-computer pragyan m-gpu spot ambulance earth laser-cutting'.split()
rest = [t['id'] for t in T if t['id'] not in FIRST]; assert len(FIRST) + len(rest) == 100 == len(set(FIRST + rest))
def bad(a):
    n = 0
    for k in range(1, len(a)):
        g, h = group(by[a[k]]), group(by[a[k-1]])
        n += (g == h) * (1 if g == 'robot' else 6) + (by[a[k]]['pal']['floor'] == by[a[k-1]]['pal']['floor']) * 2 + (by[a[k]]['look'] == by[a[k-1]]['look'])
        if k > 1: n += 8 * (g == h == group(by[a[k-2]]))
    return n
r = random.Random(20261223); r.shuffle(rest); tail = FIRST[::-1]; cur = bad(rest + tail)
for _ in range(60000):
    i, j = r.randrange(90), r.randrange(90); rest[i], rest[j] = rest[j], rest[i]; b = bad(rest + tail)
    if b <= cur: cur = b
    else: rest[i], rest[j] = rest[j], rest[i]
order = rest + tail; print('left over:', cur, '| groups', ' '.join(group(by[i])[0] for i in order[::-1]))
ids = {}
f = D/'order.json'
if f.exists(): ids = {o['name']: o['id'] for o in json.load(open(f))}      # the same post keeps its id when this runs again
rows = [{'name': n, 'id': ids.get(n) or secrets.token_hex(6), 'body': by[n]['post']} for n in order]; json.dump(rows, open(f, 'w'), indent=1, ensure_ascii=False)
q = lambda s: "'" + s.replace("'", "''") + "'"
sql = """do $$
declare boss text; n int; r record;
begin
  select pub into strict boss from feed.person where boss_ and name = 'HumindHub';
  if exists (select 1 from feed.file where path like 'hub/%') then raise exception 'already posted'; end if;
  create temp table h100 (n int primary key, id text, name text, body text) on commit drop;
  insert into h100 values
""".replace('boss_', 'person.boss') + ',\n'.join(f"  ({k+1},{q(o['id'])},{q(o['name'])},{q(o['body'])})" for k, o in enumerate(rows)) + """;
  for r in select name, feed.refuse(body) no from h100 where feed.refuse(body) is not null or length(body) > 1000 or name !~ '^[a-z0-9-]+$' loop raise exception '% %', r.name, r.no; end loop;
  insert into feed.post (id, who, kind, body, state, okay, live_at) select id, boss, 'video', body, 'live', true, now() from h100 order by h100.n;
  insert into feed.file (path, post, ord, kind, w, h) select 'hub/' || name || '.mp4', id, 0, 'video', 720, 1280 from h100 union all select 'hub/' || name || '.jpg', id, 1, 'cover', 540, 960 from h100;
  select count(*) into n from feed.post o join feed.file f on f.post = o.id where o.state = 'live' and o.who = boss and f.path like 'hub/%.mp4'; if n <> 100 then raise exception 'only %', n; end if;
end $$;
"""
(D/'add.sql').write_text(sql)
(D/'off.sql').write_text("update feed.post o set state = 'gone' where state = 'live' and exists (select 1 from feed.file f where f.post = o.id and f.path like 'hub/%');\n")
print(len(sql), 'bytes of SQL')
