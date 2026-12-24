#!/usr/bin/env python3
"""Makes the sizes of the website's own pictures. Originals: tools/pictures/KEY.webp, texts: tools/pictures.json.

  python3 tools/pictures.py            make what is missing or was made from another original
  python3 tools/pictures.py --all      make everything again
  python3 tools/pictures.py learn gpu  only these

assets/home/KEY-WIDTH.avif  for the pages. AVIF keeps the brightness of every pixel and stores the colour at half the
                            size, because the eye sees fine detail in brightness and hardly in colour.
assets/share/KEY.jpg        for link previews and picture search (JPEG, because not every app can read AVIF)
assets/space/small/*.webp   small maps of the planets for the first view of space.html, where all of them are on the screen
                            together. A planet gets its full map (assets/space) when somebody flies to it.
A picture is never made larger than its original. assets/home/KEY.webp stays as it is, for old browsers.
Needs Pillow 11.3 or newer (pip install pillow).
"""
import hashlib, json, pathlib, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
FROM, HOME, SHARE = ROOT / 'tools/pictures', ROOT / 'assets/home', ROOT / 'assets/share'
WIDTHS = {'hero': (1600, 2560, 3840)}
TILE = (320, 640, 960, 1440)
AVIF = {'quality': 62, 'subsampling': '4:2:0', 'speed': 3}
# On phones the home page shows only the right part of the big picture: 60 % of its width. The cut starts where the
# position "74%" of css/lab.css stays true: 0.74 × (1 − 0.6) of the width.
PHONE = {'hero': (0.6, 0.74, (720, 1200))}
# Width of the small maps: enough for the size each planet has in the first view, also on a sharp screen. The Sun is big there and keeps its full map.
MAPS = {'jupiter': 768, 'saturn': 768, 'uranus': 512, 'neptune': 512, 'earth': 512, 'clouds': 512, 'venus': 512, 'mars': 512, 'mercury': 384, 'moon': 384}
MAPS_DONE = ROOT / 'tools/planets.json'


def cut(img, ratio):
    """The middle of a picture in another shape."""
    w, h = img.size
    if w / h > ratio:
        n = round(h * ratio)
        return img.crop(((w - n) // 2, 0, (w - n) // 2 + n, h))
    n = round(w / ratio)
    return img.crop((0, (h - n) // 2, w, (h - n) // 2 + n))


def steps(widths, full):
    """The widths to make: never more than the original has, but its full width if that is the best there is."""
    return [w for w in widths if w < full] + ([full] if full <= widths[-1] else [])


def save(img, width, file, kind, **how):
    if width < img.width:
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    img.save(file, kind, **how)
    return f'{file.relative_to(ROOT)} {img.width}×{img.height} {file.stat().st_size / 1024:.0f} KB'


def content(file):
    """Names the content of a file."""
    return hashlib.sha256(file.read_bytes()).hexdigest()[:12]


def number(key):
    """Names the content of an original. Kept in tools/pictures.json to notice when an original has changed."""
    return content(next(FROM.glob(f'{key}.*')))


def planets(again):
    """The small maps. tools/planets.json remembers which full map each one was made from."""
    done, made = json.loads(MAPS_DONE.read_text(encoding='utf-8')) if MAPS_DONE.exists() else {}, []
    for name, width in MAPS.items():
        full, small = ROOT / f'assets/space/{name}.webp', ROOT / f'assets/space/small/{name}.webp'
        if again or not small.exists() or done.get(name) != content(full):
            small.parent.mkdir(exist_ok=True)
            made.append(save(Image.open(full), width, small, 'WEBP', quality=82, method=6))
        done[name] = content(full)
    MAPS_DONE.write_text(json.dumps(done, indent=1) + '\n', encoding='utf-8')
    return made


def make(key, again):
    source = next(FROM.glob(f'{key}.*'))
    img, made = Image.open(source).convert('RGB'), []
    jobs = [(img, w, HOME / f'{key}-{w}.avif', 'AVIF', AVIF) for w in steps(WIDTHS.get(key, TILE), img.width)]
    if key in PHONE:
        part, place, widths = PHONE[key]
        left = round(img.width * place * (1 - part))
        phone = img.crop((left, 0, left + round(img.width * part), img.height))
        jobs += [(phone, w, HOME / f'{key}-phone-{w}.avif', 'AVIF', AVIF) for w in widths]
    jobs.append((cut(img, 1200 / 630), 1200, SHARE / f'{key}.jpg', 'JPEG', {'quality': 84, 'optimize': True, 'progressive': True}))
    for picture, width, file, kind, how in jobs:
        if again or not file.exists():
            made.append(save(picture, width, file, kind, **how))
    return made


def main():
    names = [a for a in sys.argv[1:] if not a.startswith('-')]
    texts = json.loads((ROOT / 'tools/pictures.json').read_text(encoding='utf-8'))
    if {f.stem for f in FROM.iterdir()} != set(texts):
        sys.exit(f'tools/pictures and tools/pictures.json do not list the same pictures: {sorted({f.stem for f in FROM.iterdir()} ^ set(texts))}')
    SHARE.mkdir(exist_ok=True)
    made = [line for key in names or texts for line in make(key, '--all' in sys.argv or texts[key].get('from') != number(key))]
    size = lambda file: list(Image.open(file).size)
    for key, about in texts.items():  # tools/nav.py and tools/seo.py read the sizes from here
        about['from'], about['size'], about['share'] = number(key), size(HOME / f'{key}.webp'), size(SHARE / f'{key}.jpg')
        about['widths'] = sorted(int(f.stem.removeprefix(key + '-')) for f in HOME.glob(f'{key}-*.avif') if f.stem.removeprefix(key + '-').isdigit())
    lines = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in texts.items())
    (ROOT / 'tools/pictures.json').write_text('{\n' + lines + '\n}\n', encoding='utf-8')
    if not names:
        made += planets('--all' in sys.argv)
    print('\n'.join(made) or 'Every size is there.')


if __name__ == '__main__':
    main()
