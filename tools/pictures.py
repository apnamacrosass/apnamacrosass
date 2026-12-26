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
Every one of our own pictures carries the owner (tools/site.json) inside the file. The planet maps do not: they are not only ours.
Needs Pillow 11.3 or newer (pip install pillow).
"""
import hashlib, html, json, pathlib, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = json.loads((ROOT / 'tools/site.json').read_text(encoding='utf-8'))
FROM, HOME, SHARE = ROOT / 'tools/pictures', ROOT / 'assets/home', ROOT / 'assets/share'
WIDTHS = {'hero': (1600, 2560, 3840), 'ride': (960, 1600, 2400, 3200)}
TILE = (320, 640, 960, 1440)
AVIF = {'quality': 62, 'subsampling': '4:2:0', 'speed': 3}
# On phones the home page shows only the right part of the big picture: 60 % of its width. The cut starts where the
# position "74%" of css/lab.css stays true: 0.74 × (1 − 0.6) of the width.
# If tools/pictures/phone has a picture of the same name, phones get that one instead, as it is.
PHONE = {'hero': (0.6, 0.74, (720, 1200)), 'ride': (1, 0, (480, 720, 1080, 1440))}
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


def signature(about):
    """The owner, to be written into the picture files, so that the name goes along when somebody saves a picture.
    EXIF is what computers and phones show, XMP is what picture search reads. Others whose work is in the picture are named too."""
    owner, rights = SITE['owner'], f'{SITE["year"]} {SITE["owner"]}. All Rights Reserved.'
    exif, say = Image.Exif(), html.escape
    exif[0x013B], exif[0x8298] = owner.encode(), f'Copyright {rights}'.encode()  # Artist, Copyright
    xmp = ('<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
           '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" '
           f'xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" photoshop:Credit="{say("; ".join(filter(None, [owner, about.get("also")])))}" '
           f'xmpRights:Marked="True" xmpRights:WebStatement="{say(SITE["url"])}policy.html#copyright">'
           f'<dc:creator><rdf:Seq><rdf:li>{say(owner)}</rdf:li></rdf:Seq></dc:creator>'
           f'<dc:rights><rdf:Alt><rdf:li xml:lang="x-default">© {say(rights)}</rdf:li></rdf:Alt></dc:rights></rdf:Description></rdf:RDF></x:xmpmeta>')
    return exif.tobytes(), xmp.encode()


def sign_webp(file, exif, xmp):
    """Writes the owner into a WebP file and leaves the picture in it untouched: only the parts around it are new."""
    data, parts, at = file.read_bytes(), [], 12
    while at < len(data):
        size = int.from_bytes(data[at + 4:at + 8], 'little')
        parts.append((data[at:at + 4], data[at + 8:at + 8 + size]))
        at += 8 + size + size % 2
    parts = [p for p in parts if p[0] not in (b'VP8X', b'EXIF', b'XMP ')]
    with Image.open(file) as img:
        flags = 0x0C | 0x10 * ('A' in img.mode) | 0x20 * any(p[0] == b'ICCP' for p in parts)
        head = bytes([flags, 0, 0, 0]) + b''.join((n - 1).to_bytes(3, 'little') for n in img.size)
    body = b''.join(name + len(x).to_bytes(4, 'little') + x + b'\0' * (len(x) % 2)
                    for name, x in [(b'VP8X', head), *parts, (b'EXIF', exif.removeprefix(b'Exif\0\0')), (b'XMP ', xmp)])
    file.write_bytes(b'RIFF' + (len(body) + 4).to_bytes(4, 'little') + b'WEBP' + body)


def number(key, about):
    """Names an original and its owner. Kept in tools/pictures.json to notice when one of the two has changed."""
    own = [f.read_bytes() for f in (FROM / 'phone' / f'{key}.webp', FROM / 'share' / f'{key}.webp') if f.exists()]
    return hashlib.sha256(b''.join([next(FROM.glob(f'{key}.*')).read_bytes(), *own, signature(about)[1]])).hexdigest()[:12]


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


def make(key, about, again):
    source = next(FROM.glob(f'{key}.*'))
    img, made = Image.open(source).convert('RGB'), []
    exif, xmp = signature(about)
    avif = AVIF | {'xmp': xmp}
    jobs = [(img, w, HOME / f'{key}-{w}.avif', 'AVIF', avif) for w in steps(WIDTHS.get(key, TILE), img.width)]
    if key in PHONE:
        part, place, widths = PHONE[key]
        left = round(img.width * place * (1 - part))
        own = FROM / 'phone' / f'{key}.webp'
        phone = Image.open(own).convert('RGB') if own.exists() else img.crop((left, 0, left + round(img.width * part), img.height))
        jobs += [(phone, w, HOME / f'{key}-phone-{w}.avif', 'AVIF', avif) for w in widths]
    own = FROM / 'share' / f'{key}.webp'  # a picture made for shared links, if there is one
    jobs.append((cut(Image.open(own).convert('RGB') if own.exists() else img, 1200 / 630), 1200, SHARE / f'{key}.jpg', 'JPEG', {'quality': 84, 'optimize': True, 'progressive': True, 'exif': exif, 'xmp': xmp}))
    for picture, width, file, kind, how in jobs:
        if again or not file.exists():
            made.append(save(picture, width, file, kind, **how))
    if again:
        sign_webp(HOME / f'{key}.webp', exif, xmp)
    return made


def main():
    names = [a for a in sys.argv[1:] if not a.startswith('-')]
    texts = json.loads((ROOT / 'tools/pictures.json').read_text(encoding='utf-8'))
    if (there := {f.stem for f in FROM.iterdir() if f.is_file()}) != set(texts):
        sys.exit(f'tools/pictures and tools/pictures.json do not list the same pictures: {sorted(there ^ set(texts))}')
    SHARE.mkdir(exist_ok=True)
    made = [line for key in names or texts for line in make(key, texts[key], '--all' in sys.argv or texts[key].get('from') != number(key, texts[key]))]
    size = lambda file: list(Image.open(file).size)
    for key, about in texts.items():  # tools/nav.py and tools/seo.py read the sizes from here
        about['from'], about['size'], about['share'] = number(key, about), size(HOME / f'{key}.webp'), size(SHARE / f'{key}.jpg')
        about['widths'] = sorted(int(f.stem.removeprefix(key + '-')) for f in HOME.glob(f'{key}-*.avif') if f.stem.removeprefix(key + '-').isdigit())
    lines = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in texts.items())
    (ROOT / 'tools/pictures.json').write_text('{\n' + lines + '\n}\n', encoding='utf-8')
    if not names:
        made += planets('--all' in sys.argv)
    print('\n'.join(made) or 'Every size is there.')


if __name__ == '__main__':
    main()
