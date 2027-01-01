#!/usr/bin/env python3
"""Writes what search engines and link previews read, into every page, from one place.

  python3 tools/seo.py            write the pages, sitemap.xml and robots.txt
  python3 tools/seo.py --check    change nothing; fail if something is out of date

Name, owner, year and address of the website are in tools/site.json and nowhere else: change them there,
run tools/build.py, and every page follows. The videos section writes its own (tools/videos-app/src/components/PageData.tsx).
Only our own pages and pictures get the owner's name. Photos and videos by other people are never listed here as ours.
"""
import html, json, pathlib, re, subprocess, sys, xml.sax.saxutils as xml
from datetime import date

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = json.loads((ROOT / 'tools/site.json').read_text(encoding='utf-8'))
PICTURES = json.loads((ROOT / 'tools/pictures.json').read_text(encoding='utf-8'))
BASE, OWNER, YEAR = SITE['url'], SITE['owner'], SITE['year']
NOTICE = f'© {YEAR} {OWNER}. All Rights Reserved.'
START, END = '<!-- seo: start (tools/seo.py) -->', '<!-- seo: end -->'
TODAY = date.today().isoformat()

# What each page is, in the words of schema.org, and which picture goes with a shared link.
# A page that is missing here stops the tool: nobody can forget one.
PAGES = {
    'index.html': ('WebPage', 'lab-journal'), 'about.html': ('AboutPage', 'hero'), 'explore.html': ('CollectionPage', 'hero'),
    'learn.html': ('TechArticle', 'learn'), 'robots.html': ('TechArticle', 'robotics'), 'space.html': ('TechArticle', 'space'),
    'semiconductors.html': ('TechArticle', 'gpu'), 'humanoids.html': ('TechArticle', 'robotics'), 'engineering-videos.html': ('CollectionPage', 'videos'),
    'models.html': ('CollectionPage', 'design'), 'create.html': ('TechArticle', 'design'),
    'safety.html': ('Article', 'safety'), 'earn.html': ('Article', 'earn'), 'jobs.html': ('CollectionPage', 'jobs'),
    'tools.html': ('WebApplication', 'tools'), 'sheets.html': ('WebApplication', 'tools'), 'docs.html': ('WebApplication', 'tools'),
    'mail.html': ('WebApplication', 'tools'), 'files.html': ('WebApplication', 'tools'), 'code.html': ('WebApplication', 'tools'),
    'assistant.html': ('WebApplication', 'learn'), 'shop.html': ('WebApplication', 'shop'), 'templates.html': ('CollectionPage', 'tools'),
    'drive.html': ('WebApplication', 'drive'), 'listen.html': ('WebApplication', 'drive'),
    'ambulance.html': ('VideoGame', 'games'), 'battle.html': ('VideoGame', 'games'),
    'community.html': ('WebPage', 'community'), 'feed.html': ('CollectionPage', 'community'),
    'feedback.html': ('ContactPage', 'community'), 'install.html': ('TechArticle', 'tools'), 'policy.html': ('WebPage', 'hero'),
    'live.html': ('WebApplication', 'lab-live'), 'market.html': ('WebApplication', 'lab-market'),
    'english.html': ('TechArticle', 'lab-english'), 'japanese.html': ('TechArticle', 'lab-japanese'), 'skills.html': ('TechArticle', 'lab-skills'), 'cybersecurity.html': ('TechArticle', 'lab-security'),
    'boards.html': ('TechArticle', 'lab-boards'), 'esp32.html': ('TechArticle', 'lab-esp32'), 'circuit.html': ('WebApplication', 'lab-circuit'), 'suspension.html': ('TechArticle', 'lab-suspension'),
    'abroad.html': ('Article', 'lab-abroad'), 'journal.html': ('WebApplication', 'lab-journal'),
    'life.html': ('WebApplication', 'lab-life'), 'planner.html': ('WebApplication', 'lab-planner'), 'budget.html': ('WebApplication', 'lab-budget'), 'wellness.html': ('WebApplication', 'lab-wellness'), 'grooming.html': ('WebApplication', 'lab-grooming'), 'wardrobe.html': ('WebApplication', 'lab-wardrobe'), 'nutrition.html': ('WebApplication', 'lab-nutrition'),
    'offline.html': (None, 'hero'),
}
NO_INDEX = {'offline.html'}
# The library: one page for each project, made by engineering/tools/build.mjs. Folder → its list and its picture.
LIBRARY = {'semiconductors': ('semiconductors.html', 'gpu'), 'humanoids': ('humanoids.html', 'robotics')}
APP = {'sheets.html': 'BusinessApplication', 'docs.html': 'BusinessApplication', 'mail.html': 'BusinessApplication', 'files.html': 'UtilitiesApplication',
       'code.html': 'DeveloperApplication', 'tools.html': 'UtilitiesApplication', 'shop.html': 'ShoppingApplication', 'assistant.html': 'EducationalApplication',
       'drive.html': 'TravelApplication', 'listen.html': 'EntertainmentApplication', 'ambulance.html': 'GameApplication', 'battle.html': 'GameApplication',
       'live.html': 'FinanceApplication', 'market.html': 'FinanceApplication', 'circuit.html': 'EducationalApplication', 'journal.html': 'LifestyleApplication',
       **dict.fromkeys(('life.html', 'planner.html', 'wellness.html', 'grooming.html', 'wardrobe.html'), 'LifestyleApplication'), 'budget.html': 'FinanceApplication', 'nutrition.html': 'HealthApplication'}

PERSON = {'@type': 'Person', 'name': OWNER}
MINE = {'creator': PERSON, 'author': PERSON, 'copyrightHolder': PERSON, 'copyrightYear': YEAR, 'copyrightNotice': NOTICE}


def text(s):
    """The words of a piece of HTML."""
    s = re.sub(r'<(script|style|noscript)\b.*?</\1>', ' ', s, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()


def main_of(page):
    m = re.search(r'<main\b.*</main>', page, re.S) or re.search(r'<body\b.*</body>', page, re.S)
    return text(m[0]) if m else ''


def git(*a):
    return subprocess.run(['git', '-C', str(ROOT), *a], capture_output=True, text=True)


def in_git():
    return git('rev-parse', '--show-toplevel').stdout.strip() == str(ROOT)


def history():
    """First and last day on which the content of each page changed, from git. Menus, versions and tags do not count."""
    if not in_git():
        return {}
    seen = {}
    log = git('log', '--reverse', '--format=@%H %cs', '--name-only', '--', *PAGES).stdout
    commit = day = None
    for line in log.splitlines():
        if line.startswith('@'):
            commit, day = line[1:].split()
        elif line in PAGES:
            now = main_of(git('show', f'{commit}:{line}').stdout)
            first, last, old = seen.get(line, (day, day, None))
            seen[line] = (first, day if now != old else last, now)
    return seen


def address(name):
    return BASE + ('' if name == 'index.html' else name)


def picture(key):
    """One of the site's own pictures, for search engines: who made it and who may use it."""
    p = PICTURES[key]
    w, h = p['share']
    credit = f'{OWNER}; {p["also"]}' if p.get('also') else OWNER
    return {'@type': 'ImageObject', '@id': f'{BASE}#picture-{key}', 'contentUrl': f'{BASE}assets/share/{key}.jpg', 'url': f'{BASE}assets/share/{key}.jpg',
            'name': p['name'], 'caption': p['alt'], 'width': f'{w} px', 'height': f'{h} px', 'encodingFormat': 'image/jpeg', **MINE,
            'creditText': credit, 'license': f'{BASE}policy.html#copyright', 'acquireLicensePage': f'{BASE}policy.html#copyright'}


def website():
    return {'@type': 'WebSite', '@id': f'{BASE}#website', 'url': BASE, 'name': SITE['name'], 'inLanguage': 'en', **MINE,
            'publisher': {'@type': 'Organization', 'name': SITE['name'], 'url': BASE, 'logo': f'{BASE}assets/icon-512.png', 'sameAs': SITE['same']}}


def page_of(kind, url, title, about, heading, pic, dates, part_of=f'{BASE}#website'):
    page = {'@type': kind, '@id': f'{url}#page', 'url': url, 'name': title, 'description': about, 'inLanguage': 'en', 'isPartOf': {'@id': part_of},
            'image': {'@id': f'{BASE}#picture-{pic}'}, 'isAccessibleForFree': True, **MINE}
    if dates:
        page['datePublished'], page['dateModified'] = dates
    if kind in ('TechArticle', 'Article'):
        page.update(headline=heading[:110], mainEntityOfPage=url)
    return page


def way(url, *steps):
    """The way from the home page to this page."""
    return {'@type': 'BreadcrumbList', '@id': f'{url}#path', 'itemListElement': [
        {'@type': 'ListItem', 'position': i, 'name': name, 'item': to} for i, (name, to) in enumerate([('Home', BASE), *steps], 1)]}


def data_for(name, title, about, heading, dates):
    kind, pic = PAGES[name]
    url, site = address(name), website()
    page = page_of(kind, url, title, about, heading, pic, dates)
    if kind == 'WebApplication':
        page.update(applicationCategory=APP[name], operatingSystem='Any, in a web browser', browserRequirements='Needs JavaScript')
    if kind == 'VideoGame':
        page.update(applicationCategory=APP[name], operatingSystem='Any, in a web browser', gamePlatform='Web browser')
    graph = [site, page]
    if name == 'index.html':
        site['description'] = about
        graph += [picture(k) for k in PICTURES]
    else:
        graph += [picture(pic), way(url, (title, url))]
    return graph


def words(name, page):
    """Title, description and main heading of a page."""
    get = lambda rx: (re.search(rx, page, re.S) or [None, ''])[1]
    title, about = html.unescape(get(r'<title>(.*?)</title>')).strip(), html.unescape(get(r'<meta name="description" content="([^"]*)"'))
    heading = text(get(r'<h1\b[^>]*>(.*?)</h1>'))
    if not (title and about and heading):
        sys.exit(f'{name}: title, description or main heading is missing')
    return title.removesuffix(f' | {SITE["name"]}'), about, heading


meta = lambda k, n, v: f'<meta {k}="{n}" content="{html.escape(str(v))}">'
WHOSE = [meta('name', 'author', OWNER), meta('name', 'copyright', OWNER)]


def block(url, title, about, pic, article, graph):
    """The part of the head that search engines and link previews read."""
    share = PICTURES[pic]['share']
    lines = [START, *WHOSE, f'<link rel="canonical" href="{url}">', meta('name', 'robots', 'max-image-preview:large'),
             meta('property', 'og:site_name', SITE['name']), meta('property', 'og:type', 'article' if article else 'website'),
             meta('property', 'og:title', title), meta('property', 'og:description', about), meta('property', 'og:url', url), meta('property', 'og:locale', 'en_US'),
             meta('property', 'og:image', f'{BASE}assets/share/{pic}.jpg'), meta('property', 'og:image:type', 'image/jpeg'),
             meta('property', 'og:image:width', share[0]), meta('property', 'og:image:height', share[1]), meta('property', 'og:image:alt', PICTURES[pic]['alt']),
             meta('name', 'twitter:card', 'summary_large_image')]
    ld = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False, separators=(',', ':'))
    ld = ld.replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')  # so that no text can end the script
    return '\n'.join([*lines, f'<script type="application/ld+json">{ld}</script>', END])


def with_block(page, new):
    page = re.sub(r'<!-- seo: start.*?<!-- seo: end -->\n', '', page, flags=re.S)
    page = re.sub(r'<meta property="og:[^>]*>\n', '', page)
    head = page.index('</head>')
    return page[:head] + new + '\n' + page[head:]


def main_page(name, page, dates):
    title, about, heading = words(name, page)
    kind, pic = PAGES[name]
    if name in NO_INDEX:
        return with_block(page, '\n'.join([START, *WHOSE, END]))
    return with_block(page, block(address(name), title, about, pic, kind in ('TechArticle', 'Article'), data_for(name, title, about, heading, dates)))


def library():
    """The page of every project, with the sources of its facts. File → text."""
    made, first = {}, {}
    if in_git():
        day = None
        for line in git('log', '--reverse', '--diff-filter=A', '--format=@%cs', '--name-only', '--', *(f'engineering/{s}/*.html' for s in LIBRARY)).stdout.splitlines():
            if line.startswith('@'):
                day = line[1:]
            elif line:
                first.setdefault(line, day)
    for section, (parent, pic) in LIBRARY.items():
        data = json.loads((ROOT / f'engineering/data/{section}.json').read_text(encoding='utf-8'))
        list_name = words(parent, (ROOT / parent).read_text(encoding='utf-8'))[2]
        for e in data['entries']:
            file = f'engineering/{section}/{e["id"]}.html'
            page, url = (ROOT / file).read_text(encoding='utf-8'), BASE + file
            title, about, heading = words(file, page)
            old = re.search(r'"datePublished":"([\d-]+)"', page)
            dates = (first.get(file) or (old and old[1]) or data['updated'], data['updated'])
            node = page_of('TechArticle', url, title, about, heading, pic, (min(dates), dates[1]), f'{BASE}{parent}#page')
            node['about'] = {'@type': 'Thing', 'name': e['name'], 'description': e['line']}
            node['citation'] = [{'@type': 'CreativeWork', 'name': r['title'], 'url': r['url']} for r in e['refs']]
            made[ROOT / file] = with_block(page, block(url, title, about, pic, True, [website(), node, picture(pic), way(url, (list_name, BASE + parent), (title, url))]))
    return made


def sitemap(dates):
    """Every page a visitor can open, with the day its content last changed and the site's own pictures on it."""
    rows = []
    for name in PAGES:
        if name in NO_INDEX:
            continue
        shown = list(PICTURES) if name == 'index.html' else [PAGES[name][1]]
        rows.append((address(name), dates.get(name, (None, None))[1], [f'{BASE}assets/share/{k}.jpg' for k in shown]))
    for section in LIBRARY:
        data = json.loads((ROOT / f'engineering/data/{section}.json').read_text(encoding='utf-8'))
        rows += [(f'{BASE}engineering/{section}/{e["id"]}.html', data['updated'], []) for e in data['entries']]
    for f in sorted(ROOT.glob('videos/**/index.html')):
        if not re.search(r'<meta name="robots" content="[^"]*noindex', f.read_text(encoding='utf-8')):
            rows.append((BASE + f.relative_to(ROOT).as_posix().removesuffix('index.html'), None, []))
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
    for url, day, pictures in rows:
        out.append(f'<url><loc>{xml.escape(url)}</loc>' + (f'<lastmod>{day}</lastmod>' if day else '')
                   + ''.join(f'<image:image><image:loc>{xml.escape(p)}</image:loc></image:image>' for p in pictures) + '</url>')
    return '\n'.join([*out, '</urlset>', ''])


ROBOTS = f"""# Search engines read this file only at the top of a host. On {BASE.split('/')[2]} it starts to count
# when the website has its own address (domain); until then nothing is forbidden, and sitemap.xml can be sent by hand.
User-agent: *
Allow: /

Sitemap: {BASE}sitemap.xml
"""


def main():
    check, late = '--check' in sys.argv, []
    here = {f.name for f in ROOT.glob('*.html')}
    if here != set(PAGES):
        sys.exit(f'tools/seo.py must list every page: {sorted(here ^ set(PAGES))}')
    past, dates = history(), {}
    for name in PAGES:
        page = (ROOT / name).read_text(encoding='utf-8')
        if name in past:
            first, last, old = past[name]
            dates[name] = (first, last if main_of(page) == old else TODAY)
        elif m := re.search(r'"datePublished":"([\d-]+)","dateModified":"([\d-]+)"', page):
            dates[name] = (m[1], m[2])
    files = {ROOT / name: main_page(name, (ROOT / name).read_text(encoding='utf-8'), dates.get(name)) for name in PAGES} | library()
    pages = len(files)
    files |= {ROOT / 'sitemap.xml': sitemap(dates), ROOT / 'robots.txt': ROBOTS}
    for f, new in files.items():
        if not f.exists() or f.read_text(encoding='utf-8') != new:
            late.append(f.name)
            if not check:
                f.write_text(new, encoding='utf-8')
    if check and late:
        sys.exit(f'out of date, run python3 tools/seo.py: {", ".join(late[:8])}{" …" if len(late) > 8 else ""}')
    print(f'{pages} pages, sitemap.xml and robots.txt', 'are up to date' if check or not late else f'written, changed: {len(late)}')


if __name__ == '__main__':
    main()
