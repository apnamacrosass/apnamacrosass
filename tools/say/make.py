"""Records the sentences that tools/say/collect.mjs has found.   python make.py LIST.json [part …]   or   … --show to see how signs are read
Writes audio/say/<part>-<n>.mp3 (32 kbit, constant rate, so jumping lands on the right place) and data/say/<part>.json: { v: [hash of every file], f: [[key, from, to, …] of every file] }.
A part is made again only when its sentences have changed. Voices and settings: see tools/film/speech.py (the open model Kokoro, Apache 2.0)."""
import hashlib, json, os, re, subprocess, sys
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools/film'))
from speech import RATE, clip, english, hindi
SITE = json.loads((ROOT / 'tools/site.json').read_text()); GAP, LONG, FIRST = .3, 150, 1.4
VOICE = {'en': 'af_heart', 'hi': 'hf_alpha', 'him': 'am_michael', 'es': 'ef_dora', 'fr': 'ff_siwis'}

# How signs, units and pieces of program code are read
UNIT = {'°C': 'degrees Celsius', '°F': 'degrees Fahrenheit', '°': 'degrees', '%': 'percent', 'kg': 'kilograms', 'g': 'grams', 'mg': 'milligrams', 'mm²': 'square millimetres', 'mm': 'millimetres', 'cm': 'centimetres', 'km': 'kilometres', 'm': 'metres', 'ml': 'millilitres', 'l': 'litres',
        'mA': 'milliamps', 'A': 'amps', 'kV': 'kilovolts', 'mV': 'millivolts', 'V': 'volts', 'kW': 'kilowatts', 'kWh': 'kilowatt hours', 'W': 'watts', 'Hz': 'hertz', 'kHz': 'kilohertz', 'Ω': 'ohms', 'px': 'pixels', 'ms': 'milliseconds', 'h': 'hours', 'min': 'minutes'}
ONE = {'°C': 'degree Celsius', 'kg': 'kilogram', 'g': 'gram', 'mm': 'millimetre', 'cm': 'centimetre', 'm': 'metre', 'km': 'kilometre', 'V': 'volt', 'A': 'amp', 'W': 'watt', 'Ω': 'ohm', 'mm²': 'square millimetre', '°': 'degree', 'l': 'litre', 'h': 'hour', 'ml': 'millilitre'}
WORD = {'e.g.': 'for example', 'i.e.': 'that is', 'etc.': 'and so on', ' vs ': ' versus ', 'km/h': 'kilometres per hour', 'm/s²': 'metres per second squared', 'm/s': 'metres per second', '24/7': 'day and night', '03/04/2026': 'oh three, oh four, twenty twenty-six', 'Wi-Fi': 'WiFi',
        '≤': ' is not more than ', '≥': ' is at least ', '÷': ' divided by ', '√': ' square root of ', 'π': ' pi ', '&': ' and ', '²': ' squared', '³': ' cubed', '→': ', ', '…': '.', '₹': ' rupees ', '#': ' number '}
CODE = re.compile(r'[{}\[\]<>|_`$\\]|\w\(\w*[\'"]|\w\([^)]*\)[;:.]\S|==|=>|!=|\w+\(\)|[a-z]\.[a-z]+\(|--?\w+ --|\b(?:print|round|len|range)\(|\bsudo |\bgrep |/var/')
SIGN = {'Change <= to <': 'Change the sign for less than or equal to the sign for less than', 'i % 15 === 0': 'the rule for 15', 'a single =': 'a single equals sign', 'i++': 'i plus plus', 'P2O5': 'P two O five', 'K2O': 'K two O', 'CO2': 'C O two', 'H2O': 'H two O', '18-46-0': '18, 46, 0', '<<<<<<<, ======= and >>>>>>>': 'the marker signs', 'C++': 'C plus plus', '===': ' three equals signs ', '!==': ' is not ', '==': ' two equals signs ', '!=': ' is not ', '>=': ' is at least ', '<=': ' is at most ', 'A/B': 'A B', 'N·m': 'newton metres', 'MΩ': ' megaohms', 'kΩ': ' kiloohms'}
THING = 'battery|batteries|resistor|heater|lamp|bulb|box|boxes|camera|slope|medicine|motor|breaker|plug|socket|cable|bottle|drill|bag|robot|step|supply|circuit|system|wire|fuse'
PAGE = 'The code is on the page.'
def read(t):
    for a, b in SIGN.items(): t = t.replace(a, b)
    head, colon, tail = t.partition(': ')
    if CODE.search(t):
        if colon and CODE.search(tail) and not CODE.search(head) and len(head) > 8: t = f'{head}. {PAGE}'
        elif len(re.findall(r'[(){}\[\]<>=;_"\'|$]', t)) > max(5, len(t.split())): t = PAGE
        else: t = re.sub(r'[{}\[\]<>|`$\\;]', ' ', t).replace('_', ' ')
    for a, b in WORD.items():
        if a not in '²³': t = t.replace(a, b)
    t = re.sub(r'\b1:(\d+)\b', r'1 to \1', t); t = re.sub(r'(?<=\d) ?× ?(?=\d[\d.]* ?(?:×|mm|cm|m\b))', ' by ', t).replace('×', ' times ')
    t = re.sub(r'(?<=\d) ?[−–-] ?(?=\d)', lambda m: ' minus ' if '=' in t else ' to ', t); t = re.sub(r'(?<!\w)[−-](?=\d)', 'minus ', t).replace('−', ' minus ')
    unit = lambda m: f"{m[1]} {(ONE.get(m[2]) if m[1] == '1' or m[3] else None) or UNIT[m[2]]}{m[3] or ''}"
    t = re.sub(r'(\d[\d,.]*) ?(°C|°F|°|%|mm²|kWh|kW|kV|kHz|Hz|mV|mA|mg|mm|ml|ms|min|km|kg|cm|px|Ω|[gmlAVWh])(?![\w²])( (?:' + THING + r')\b)?', unit, t).replace('²', ' squared').replace('³', ' cubed')
    t = re.sub(r'\s*=\s*', ' is ', t); t = re.sub(r'\s*\+\s*(?=\w)', ' plus ', t).replace(' / ', ', '); t = re.sub(r'(?<=[A-Za-z])/(?=[A-Za-z])', ' or ', t)
    return re.sub(r'\s+([.,?!;:])', r'\1', re.sub(r'\s+', ' ', t)).strip()

from speech import engine
# Telephone numbers are read digit by digit: 112 is "one one two"
call = lambda t: re.sub(r'(?<![\d,.])(112|\d{5,})(?![\d,]|\.\d)', lambda m: ', '.join(' '.join(m[0][i:i + 5]) for i in range(0, len(m[0]), 5)), t)
SOUNDS = {'en': lambda t: english(read(t)), 'hi': lambda t: ''.join(english(x) + ' ' if i % 2 else hindi(x).strip() + ' ' if x.strip() else x for i, x in enumerate(re.split(r'([A-Za-z][A-Za-z0-9 .&\'()-]*)', t))).strip(), 'es': lambda t: engine().tokenizer.phonemize(t, 'es'), 'fr': lambda t: engine().tokenizer.phonemize(t, 'fr-fr')}
def write(name, title, pieces):
    out = ROOT / f'audio/say/{name}.mp3'; out.parent.mkdir(parents=True, exist_ok=True); pcm = (np.clip(np.concatenate(pieces), -1, 1) * 32767).astype(np.int16).tobytes(); own = f"© {SITE['year']} {SITE['owner']}. All Rights Reserved."
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-metadata', f'title={title}', '-metadata', f"artist={SITE['owner']}", '-metadata', f'copyright={own}', str(out)], input=pcm, check=True)
    return out
def hello(rows):
    """The introduction of every page in two files: the first words (2 to 7 seconds, 7 to 30 KB), which start inside the press (js/hear.js), and the rest.
    A small first file, because Chrome begins to play only when 32 KB or the whole file are there: on a slow line that is the difference between two seconds and ten.
    data/say/hello/PAGE.json: { language: [[text, from, to, file], ...] }"""
    pages, made = {}, set()
    for page, lang, texts in rows:
        files = [[]]; t = .25                                                                                         # a short rest: the two notes of the button come first
        for text in texts:
            if len(files) == 1 and t > FIRST: files.append([]); t = .1
            s = clip(VOICE[lang], SOUNDS[lang](call(text)), 1.0); end = t + len(s) / RATE; files[-1].append(s); pages.setdefault(page, {}).setdefault(lang, []).append([text, round(t, 2), round(end, 2), len(files)]); t = end + GAP
        for n, sounds in enumerate(files, 1):
            a = [np.zeros(int((.25 if n == 1 else .1) * RATE), np.float32)]; name = f'{page}-{lang}' + (f'-{n}' if n > 1 else '')
            for s in sounds: a += [s, np.zeros(int(GAP * RATE), np.float32)]
            write(f'hello/{name}', f'{page} {lang} {n}', a); made.add(name)
    for old in (ROOT / 'audio/say/hello').glob('*.mp3'):
        if old.stem not in made: old.unlink()
    out = ROOT / 'data/say/hello'; out.mkdir(parents=True, exist_ok=True)
    for page, words in pages.items(): (out / f'{page}.json').write_text(json.dumps(words, ensure_ascii=False, separators=(',', ':')))
    size = [(ROOT / f'audio/say/hello/{n}.mp3').stat().st_size / 1024 for n in made if not n.endswith('-2')]; print('hello', len(pages), 'pages,', len(made), 'files, first words', round(min(size)), 'to', round(max(size)), 'KB', flush=True)
def record(part, rows):
    want = hashlib.sha1(json.dumps(rows, ensure_ascii=False).encode()).hexdigest()[:12]; index = ROOT / f'data/say/{part}.json'; mark = Path(os.environ['CLIPS']).parent / f'say/{part}.txt'
    if index.exists() and mark.exists() and mark.read_text() == want: print(part, 'is up to date'); return
    files, now, t = [], None, 0
    for k, lang, text, *who in rows:
        a = clip(VOICE[who[0] if who else lang], SOUNDS[lang](call(text)), 1.0)
        if now is None or (t + len(a) / RATE > LONG and not part.startswith('market')) or (t > 25 and re.match(r'Lesson \d+\.$', text)): now = {'a': [np.zeros(int(.1 * RATE), np.float32)], 'i': []}; files.append(now); t = .1
        now['i'] += [k, round(t, 2), round(t + len(a) / RATE, 2)]; now['a'] += [a, np.zeros(int(GAP * RATE), np.float32)]; t += len(a) / RATE + GAP
    for d in ('audio/say', 'data/say'): (ROOT / d).mkdir(parents=True, exist_ok=True)
    for old in (ROOT / 'audio/say').glob(f'{part}-*.mp3'):
        if re.fullmatch(re.escape(part) + r'-\d+\.mp3', old.name): old.unlink()
    marks = [hashlib.sha1(write(f'{part}-{n}', f'{part} {n}', f['a']).read_bytes()).hexdigest()[:6] for n, f in enumerate(files, 1)]
    index.write_text(json.dumps({'v': marks, 'f': [f['i'] for f in files]}, separators=(',', ':'))); mark.parent.mkdir(parents=True, exist_ok=True); mark.write_text(want)
    print(part, len(rows), 'sentences', len(files), 'files', round(sum(f['i'][-1] for f in files) / 60, 1), 'min', flush=True)

if __name__ == '__main__':
    lists = json.loads(Path(sys.argv[1]).read_text()); names = [a for a in sys.argv[2:] if not a.startswith('--')] or list(lists)
    if '--show' in sys.argv:
        for p in names:
            for _, lang, text, *_ in [] if p == 'hello' else lists[p]:
                if lang == 'en' and read(text) != text: print(f'{text}\n    {read(text)}')
    else:
        for p in names: hello(lists[p]) if p == 'hello' else record(p, lists[p])
