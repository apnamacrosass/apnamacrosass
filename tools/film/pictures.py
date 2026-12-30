"""Chooses the 3D picture of every sentence and makes small WebP files of the pictures that are used.
usage: python3 pictures.py FOLDER-OF-THE-FLUENT-EMOJI-CLONE LIST-OF-ITS-3D-FILES
Pictures: Fluent Emoji by Microsoft, MIT licence, see assets/film/LICENSE.txt. Words that call for a picture: pictures.txt."""
import json, os, re, subprocess, sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).parent; ROOT = HERE.parent.parent; OUT = ROOT / 'assets' / 'film'
SKIN = {'en': 'Medium', 'ja': 'Light'}
# the people who speak, one pair for each lesson; the teacher; pictures of the frame around the lessons
CAST = {'en': (['Woman*', 'Woman student*', 'Woman curly hair*', 'Woman office worker*', 'Woman with headscarf*'], ['Man*', 'Man student*', 'Man beard*', 'Man office worker*', 'Man wearing turban*']),
        'ja': (['Woman*', 'Woman office worker*', 'Woman student*', 'Woman blonde hair*'], ['Man*', 'Man office worker*', 'Man student*', 'Man curly hair*'])}
FRAME = ['Woman teacher*', 'Trophy', 'Studio microphone', 'Headphone', 'Thought balloon', 'Glowing star', 'Cross mark', 'Check mark button']

def rules():
    words, single = [], {}
    for line in (HERE / 'pictures.txt').read_text().splitlines():
        if line.startswith('= '): key, name = line[2:].split(' ', 1); single[key] = name
        elif ' : ' in line and not line.startswith('#'):
            name, w = line.split(' : ', 1)
            words.append((name, re.compile(r"(?<![\w'])(?:" + '|'.join(re.escape(x) for x in sorted(w.split('|'), key=len, reverse=True)) + r')(?!\w)')))
    return words, single

def slug(name, lang): return re.sub(r'[^a-z0-9]+', '-', name.rstrip('*').lower()).strip('-') + (('-j' if lang == 'ja' else '') if name.endswith('*') else '')

def main(clone, listing):
    words, single = rules(); paths = [l.strip() for l in open(listing)]; use = {}
    where = {}
    for p in paths:
        parts = p.split('/'); where[(parts[1], parts[2] if parts[3:4] == ['3D'] else '')] = p
    def take(name, lang):
        s = slug(name, lang); key = (name.rstrip('*'), SKIN[lang] if name.endswith('*') else '')
        if key not in where: raise SystemExit(f'no picture called {key}')
        use[s] = where[key]; return s
    for lang in ('en', 'ja'):
        n, rows, covers = 0, [], []; titles = [t[0] for u in json.loads((ROOT / f'data/lang/{lang}.json').read_text())['units'] for t in u['l']]
        for u in range(1, 11):
            for l in json.loads((ROOT / f'data/lang/{lang}-{u}.json').read_text()):
                n += 1; row = []
                for i, s in enumerate(l['s'], 1):
                    text = s[0 if lang == 'en' else 3].replace('*', '').replace('’', "'").lower()
                    name = single.get(f'{lang}{n}.{i}') or next((name for name, r in words if r.search(text)), None)
                    if not name: raise SystemExit(f'no picture for {lang}{n}.{i} {text}')
                    row.append(take(name, lang))
                name = single.get(f'{lang}{n}.0') or next((name for name, r in words if r.search(titles[n - 1].lower())), None)
                rows.append(row); options = ([take(name, lang)] if name else []) + row; covers.append(next((x for x in options if x not in covers[(n - 1) // 10 * 10:]), options[0]))   # no picture twice in a unit
        (Path(os.environ['CLIPS']).parent / 'times' / f'{lang}-pictures.json').write_text(json.dumps({'p': rows, 'covers': covers, 'cast': [[take(x, lang) for x in side] for side in CAST[lang]]}, separators=(',', ':')))
        for x in FRAME: take(x, lang)
    OUT.mkdir(parents=True, exist_ok=True)
    todo = {s: p for s, p in use.items() if not (OUT / f'{s}.webp').exists()}
    if todo: subprocess.run(['git', '-C', clone, 'checkout', 'HEAD', '--', *sorted(set(todo.values()))], check=True)
    for s, p in todo.items():
        im = Image.open(Path(clone) / p).convert('RGBA').resize((224, 224), Image.LANCZOS); im.save(OUT / f'{s}.webp', quality=82, method=6)
    for f in OUT.glob('*.webp'):
        if f.stem not in use: print('not used any more:', f.name)
    print(len(use), 'pictures', sum(f.stat().st_size for f in OUT.glob('*.webp')) // 1024, 'KB')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
