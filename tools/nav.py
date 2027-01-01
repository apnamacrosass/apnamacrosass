#!/usr/bin/env python3
"""One list of menus for the whole site. Rewrites the top menu and footer of every page, and the
sidebar and hub tiles of the home page. Edit GROUPS, then run:
    python3 tools/nav.py && python3 tools/security.py
Links to pages that do not exist are left out. Safe to run many times.
"""
import hashlib, html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
IG = 'https://www.instagram.com/apnamacrosass/'
LI = 'https://www.linkedin.com/in/shankar-kumar-a927b3409/'
SITE = json.loads((ROOT / 'tools/site.json').read_text(encoding='utf-8'))
PICTURES = json.loads((ROOT / 'tools/pictures.json').read_text(encoding='utf-8'))
NOTICE = f'© {SITE["year"]} {SITE["owner"]}. All Rights Reserved.'  # the name is in tools/site.json and nowhere else
RIGHTS = f'{NOTICE} <a href="policy.html#copyright">Photos, videos, music and maps by other people belong to them.</a>'

# Skills with finished lessons, counted from the lesson files (tools/skills_index.mjs), so that no menu promises more than there is
INDEX = ROOT / 'data/skills/index.json'
READY = [x for x in json.loads(INDEX.read_text(encoding='utf-8'))['skills'] if x.get('lessons')] if INDEX.exists() else []
SKILLS = f'Work skills: {len(READY)} with 10 lessons each'

# id, icon, name, colour, main page, one line, [(column, [(name, link)])]
GROUPS = [
    ('learn', '📚', 'Learn', '#22d3ee', 'learn.html', 'Subjects, quizzes and explainers from beginner to advanced.', [
        ('Study', [('Learning center: 12 subjects', 'learn.html'), ('Daily challenge', 'learn.html#daily'), ('Daily quiz', 'index.html#quiz'), ('Universities and research', 'index.html#orgs'), ('Glossary', 'index.html#glossary')]),
        ('Languages', [('English: 100 videos in Hinglish', 'english.html'), ('Japanese: 100 videos in English', 'japanese.html')]),
        ('Work skills', [(SKILLS, 'skills.html'), ('Cybersecurity course', 'cybersecurity.html')]),
        ('Videos', [('▶ 6,454 videos in 150 topics', 'videos/'), ('Video categories', 'videos/categories/'), ('Search all videos', 'videos/browse/'), ('My video playlists', 'videos/playlists/'), ('Real engineering videos: factories and labs', 'engineering-videos.html')]),
        ('Safety', [('🆘 In danger: what to do first', 'safety.html'), ('Women\'s safety and rights', 'safety.html#women'), ('Self-defence: 13 lessons', 'safety.html#learn'), ('🥋 12 martial arts', 'safety.html#arts'), ('Emergency numbers', 'safety.html#help')]),
        ('Explainers', [('Chips', 'index.html#chips'), ('CPU', 'index.html#cpu'), ('Operating systems', 'index.html#os'), ('Internet', 'index.html#internet'), ('Encryption', 'index.html#security'), ('GPS', 'index.html#gps'), ('Cutting metal', 'index.html#cutting'), ('Semiconductor engineering: real projects', 'semiconductors.html')])]),
    ('market', '📈', 'Markets', '#2dd4bf', 'live.html', 'Every second: what falls, what rises and what could fall next.', [
        ('Live', [('🔴 Live market: every second', 'live.html'), ('Shares of India, USA and the world', 'live.html#shares'), ('Which exchange is open now', 'live.html#open'), ('Price alarm', 'live.html#alarm'), ('60-second game: up or down?', 'live.html#guess')]),
        ('Learn', [('Market lab: 240 shares on the chart', 'market.html'), ('26 strategies tested', 'market.html#strategies'), ('Practice without money', 'market.html#practice'), ('How many shares can I buy?', 'market.html#risk')])]),
    ('robotics', '🤖', 'Robotics', '#fb923c', 'robots.html', 'See 50 robots from the inside, take the course and design your own.', [
        ('Robotics', [('Robotics lab: 50 robots', 'robots.html'), ('Robotics course', 'robots.html#course'), ('Robot design studio', 'robots.html#design'), ('How people learn robotics', 'robots.html#start'), ('Humanoid robotics: real robots', 'humanoids.html')]),
        ('Electronics', [('Boards in 3D: explore, build, wire', 'boards.html'), ('20 ESP32 projects', 'esp32.html'), ('Circuit simulator with Arduino code', 'circuit.html')]),
        ('Machines', [('Truck suspension in 3D', 'suspension.html')]),
        ('Make', [('Design and innovation studio', 'create.html'), ('My projects', 'create.html#projects'), ('1000 3D models', 'models.html')])]),
    ('gpu', '🧠', 'GPU and AI', '#38bdf8', 'index.html#gpus', 'Choose a GPU, build a server and see how AI runs.', [
        ('GPU cloud', [('Choose a GPU', 'index.html#gpus'), ('GPU and CPU cloud', 'index.html#cloud'), ('Buy tokens', 'index.html#wallet')]),
        ('AI', [('AI and LLMs', 'index.html#ai'), ('Quantum computers', 'index.html#quantum'), ('Assistant', 'index.html#assistant'), ('Offline assistant: ask anything', 'assistant.html')]),
        ('3D data center', [('3D lab', 'index.html#lab'), ('Design lab', 'index.html#designlab'), ('Build a server', 'index.html#assembly'), ('Power and network', 'index.html#connections'), ('Cooling', 'index.html#cooling'), ('Simulation', 'index.html#simulation'), ('Renewables', 'index.html#renewables')])]),
    ('space', '🌍', 'Space and Earth', '#a78bfa', 'space.html', 'Fly to every planet and explore the real streets of any city.', [
        ('Space', [('Planet explorer', 'space.html'), ('Every country on Earth', 'space.html#earth'), ('Space physics', 'space.html#physics'), ('Sun to computers in 3D', 'index.html#home3d')]),
        ('Real world', [('World Explorer: any city', 'drive.html'), ('Drive and Listen: 3D drives and radio', 'listen.html')])]),
    ('games', '🎮', 'Games', '#fb7185', 'battle.html', 'Full 3D games: a battle royale in India and an ambulance in city traffic.', [
        ('Games', [('🎯 Battle royale: Last Zone India', 'battle.html'), ('🚑 Ambulance Run: 20 cities', 'ambulance.html')])]),
    ('tools', '🛠️', 'Tools', '#f472b6', 'tools.html', 'Office files, code, video and design tools, free in the browser.', [
        ('My life', [('Today: my day at a glance', 'life.html'), ('Timetable maker', 'planner.html'), ('Budget and salary planner', 'budget.html'), ('Sleep and calm', 'wellness.html'), ('Hygiene, skin and hair', 'grooming.html'), ('Wardrobe and style', 'wardrobe.html'), ('Food, nutrition and prices', 'nutrition.html')]),
        ('Office', [('Sheets: Excel files', 'sheets.html'), ('Docs: Word files', 'docs.html'), ('Mail: send with Outlook', 'mail.html'), ('Calendar and tasks', 'mail.html#calendar'), ('1,038 work templates', 'templates.html'), ('My drive', 'files.html'), ('Typewriter journal', 'journal.html')]),
        ('Developer', [('Code playground', 'code.html'), ('Developer tools', 'code.html#dev'), ('Live tech news', 'tools.html#news')]),
        ('Shopping', [('🛒 Find a product in any country', 'shop.html'), ('Compare prices', 'shop.html#compare'), ('Grocery list', 'shop.html#list'), ('My price list', 'shop.html#prices')]),
        ('Media and money', [('Video editor', 'tools.html#video'), ('Design canvas', 'tools.html#canvas'), ('SIP calculator', 'tools.html#sip')])]),
    ('jobs', '💼', 'Jobs', '#39e58c', 'jobs.html', 'Career pages of more than 600 companies, with search.', [
        ('Jobs', [('Job portal: 600+ companies', 'jobs.html'), ('Jobs abroad: skills and demand to 2040', 'abroad.html')])]),
    ('earn', '💰', 'Earn', '#facc15', 'earn.html', '50 kinds of part-time work with colleges, schools, companies and cafes.', [
        ('Earn', [('50 kinds of part-time work', 'earn.html#work'), ('Hourly pay and work log', 'earn.html#hours'), ('Student earning offers', 'earn.html#offers')])]),
    ('community', '👥', 'Community', '#f87171', 'feed.html', 'HumindHub: free account, photos, videos, stories and songs.', [
        ('Together', [('📸 HumindHub: photos, stories, songs', 'feed.html'), ('Ideas and problem board', 'community.html'), ('Feedback and support', 'feedback.html'), ('Contact', 'index.html#contact')]),
        ('Contact', [('HumindHub: humindhub@gmail.com', 'mailto:humindhub@gmail.com'), ('Website: apnamacrosass@gmail.com', 'mailto:apnamacrosass@gmail.com'), ('@apnamacrosass on Instagram', IG), ('LinkedIn', LI)]),
        ('ApNamaCroSasS', [('⬇ Install the free app', 'install.html'), ('About', 'about.html'), ('Why use this website', 'index.html#why'), ('Explore everything', 'explore.html'), ('Privacy and terms', 'policy.html')])]),
]


APPS = [('android', '🤖 Android'), ('mac', '🖥 Mac'), ('iphone', '🍎 iPhone'), ('windows', '💻 Windows')]


def exists(href):
    if href.startswith(('https:', 'mailto:')):
        return True
    page, _, frag = href.partition('#')
    f = ROOT / page
    return f.exists() and (not frag or page in ('tools.html',) or f'id="{frag}"' in f.read_text(encoding='utf-8'))


def groups():
    for gid, ico, name, col, main, line, cols in GROUPS:
        cols = [(h, [(n, u) for n, u in ls if exists(u)]) for h, ls in cols]
        cols = [(h, ls) for h, ls in cols if ls]
        if cols:
            yield gid, ico, name, col, main if exists(main) else cols[0][1][0][1], line, cols


SOCIAL = (f'<span class="socpair"><a class="pig" href="{IG}" target="_blank" rel="noopener" aria-label="ApNamaCroSasS on Instagram, @apnamacrosass"></a>'
          f'<a class="pli" href="{LI}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">in</a></span>')


# The voice of the page (js/hear.js): the same speaker button in the header of every page
HEAR = ('<button type="button" class="hearbtn" aria-pressed="false" aria-label="Listen to this page" title="Listen to this page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path class="w" d="M16.5 9a4.5 4.5 0 0 1 0 6"/><path class="w" d="M19 6.5a8 8 0 0 1 0 11"/></svg><b>Listen</b></button>')


def hear(s):
    s = re.sub(r'\s*<button type="button" class="hearbtn".*?</button>', '', s, flags=re.S)
    s = re.sub(r'(<header(?: class="ptop")?>.*?<a class="(?:brand|logo)".*?</a>)', lambda m: m[1] + '\n    ' + HEAR, s, count=1, flags=re.S)
    # Right after the theme and without "defer": the browser has read it before it draws the button, so an early press is never lost
    s = re.sub(r'\n?<script src="js/hear\.js[^>]*></script>', '', s)
    s = re.sub(r'(<script src="js/theme\.js[^>]*></script>)', lambda m: f'{m[1]}\n<script src="js/hear.js?v={VERSION}"></script>', s, count=1)
    return s


def topics(page):
    """The topic menu of a long page as js/views.js shows it at first, so that the page does not jump when the script runs."""
    m = re.search(r'<nav id="vnav"([^>]*)>.*?</nav>', page, re.S)
    if not m:
        return page
    get = lambda tag, name: html.unescape((re.search(rf'\s{name}="([^"]*)"', tag) or [None, ''])[1])
    parts = [(get(t, 'data-view'), get(t, 'data-t'), get(t, 'id'), ' data-home' in t) for t in re.findall(r'<\w+\s[^>]*data-view="[^>]*>', page)]
    last = [x for x in get(m[0], 'data-last').split('|') if x]
    kinds = [k for k in dict.fromkeys(p[0] for p in parts) if k not in last] + last
    parts.sort(key=lambda p: kinds.index(p[0]))
    home = next((p for p in parts if p[3]), parts[0])
    kinds = list(dict.fromkeys(p[0] for p in parts))
    link = lambda to, name, on: f'<a href="#{to}"{" aria-current=" + chr(34) + "true" + chr(34) if on else ""}>{html.escape(name, quote=False)}</a>'
    row = lambda cls, label, links: f'<div class="{cls}" role="group" aria-label="{label}">{"".join(links)}</div>'
    same = [p for p in parts if p[0] == home[0]]
    rows = row('vcats', 'Categories', [link(next(p for p in parts if p[0] == k)[2], k, k == home[0]) for k in kinds]) if len(kinds) > 1 else ''
    rows += row('vtops', 'Topics', [link(p[2], p[1], p is home) for p in same]) if len(same) > 1 else ''
    return page[:m.start()] + f'<nav id="vnav"{m[1]}>{rows}</nav>' + page[m.end():]


def picture(key, sizes):
    """One of our own pictures in every size we have (tools/pictures.py). The browser takes the smallest that looks sharp."""
    p = PICTURES[key]
    w, h = p['size']
    several = ', '.join(f'assets/home/{key}-{n}.avif {n}w' for n in p['widths'])
    return (f'<picture><source type="image/avif" srcset="{several}" sizes="{sizes}"><img src="assets/home/{key}.webp" alt="{html.escape(p["alt"])}" '
            f'width="{w}" height="{h}" loading="lazy" decoding="async"></picture>')


def topnav(page):
    cur = lambda u: ' aria-current="page"' if u == page else ''
    out = [f'<nav id="pnav" aria-label="Main"><a href="index.html"{cur("index.html")}>Home</a>']
    for gid, ico, name, col, main, line, cols in groups():
        links = [u for _, ls in cols for _, u in ls]
        on = ' on' if page in links and page == main.split('#')[0] or (page in links and gid in ('community', 'robotics')) else ''
        body = ''.join(f'<div class="mg"><p class="mhd">{h}</p>' + ''.join(f'<a href="{u}"{cur(u)}>{n}</a>' for n, u in ls) + '</div>' for h, ls in cols)
        out.append(f'<details class="more{on}" name="pnav" style="--gc:{col}"><summary>{name}</summary><div class="morelist"><a class="mmain" href="{main}"><b>{ico} {name}</b><span>{line}</span></a><div class="mcols">{body}</div></div></details>')
    return ''.join(out) + '</nav>'


def footer():
    t = lambda gid: next(g for g in groups() if g[0] == gid)
    col = lambda title, links: f'<nav aria-label="{title}"><b>{title}</b>' + ''.join(f'<a href="{u}">{n}</a>' for n, u in links) + '</nav>'
    main = [(g[2], g[4]) for g in groups()]
    labs = [x for gid in ('robotics', 'space') for _, ls in ((c for c in t(gid)[6]) if any(g[0] == gid for g in groups()) else []) for x in ls][:10] if any(g[0] == 'space' for g in groups()) else [x for _, ls in t('robotics')[6] for x in ls]
    return ('<footer class="pfoot"><div class="wrap fcols">\n  <div><b class="fbrand">ApNamaCroSasS</b><p>Learn science, understand technology, build real projects and work on real problems with people around the world.</p>'
            f'<p class="fsoc"><a href="{IG}" target="_blank" rel="noopener">Instagram @apnamacrosass</a><a href="{LI}" target="_blank" rel="noopener noreferrer">LinkedIn</a><a href="mailto:humindhub@gmail.com">HumindHub community: humindhub@gmail.com</a></p></div>\n  '
            + col('Main areas', main) + '\n  ' + col('Labs and games', labs) +
            '\n  <div><b>Contact</b><a href="mailto:apnamacrosass@gmail.com">apnamacrosass@gmail.com</a><a href="install.html#android">⬇ App for Android</a><a href="install.html#mac">⬇ App for Mac</a><a href="install.html">⬇ App for iPhone and Windows</a><a href="feedback.html">Feedback and support</a><a href="https://apnamacrosass.github.io/apnamacrosass/">🌐 Live site: apnamacrosass.github.io/apnamacrosass</a><a href="policy.html">Privacy policy and terms</a></div>'
            f'\n  <p class="fcopy">{RIGHTS}</p>\n</div></footer>')


def sidebar():
    loc = lambda u: u.replace('index.html#', '#')
    extra = {'learn': [('Compare processes', '#compare'), ('Process picker', '#picker'), ('All explainers', '#top')],
             'gpu': [('Video tour', '#video'), ('How it is built', '#build'), ('Data center parts', '#datacenter'), ('Library', '#library')],
             'community': [('Purpose form', '#purpose')]}
    out = ['<a class="sidetop" href="#home">🏠 Home</a>']
    for gid, ico, name, col, main, line, cols in groups():
        ls = [x for _, l in cols for x in l if x[1] not in ('index.html#why', 'explore.html')] + extra.get(gid, [])
        out.append(f'<details class="sided" name="side" style="--gc:{col}"><summary>{ico} {name}</summary><ul>' + ''.join(f'<li><a href="{loc(u)}">{n}</a></li>' for n, u in ls) + '</ul></details>')
    out.append('<ul class="sideend"><li><a href="#why">Why use this website</a></li><li><a href="explore.html">Explore everything</a></li></ul>')
    out.append('<div class="getapp"><b>⬇ Get the free app</b><p>' + ''.join(f'<a href="install.html#{i}">{n}</a>' for i, n in APPS) + '</p></div>')
    return '\n    '.join(out)


WIDE = '(max-width: 760px) 100vw, (max-width: 1240px) 40vw, 360px'  # tiles that count double, see .hub-learn in css/lab.css
# The row "New labs" on the home page, newest first: picture (tools/pictures), page, name, line. A lab appears as soon as its page and its picture exist.
LABS = [('lab-live', 'live.html', 'Live market', 'What falls and what rises, every second'),
        ('lab-abroad', 'abroad.html', 'Jobs abroad', 'The skills each country needs, 2027 to 2040'),
        ('lab-skills', 'skills.html', 'Work skills', f'{len(READY)} skills with 10 lessons each, from zero'),
        ('lab-english', 'english.html', '100 English videos', 'A teacher explains in Hindi, you listen and repeat'),
        ('lab-japanese', 'japanese.html', '100 Japanese videos', 'In simple English, from the first letter'),
        ('lab-circuit', 'circuit.html', 'Circuit simulator', 'Join parts, write the code, switch it on'),
        ('lab-boards', 'boards.html', 'Electronics lab', '8 boards in 3D to explore, build and wire'),
        ('lab-esp32', 'esp32.html', 'ESP32 projects', '20 projects that run on the screen'),
        ('lab-market', 'market.html', 'Market lab', '26 strategies tested on real prices'),
        ('lab-suspension', 'suspension.html', 'Truck suspension', 'Take it apart, cut it open, drive it'),
        ('lab-security', 'cybersecurity.html', 'Cyber security', 'See an attack, then stop it'),
        ('lab-journal', 'journal.html', 'Typewriter journal', 'A private diary with a lock'),
        ('lab-life', 'life.html', 'Life planner', 'Your day, money, sleep and goals in one clock')]


def labs():
    out = ''.join(f'<li><a href="{page}">{picture(key, "(max-width: 944px) 236px, (max-width: 1360px) 25vw, 340px").replace(PICTURES[key]["alt"], "")}<b>{name}</b><span>{line}</span></a></li>'
                  for key, page, name, line in LABS if key in PICTURES and (ROOT / page).exists())
    arrow = lambda d: f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{d}"/></svg>'
    return (f'   <div class="hubsec" id="labs"><div class="labhead"><h2>New labs</h2><p class="labgo"><button type="button" aria-label="Show the labs before">{arrow("M15 5l-7 7 7 7")}</button>'
            f'<button type="button" aria-label="Show more labs">{arrow("M9 5l7 7-7 7")}</button></p></div><ul class="labrail">{out}</ul></div>')


# The life system: name in its own bar, colour, name and line on the overview
LIFE = [('life.html', 'Today', '', '', ''),
        ('planner.html', 'Timetable', 'k-work', 'Timetable', 'A day, a week and a month made from your own times.'),
        ('budget.html', 'Money', 'k-food', 'Money and budget', 'Income, costs and savings in your own currency.'),
        ('nutrition.html', 'Food', 'k-move', 'Food and nutrition', 'What food contains, what it costs, and good combinations.'),
        ('wellness.html', 'Sleep and mind', 'k-sleep', 'Sleep and mind', 'Sleep, breathing, breaks and a quiet look at your mood.'),
        ('grooming.html', 'Hygiene', 'k-care', 'Hygiene and grooming', 'Teeth, skin, hair and beard, step by step.'),
        ('wardrobe.html', 'Clothes', 'k-people', 'Clothes and wardrobe', 'What to wear for this weather and this occasion.')]


def life(page):
    """The bar on top of every page of the life system, and the list of its parts on the overview. Only pages that exist."""
    here = [x for x in LIFE if (ROOT / x[0]).exists()]
    bar = ''.join(f'<a href="{u}"{" aria-current=page" if u == page else ""} data-t>{n}</a>' for u, n, *_ in here)
    return bar, ''.join(f'<a class="{k}" href="{u}"><b data-t>{n}</b><span data-t>{line}</span></a>' for u, _, k, n, line in here if k)


def playlists():
    """Learn page: every list of lessons that plays one after the other, languages first, then the skills for work."""
    rows = [('english.html', 'English in Hindi and Hinglish', 100, 'Hello, how are you?'), ('japanese.html', 'Japanese in simple English', 100, 'Hiragana: the first letters')]
    course = ROOT / 'data/security/index.json'
    if course.exists(): c = json.loads(course.read_text(encoding='utf-8')); rows.append(('cybersecurity.html', 'Cyber security in 3D', sum(len(x['lessons']) for x in c), c[0]['lessons'][0]['title']))
    rows = [r for r in rows if (ROOT / r[0]).exists()] + [(f'skills.html#{x["id"]}', x['short'], len(x['lessons']), x['lessons'][0]) for x in READY]
    return '  <ul class="lists">' + ''.join(f'<li><a href="{u}"><b>{html.escape(n)}</b><span>{k} {"videos" if u in ("english.html", "japanese.html") else "lessons"}</span><small>Starts with: {html.escape(first)}</small></a></li>' for u, n, k, first in rows) + '</ul>'


def hubs():
    """Home page tiles. Each one opens in place and shows every part of that area, so nobody needs the menu."""
    loc = lambda u: u.replace('index.html#', '#')
    G = {g[0]: g for g in groups()}
    pick = lambda gid, h: [c for c in G[gid][6] if c[0] == h][0][1]
    tiles = []
    for gid, ico, name, col, main, line, cols in groups():
        cols = [c for c in cols if not (gid == 'learn' and c[0] in ('Safety', 'Videos')) and not (gid == 'tools' and c[0] == 'Shopping')]
        tiles.append((gid, name, col, main, line, cols))
        if gid == 'learn':
            tiles.append(('videos', 'Videos', '#fbbf24', 'videos/', '6,454 videos in 150 topics, as playlists that play by themselves.', [('Videos', pick('learn', 'Videos'))]))
            tiles.append(('safety', 'Safety', '#ef4444', 'safety.html', 'In danger? First steps in 15 languages, self-defence and martial arts.', [('Safety', pick('learn', 'Safety'))]))
        if gid == 'tools':
            tiles.append(('shop', 'Shopping', '#a3e635', 'shop.html', 'Search shops of any country, compare prices and keep your grocery list.', [('Shopping', pick('tools', 'Shopping'))]))
    out = ''
    for gid, name, col, main, line, cols in tiles:
        n = sum(len(ls) for _, ls in cols)
        body = ''.join(f'<div><h3>{h}</h3>' + ''.join(f'<a href="{loc(u)}">{t}</a>' for t, u in ls) + '</div>' for h, ls in cols)
        out += (f'<li class="hub hub-{gid}" style="--hc:{col}"><details name="hub"><summary class="hubmain"><span class="hubart noinv" aria-hidden="true">{picture(gid, WIDE if gid in ("learn", "market", "robotics") else "(max-width: 760px) 50vw, (max-width: 1240px) 33vw, 310px")}</span>'
                f'<b>{name}</b><span>{line}</span><span class="hubmore">{f"See all {n}" if n > 1 else "Open"}</span></summary><div class="hubbody">{body}<p><a class="btn pri" href="{loc(main)}">Open {name} →</a></p></div></details></li>')
    return f'<ul class="hubs">{out}</ul>'


def between(s, a, b, new):
    new = re.sub(r'<a href="(https:[^"]+)">', r'<a href="\1" target="_blank" rel="noopener noreferrer">', new)
    i = s.index(a) + len(a)
    return s[:i] + '\n' + new + '\n' + s[s.index(b, i):]


# A version made from the content of every style and script. It goes on the links in each page, so a
# browser never shows an old design from its cache after an update.
h = hashlib.sha256()
for f in sorted([*ROOT.glob('css/*.css'), *(x for x in ROOT.glob('js/**/*.js'))]):
    h.update(f.read_bytes())
VERSION = h.hexdigest()[:10]

for f in sorted(ROOT.glob('*.html')):
    s = f.read_text(encoding='utf-8')
    s = re.sub(r'((?:src|href)="(?:js|css)/[^"?]+\.(?:js|css))(?:\?v=\w+)?"', rf'\1?v={VERSION}"', s)
    if f.name == 'index.html':
        s = between(s, '<!-- side: start -->', '<!-- side: end -->', '    ' + sidebar())
        s = re.sub(r'<nav class="htop".*?</nav>', lambda _: '<nav class="htop" aria-label="Main areas">' + ''.join(f'<a href="{g[4].replace("index.html#", "#")}">{g[2]}</a>' for g in groups()) + '</nav>', s, count=1, flags=re.S)
        s = between(s, '<!-- hubs: start -->', '<!-- hubs: end -->', hubs())
        s = between(s, '<!-- labs: start -->', '<!-- labs: end -->', labs())
    if '<!-- life: start -->' in s:
        bar, parts = life(f.name)
        s = re.sub(r'<!-- life: start -->.*?<!-- life: end -->', lambda _: f'<!-- life: start -->{bar}<!-- life: end -->', s, flags=re.S)
        s = re.sub(r'<!-- lifeparts: start -->.*?<!-- lifeparts: end -->', lambda _: f'<!-- lifeparts: start -->{parts}<!-- lifeparts: end -->', s, flags=re.S)
    if '<!-- playlists: start -->' in s:
        s = between(s, '<!-- playlists: start -->', '<!-- playlists: end -->', playlists())
        s = re.sub(r'(<a class="spotimg"[^>]*>)(?:<picture>.*?</picture>|<img[^>]*>)(</a>)', lambda m: m[1] + picture(re.search(r'assets/home/(\w+)\.webp', m[0])[1], '(max-width: 760px) 100vw, 580px') + m[2], s, flags=re.S)
        s = re.sub(r'(?:\s*<span class="fcopy">.*?</span>)?(\s*</div>\s*</footer>)', lambda m: f'\n    <span class="fcopy">{RIGHTS}</span>' + m[1], s, count=1, flags=re.S)
    else:
        s = re.sub(r'<nav id="pnav".*?</details></nav>|<nav id="pnav".*?</nav>(?=\s*<div class="pact">)', lambda _: topnav(f.name), s, count=1, flags=re.S)
        s = re.sub(r'<div class="pact">\s*(<a class="pig".*?</a>|<span class="socpair">.*?</span>)', lambda _: '<div class="pact">\n    ' + SOCIAL, s, count=1, flags=re.S)
        s = re.sub(r'<footer class="pfoot">.*?</footer>', lambda _: footer(), s, count=1, flags=re.S)
    s = hear(topics(s))
    f.write_text(s, encoding='utf-8')
# The video library (videos/) is an app of its own, exported by Next.js. Its pages get only the script: js/hear.js hangs the voice button itself.
for f in sorted(ROOT.glob('videos/**/*.html')):
    s = f.read_text(encoding='utf-8')
    base = re.search(r'src="([^"]*?)videos/_next/', s)
    if base and 'js/hear.js' not in s:
        i = s.rindex('</body>'); f.write_text(f'{s[:i]}<script src="{base[1]}js/hear.js" defer></script>{s[i:]}', encoding='utf-8')
print('menus written:', ', '.join(g[2] for g in groups()))
