#!/usr/bin/env python3
"""Adds a Content Security Policy and a referrer policy to every page, and names the files that the first view needs.

GitHub Pages cannot send security headers, so the policy goes in a <meta> tag at the top of
each page's <head>. Run this after editing any page:  python3 tools/security.py
It is idempotent: the block between the security markers is rewritten each time, and the
hashes of the page's own inline scripts are recalculated, so an edited inline script keeps
working while any script injected by an attacker is blocked.
"""
import base64, hashlib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
START, END = '<!-- security: start -->', '<!-- security: end -->'

BASE = {
    'default-src': ["'self'"],
    'script-src': ["'self'"],
    'style-src': ["'self'", "'unsafe-inline'"],
    'font-src': ["'self'", 'data:'],
    'img-src': ["'self'", 'data:', 'blob:'],
    'media-src': ["'self'", 'data:', 'blob:'],
    'connect-src': ["'self'"],
    'worker-src': ["'self'", 'blob:'],
    'frame-src': ["'self'", 'blob:'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'manifest-src': ["'self'"],
}
CURRENCY = ['https://open.er-api.com', 'https://api.frankfurter.app']
# Extra sources each page really uses. Anything not listed here is refused by the browser.
PAGES = {
    'index.html': {
        'script-src': ['https://checkout.razorpay.com'],          # payment window, loaded only when buying tokens
        'connect-src': CURRENCY + ['https://api.razorpay.com', 'https://lumberjack.razorpay.com'],
        'frame-src': ['https://api.razorpay.com', 'https://checkout.razorpay.com'],
        'img-src': ['https://cdn.razorpay.com'],
    },
    'earn.html': {'connect-src': CURRENCY},
    'shop.html': {'connect-src': CURRENCY},
    # World Explorer: map, search, weather, places and photos, straight from public services
    'drive.html': {
        'connect-src': ['https://zsnltxufxeqgdlpdgrsk.supabase.co', 'https://tiles.openfreemap.org', 'https://photon.komoot.io', 'https://api.open-meteo.com', 'https://air-quality-api.open-meteo.com', 'https://en.wikipedia.org', 'https://commons.wikimedia.org'],
        'img-src': ['https://tiles.openfreemap.org', 'https://upload.wikimedia.org'],
        'frame-src': ['https://www.youtube-nocookie.com'],
    },
    # The code playground runs the visitor's own JavaScript and Python (Pyodide from jsDelivr)
    # inside workers and a sandboxed frame, which inherit this page's policy; that needs eval,
    # WebAssembly and inline scripts here, and only here.
    'tools.html': {
        'script-src': ["'unsafe-inline'", "'unsafe-eval'", "'wasm-unsafe-eval'", 'https://cdn.jsdelivr.net'],
        'connect-src': ['https://hacker-news.firebaseio.com', 'https://dev.to', 'https://cdn.jsdelivr.net'],
    },
}

# The 3D games read their models from this site; the pictures inside a model file are opened as blob: links.
PAGES['ambulance.html'] = PAGES['battle.html'] = {'connect-src': ['blob:']}
# Live radio: stations send their sound from their own servers, so any https address may play.
PAGES['listen.html'] = {'media-src': ['https:'], 'connect-src': ['blob:', *(f'https://{h}.api.radio-browser.info' for h in ('de1', 'de2', 'fi1', 'nl1', 'at1'))]}
FEED = 'https://zsnltxufxeqgdlpdgrsk.supabase.co'
PAGES['feed.html'] = {k: [FEED] for k in ('connect-src', 'img-src', 'media-src')}
# Photos and clips of the self-defence lessons, straight from Wikimedia Commons.
PAGES['safety.html'] = {k: ['https://upload.wikimedia.org', 'https://thumb.wikimedia.org'] for k in ('img-src', 'media-src')}
# Engineering pages: photos from Wikimedia Commons, covers and player of official YouTube videos (the player only after a click).
for _p in ('semiconductors.html', 'humanoids.html', 'engineering-videos.html'):
    PAGES[_p] = {'img-src': ['https://upload.wikimedia.org', 'https://thumb.wikimedia.org', 'https://i.ytimg.com'], 'frame-src': ['https://www.youtube-nocookie.com']}
# Live market: prices straight from the public data service of Binance, from Coinbase when that is out of reach; shares in the official windows of TradingView.
PAGES['live.html'] = {'connect-src': ['https://data-api.binance.vision', 'wss://data-stream.binance.vision', 'https://api.exchange.coinbase.com', 'wss://ws-feed.exchange.coinbase.com'], 'frame-src': ['https://www.tradingview-widget.com']}
PAGES['code.html'] = {'script-src': PAGES['tools.html']['script-src'], 'connect-src': ['https://cdn.jsdelivr.net']}
# Every page can be read aloud (js/hear). Not every sentence is recorded, and some phones have no voice of their own: the small voice in
# js/voice is WebAssembly; this allows only that and no eval of scripts. The first page stays without it, because tokens are bought there:
# its texts are recorded.
# The life pages ask only for exchange rates
for _p in ('life.html', 'planner.html', 'budget.html', 'wellness.html', 'grooming.html', 'wardrobe.html', 'nutrition.html'): PAGES.setdefault(_p, {}).setdefault('connect-src', []).extend(CURRENCY)
# The wardrobe also asks for the weather of the chosen place and finds that place by its name
PAGES['wardrobe.html']['connect-src'] += ['https://api.open-meteo.com', 'https://photon.komoot.io']
# The hygiene page finds barbers on the free map and looks up products, with their photos, in Open Beauty Facts: only after a press
PAGES['grooming.html']['connect-src'] += ['https://photon.komoot.io', 'https://world.openbeautyfacts.org']
PAGES['grooming.html']['img-src'] = ['https://images.openbeautyfacts.org']
for _p in sorted(f.name for f in ROOT.glob('*.html')):
    if _p != 'index.html' and "'wasm-unsafe-eval'" not in PAGES.setdefault(_p, {}).setdefault('script-src', []):
        PAGES[_p]['script-src'] = [*PAGES[_p]['script-src'], "'wasm-unsafe-eval'"]

# the page's own scripts; blocks of data (application/ld+json) are not scripts and need no permission
INLINE = re.compile(r'<script(?![^>]*\bsrc=)(?![^>]*\btype="application/)[^>]*>(.*?)</script>', re.S)


def policy(name, html):
    d = {k: list(v) for k, v in BASE.items()}
    for k, v in PAGES.get(name, {}).items():
        d[k] += v
    if "'unsafe-inline'" not in d['script-src']:
        for body in INLINE.findall(html):
            h = base64.b64encode(hashlib.sha256(body.encode('utf-8')).digest()).decode()
            d['script-src'].append(f"'sha256-{h}'")
    return '; '.join(f"{k} {' '.join(v)}" for k, v in d.items()) + '; upgrade-insecure-requests'


def early(html):
    """Names the files that the first view needs right at the top.

    A browser normally looks ahead in the page and fetches them all at once. Chrome does not look ahead in a page that
    carries its policy in a <meta> tag: it would find every file only after the one before it has arrived and run.
    On a slow phone that costs about half a second. What stands before the first script of the head is found anyway.
    """
    head, links, waiting = html[:html.index('</head>')], [], False
    for tag, attrs in re.findall(r'<(link|script)\b([^>]*)>', head):
        get = lambda name: (re.search(rf'\b{name}="([^"]*)"', attrs) or [None, ''])[1]
        style, script = tag == 'link' and get('rel') == 'stylesheet', tag == 'script' and get('src') and not re.search(r'\b(?:defer|async)\b|type="module"', attrs)
        if waiting and (style or script):
            links.append(f'<link rel="preload" as="{"style" if style else "script"}" href="{get("href") or get("src")}">')
        waiting = waiting or bool(script)
    for picture in re.findall(r'<picture\b[^>]*>(?:(?!</picture>).)*fetchpriority="high"(?:(?!</picture>).)*</picture>', html, re.S):
        before = ''
        for source in re.findall(r'<source\b[^>]*>', picture):
            get = lambda name: (re.search(rf'\b{name}="([^"]*)"', source) or [None, ''])[1]
            media = get('media') or before
            links.append(f'<link rel="preload" as="image" type="{get("type")}"' + (f' media="{media}"' if media else '')
                         + f' imagesrcset="{get("srcset")}" imagesizes="{get("sizes")}" fetchpriority="high">')
            before = f'not all and {get("media")}' if get('media') else before
    return ''.join(link + '\n' for link in links)


def apply(path):
    html = path.read_text(encoding='utf-8')
    html = re.sub(re.escape(START) + r'.*?' + re.escape(END) + r'\n?', '', html, flags=re.S)
    block = (f'{START}\n<meta http-equiv="Content-Security-Policy" content="{policy(path.name, html)}">\n'
             f'<meta name="referrer" content="strict-origin-when-cross-origin">\n{early(html)}{END}\n')
    view = re.search(r'<meta name="viewport"[^>]*>\n', html)
    if not view:
        sys.exit(f'{path.name}: no line with <meta name="viewport">')
    html = html[:view.start()] + html[view.end():]
    m = re.search(r'<meta charset="utf-8">\n', html, re.I)
    if not m:
        sys.exit(f'{path.name}: no <meta charset="utf-8"> line to put the policy after')
    # the width of the screen first: the pictures named in the block are chosen by it
    html = html[:m.end()] + view[0] + block + html[m.end():]
    path.write_text(html, encoding='utf-8')
    return path.name


if __name__ == '__main__':
    done = [apply(p) for p in sorted(ROOT.glob('*.html'))]
    print('policy written to', len(done), 'pages:', ', '.join(done))
