#!/usr/bin/env python3
"""Follows every link, import, picture and page of the website and tells what does not fit together.

  python3 tools/check.py        ends with an error if a link is dead, a page is orphaned or a page misses something it needs
  python3 tools/check.py -v     also lists own files that no page or script names

Only files are read: no browser, no internet, no packages.
"""
import collections, html, json, os, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = json.loads((ROOT / 'tools/site.json').read_text(encoding='utf-8'))
NOT_PUBLIC = {'tools', 'server', 'db', 'node_modules', '.git', '.github'}
CODE = ('.js', '.mjs')
OUTSIDE = re.compile(r'(?:[a-z][a-z0-9+.-]*:|//|%23)', re.I)  # %23 is the # of a picture that is written into a style
BY_SCRIPT = {'templates.html': {'sheet', 'doc', 'mail'}}  # parts that a script opens: they are not ids in the page
NAMED = re.compile(r'''["'`]((?:\.\.?/)?(?:[\w-]+/)*[\w.-]+\.(?:html|js|mjs|css|json|webp|avif|png|svg|mp3|glb|jpg|bin|txt|woff2|wasm))(?:\?[^"'`#]*)?(?:#[^"'`]*)?["'`]''')
IMPORT = re.compile(r'''(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.{1,2}/[^"']+)["']''')


def public_files():
    for p in ROOT.rglob('*'):
        rel = p.relative_to(ROOT)
        if p.is_file() and rel.parts[0] not in NOT_PUBLIC:
            yield rel.as_posix()


class Site:
    def __init__(self):
        self.files = set(public_files())
        self.text, self.ids = {}, {}
        self.wrong, self.links = [], 0
        self.goes, self.named = collections.defaultdict(set), collections.defaultdict(set)

    def read(self, name):
        if name not in self.text:
            self.text[name] = (ROOT / name).read_text(encoding='utf-8', errors='replace')
        return self.text[name]

    def ids_of(self, name):
        if name not in self.ids:
            self.ids[name] = set(re.findall(r'\b(?:id|name)=["\']([^"\']+)["\']', self.read(name)))
        return self.ids[name]

    def find(self, source, path):
        """The file that an address on this website means, or None."""
        here = pathlib.PurePosixPath(source).parent
        home = '/' + SITE['url'].rstrip('/').rsplit('/', 1)[1] + '/'
        if path.startswith(home):
            here, path = pathlib.PurePosixPath('.'), path[len(home):]
        elif path.startswith('/'):
            return None
        parts = []
        for x in (here / path).parts:
            if x == '..':
                if not parts:
                    return None
                parts.pop()
            elif x != '.':
                parts.append(x)
        name = '/'.join(parts)
        return next((n for n in (name, f'{name}/index.html' if name else 'index.html') if n in self.files), None)

    def follow(self, source, address, is_link=False):
        address = html.unescape(address)
        if not address or OUTSIDE.match(address) or '${' in address:
            return
        self.links += 1
        path, _, part = address.partition('#')
        path = path.split('?')[0]
        target = self.find(source, path) if path else source
        if not target:
            self.wrong.append(f'{source}: {address} does not exist')
            return
        self.named[target].add(source)
        if is_link and target.endswith('.html'):
            self.goes[source].add(target)
            # "#x=y" opens something with a script; the videos section makes its own ids
            if part and '=' not in part and '/' not in target and part not in self.ids_of(target) | BY_SCRIPT.get(target, set()):
                self.wrong.append(f'{source}: {target} has no part #{part}')

    def scan(self):
        for name in sorted(self.files):
            if name.endswith('.html'):
                page = re.sub(r'(<script\b[^>]*>).*?</script>', r'\1', self.read(name), flags=re.S)
                for tag, address in re.findall(r'<(\w+)\b[^>]*?\s(?:href|src|poster)="([^"]*)"', page):
                    self.follow(name, address, tag == 'a')
                for address in re.findall(r'\sdata-src="([^"]*[./][^"]*)"', page):  # loaded later by a script
                    self.follow(name, address)
                for several in re.findall(r'\s(?:image)?srcset="([^"]+)"', page, re.I):
                    for one in several.split(','):
                        self.follow(name, one.split()[0])
                for address in re.findall(r'url\(\s*["\']?([^"\')]+)', page):
                    self.follow(name, address.removesuffix('&quot;').removeprefix('&quot;'))
            elif name.endswith('.css'):
                for address in re.findall(r'url\(\s*["\']?([^"\')]+)', re.sub(r'/\*.*?\*/', '', self.read(name), flags=re.S)):
                    self.follow(name, address)
            elif name.endswith(CODE) and not name.startswith('videos/') and '/vendor/' not in name:
                code = self.read(name)
                for address in IMPORT.findall(code):
                    self.follow(name, address)
                for address in NAMED.findall(code):  # relative to the script or to the page that runs it
                    target = self.find(name, address) or self.find('index.html', address)
                    if target:
                        self.named[target].add(name)
                        if target.endswith('.html'):
                            self.goes[name].add(target)

    def orphans(self):
        pages = {f for f in self.files if f.endswith('.html')}
        linked = {t for s, ts in self.goes.items() for t in ts if s != t}
        seen, todo = {'index.html'}, ['index.html']
        while todo:
            for t in self.goes[todo.pop()] - seen:
                seen.add(t)
                todo.append(t)
        # a page that only a script opens (js/…) counts as reachable too
        seen |= {t for s, ts in self.goes.items() if s.endswith(CODE) for t in ts}
        return sorted(p for p in pages - {'index.html'} if p not in linked or p not in seen)

    def pages(self):
        """What every page must have. The pages of the videos section come from its own tool and carry their menu in a script."""
        year, owner = SITE['year'], re.escape(SITE['owner'])
        every = {'a language': r'<html[^>]*\slang="', 'a title': r'<title>[^<]{4,}', 'a description': r'<meta name="description" content="[^"]{20,}', 'a phone width': r'<meta name="viewport"',
                 'the author': rf'<meta name="author" content="{owner}"', 'the owner': rf'<meta name="copyright" content="{owner}"', 'the notice at the end': rf'© (?:<!-- -->)?{year}(?:<!-- -->)? (?:<!-- -->)?{owner}(?:<!-- -->)?\. All Rights Reserved\.'}
        ours = every | {'security rules': r'http-equiv="Content-Security-Policy"'}
        for name in sorted(f for f in self.files if f.endswith('.html')):
            page, videos = self.read(name), name.startswith('videos/')
            if re.match(r'videos/(?:404|_not-found)', name):
                continue
            for what, rx in (every if videos else ours).items():
                if not re.search(rx, page):
                    self.wrong.append(f'{name}: {what} is missing')
            self.voice(name, page, videos)
            hidden = re.search(r'<meta name="robots" content="[^"]*noindex', page) or name == 'offline.html'
            if not hidden and not re.search(r'<link rel="canonical" href="https://', page):
                self.wrong.append(f'{name}: its own address (canonical) is missing')
            if not videos and len(re.findall(r'<h1\b', page)) != 1:
                self.wrong.append(f'{name}: needs exactly one main heading')
            for img in re.findall(r'<img\b[^>]*\ssrc=[^>]*>', re.sub(r'<script\b.*?</script>', '', page, flags=re.S)):
                for need in ('alt=', 'width=', 'height='):
                    if need not in img:
                        self.wrong.append(f'{name}: a picture without {need[:-1]}: {img[:90]}')
            found = re.findall(r'<script type="application/ld\+json">(.*?)</script>', page, re.S)
            if not hidden and not found:
                self.wrong.append(f'{name}: data for search engines is missing')
            for data in found:
                self.owner_everywhere(name, json.loads(data))

    def voice(self, name, page, videos):
        """The speaker button answers the first press only when its script is read before the button is drawn, and when the first words of the page are recorded."""
        who = 'videos' if videos else 'entry' if name.startswith('engineering/') else name[:-5]
        if 'class="hearbtn"' in page and not re.search(r'<script src="[^"]*js/hear\.js[^"]*"></script>.*class="hearbtn"', page, re.S):
            self.wrong.append(f'{name}: js/hear.js must stand before the speaker button, without defer or async')
        if 'js/hear.js' in page:
            self.wrong += [f'{name}: audio/say/hello/{who}-{lang}.mp3 is missing' for lang in ('en', 'hi') if not (ROOT / f'audio/say/hello/{who}-{lang}.mp3').exists()]

    def parts(self):
        """js/hear.js fetches every part of the player before it starts it. A part that is missing in its list gets no second chance on a weak line."""
        said = set(json.loads(re.search(r'var PARTS = (\[.*?\]);', self.read('js/hear.js'))[1].replace("'", '"'))); real, todo = {'css/hear.css'}, ['js/hear/bar.js']
        while todo:
            f = todo.pop(); real.add(f)
            todo += [x for x in (os.path.normpath(os.path.join(os.path.dirname(f), m)) for m in re.findall(r"^(?:import|export)[^;]*?from '(\.[^']+)'", self.read(f), re.M)) if x not in real]
        if said != real:
            self.wrong.append(f'js/hear.js: PARTS must be {sorted(real)}')
        for f in sorted((ROOT / 'data/say/hello').glob('*.json')):
            self.wrong += [f'audio/say/hello/{f.stem}-{lang}-2.mp3 is missing' for lang, words in json.loads(f.read_text(encoding='utf-8')).items() if words[-1][3] == 2 and not (ROOT / f'audio/say/hello/{f.stem}-{lang}-2.mp3').exists()]

    def recorded(self):
        """The player asks only for recordings that stand in this list, so a list that is too old makes finished recordings useless."""
        said = set(json.loads(re.search(r'new Set\((\[.*?\])\)', self.read('js/hear/recorded.js'))[1]))
        real = {f.stem[5:] for f in (ROOT / 'data/say').glob('page-*.json')}
        if said != real:
            self.wrong.append(f'js/hear/recorded.js is old ({len(said)} pages, {len(real)} are recorded): run tools/build.py')

    def owner_everywhere(self, name, data):
        for thing in data.get('@graph', [data]):
            if thing['@type'] == 'BreadcrumbList':
                continue
            for role in ('creator', 'author', 'copyrightHolder'):
                if (thing.get(role) or {}).get('name') != SITE['owner']:
                    self.wrong.append(f'{name}: {thing["@type"]} has no {role}')

    def pictures(self):
        """Our own pictures carry the owner inside the file, written by tools/pictures.py."""
        mark = f'© {SITE["year"]} {html.escape(SITE["owner"])}. All Rights Reserved.'.encode()
        self.wrong += [f'{f}: the owner is not in the file' for f in sorted(self.files) if re.match(r'assets/(?:home|share)/', f) and mark not in (ROOT / f).read_bytes()]

    def sitemap(self):
        for address in re.findall(r'<(?:image:)?loc>([^<]+)<', (ROOT / 'sitemap.xml').read_text(encoding='utf-8')):
            if not address.startswith(SITE['url']) or not self.find('index.html', html.unescape(address[len(SITE['url']):]) or 'index.html'):
                self.wrong.append(f'sitemap.xml: {address} does not exist')


def main():
    site = Site()
    site.scan()
    site.pages()
    site.sitemap()
    site.recorded()
    site.parts()
    site.pictures()
    site.wrong += [f'{p}: no link leads to this page' for p in site.orphans()]
    pages = sum(f.endswith('.html') for f in site.files)
    print(f'{len(site.files)} files, {pages} pages, {site.links} links, imports and pictures followed: {len(site.wrong)} problems')
    for w in dict.fromkeys(site.wrong):
        print('  ' + w)
    if '-v' in sys.argv:
        own = [f for f in sorted(site.files) if not f.startswith(('videos/', 'assets/hub/')) and f not in site.named and not f.endswith(('.html', '.md', '.txt'))]
        print('Own files that nothing names:', ', '.join(own) or 'none')
    sys.exit(1 if site.wrong else 0)


if __name__ == '__main__':
    main()
