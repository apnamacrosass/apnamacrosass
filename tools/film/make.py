"""Sound track and time table of the lesson films.   python make.py en|ja FIRST LAST   then   python make.py join
Every film: title, the rule, eight sentences (hear it, meaning, slowly, your turn), the typical mistake, two questions, what comes next.
Writes audio/<lang>/NNN.mp3 (32 kbit, constant rate, so jumping lands on the right place) and data/film/<lang>.json with the times."""
import hashlib, json, os, re, subprocess, sys
from pathlib import Path
import numpy as np
from speech import RATE, clip, hindi, english, japanese, kana
ROOT = Path(__file__).resolve().parents[2]; WORK = Path(os.environ['CLIPS']).parent / 'times'
SITE = json.loads((ROOT / 'tools/site.json').read_text())
load = lambda l: ([x for i in range(1, 11) for x in json.loads((ROOT / f'data/lang/{l}-{i}.json').read_text())], [t for u in json.loads((ROOT / f'data/lang/{l}.json').read_text())['units'] for t in u['l']])
bare = lambda t: t.replace('*', '')

def bell(notes, gap=.13, loud=.1):
    """A short sound like a small marimba."""
    out = np.zeros(int(RATE * (gap * len(notes) + .9)), np.float32)
    for i, f in enumerate(notes):
        t = np.arange(int(RATE * .85)) / RATE; tone = (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 18)) * np.exp(-t * 6.5) * np.minimum(1, t * 400)
        at = int(i * gap * RATE); out[at:at + len(tone)] += loud * tone.astype(np.float32)
    return out
START, RIGHT, WRONG, TICK, TURN = bell([523, 659, 784]), bell([784, 1047], .1, .08), bell([196, 185], .16, .12), bell([1319], 0, .035), bell([659], 0, .05)

class Film:
    def __init__(self): self.t, self.parts = 0.0, []
    def put(self, a, at=None): self.parts.append((self.t if at is None else at, a))
    def say(self, voice, sounds, speed=1.0):
        a = clip(voice, sounds, speed); s = self.t; self.put(a); self.t = s + len(a) / RATE; return [round(s, 2), round(self.t, 2)]
    def rest(self, s): self.t += s
    def save(self, path, title):
        a = np.zeros(int((self.t + .4) * RATE), np.float32)
        for at, p in self.parts: i = int(at * RATE); p = p[:len(a) - i]; a[i:i + len(p)] += p
        path.parent.mkdir(parents=True, exist_ok=True); own = f"© {SITE['year']} {SITE['owner']}. All Rights Reserved."
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-metadata', f'title={title}', '-metadata', f"artist={SITE['owner']}", '-metadata', f'copyright={own}', str(path)], input=(np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes(), check=True)
        return round(len(a) / RATE, 1), hashlib.sha1(path.read_bytes()).hexdigest()[:6]

# ---------------------------------------------------------------- English, explained in Hindi
TEACHER, HER, HIM, HIS = 'hf_alpha', 'af_heart', 'am_michael', 'hm_omega'
LEAD = ['आज की बात।', 'सबसे पहले एक छोटी सी बात।', 'ध्यान से सुनिए।', 'पहले यह समझ लीजिए।', 'यह याद रखिए।']
GO = ['अब सुनिए, समझिए, और मेरे साथ बोलिए।', 'चलिए, अब आठ वाक्य बोलते हैं।', 'अब आपकी बारी है। सुनिए और बोलिए।', 'सुनिए, फिर ज़ोर से दोहराइए।']
SLIP = ['एक आम ग़लती। ऐसा मत कहिए।', 'यह ग़लती बहुत लोग करते हैं।', 'यहाँ ध्यान दीजिए। यह ग़लत है।']
ASK = ['अब एक सवाल। खाली जगह में क्या आएगा?', 'देखते हैं कितना याद है। खाली जगह में क्या आएगा?']; ASK2 = ['और यहाँ?', 'अब यह वाला।', 'एक और सवाल।']
DONE = ['शाबाश!', 'बहुत बढ़िया!', 'बहुत अच्छे!']
WELCOME = 'नमस्ते! सौ छोटे वीडियो में हम रोज़ की अंग्रेज़ी सीखेंगे। पहले सुनिए, फिर मतलब समझिए, और फिर ज़ोर से बोलिए।'
def mixed(note):
    """The explanation: Hindi, and the English words between { } with English sounds, all in one voice. Also says where each English piece begins."""
    out, at = '', []
    for i, p in enumerate(re.split(r'\{([^}]*)\}', note)):
        if i % 2: at.append(len(out)); out += english(p) + ' '
        elif p.strip(): p = re.sub(r"[-'\"“”‘’()]", ' ', p).replace('=', ', मतलब '); s = hindi(p).strip(); out += s + (' ' if s and s[-1] not in ' ' else '')
        elif p: out += p
    return re.sub(r'\s+([.,?!])', r'\1', out), at
def woman(row, i):
    r = row[2].lower()
    if re.search(r'(ti|gayi|rahi|chuki|payi| ki| nayi) hoon|(un|oon)gi\b|\bmain\b.*\bthi\b', r): return True
    if re.search(r'(ta|gaya|raha|chuka| ka|naya) hoon|(un|oon)ga\b|\bmain\b.*\btha\b', r): return False
    return i % 2 == 0
def film_en(n, L, T):
    f, l, t, d = Film(), L[n - 1], T[n - 1], {}; f.put(START, .1); f.t = .9
    d['t'] = f.say(HER, english(t[0] + '.'), .95); f.rest(.25); d['t'] += f.say(TEACHER, hindi(f'पाठ {n}। {t[1]}।')); f.rest(.5)
    if n == 1: d['w'] = f.say(TEACHER, hindi(WELCOME)); f.rest(.4)
    s, at = mixed(l['n'][0]); f.say(TEACHER, hindi(LEAD[n % 5])); f.rest(.25); a, b = f.say(TEACHER, s, .96); d['r'] = [a, b, [round(a + (b - a) * x / max(1, len(s)), 2) for x in at]]; f.rest(.5)
    d['g'] = f.say(TEACHER, hindi(GO[n % 4])); f.rest(.45); d['s'] = []; first = []
    for i, r in enumerate(l['s']):
        w = woman(r, i); v = HER if w else HIM; p = english(bare(r[0])); first.append((v, p)); a = f.say(v, p); f.rest(.35); b = f.say(TEACHER if w else HIS, hindi(r[1])); f.rest(.35); c = f.say(v, p, .78)
        f.put(TURN, f.t + .12); f.t += max(1.5, (c[1] - c[0]) * 1.1 + .5); d['s'].append([*a, *b, *c, round(f.t, 2), int(w)]); f.rest(.2)
    m = f.say(TEACHER, hindi(SLIP[n % 3])); f.rest(.25); f.put(WRONG, f.t - .1); a = f.say(HIM, english(l['x'][0])); f.rest(.45); f.say(TEACHER, hindi('सही है,')); f.rest(.1); b = f.say(HER, english(l['x'][1])); f.put(RIGHT); d['m'] = [m[0], *a, *b]; f.rest(.8)
    d['q'] = quiz(f, l['g'], first, lambda k: f.say(TEACHER, hindi(ASK[n % 2] if k == 0 else ASK2[n % 3])))
    d['z'] = f.say(TEACHER, hindi(DONE[n % 3])); f.put(START, f.t - .2); f.rest(.3); f.say(TEACHER, hindi(f'अगले वीडियो में सीखेंगे, {T[n][1]}।' if n < len(T) else 'आपने सारे सौ वीडियो पूरे कर लिए। अब हर रोज़ बोलते रहिए।')); f.rest(.6); return f, d
def quiz(f, gaps, first, ask):
    out = []
    for k, g in enumerate(gaps[:2]):
        s = f.t; ask(k); f.rest(.2); c = f.t
        for i in range(5): f.put(TICK, f.t); f.rest(1)
        f.put(RIGHT, f.t); f.rest(.25); a = f.say(*first[g[0]]); f.rest(.9); out.append([round(s, 2), round(c, 2), a[0], a[1], round(f.t, 2)])
    return out

# ---------------------------------------------------------------- Japanese, explained in English
MISS, SHE, HE, SHORT = 'af_heart', 'jf_alpha', 'jm_kumo', 'jf_tebukuro'
JLEAD = ['Here is the idea.', 'First, one small rule.', 'Listen closely.', 'Remember this.', 'This is what matters today.']
JGO = ['Now listen, understand, and say it with me.', 'Now eight sentences. Listen, then say them aloud.', 'Your turn now. Listen and repeat.', 'Listen first, then say it out loud.']
JSLIP = ['A typical mistake. Do not say this.', 'Many learners say this, but it is wrong.', 'Be careful here. This is wrong.']
JASK = ['One question. What belongs in the gap?', 'Let us see what you remember. What belongs in the gap?']; JASK2 = ['And here?', 'Now this one.', 'One more.']
JDONE = ['Well done!', 'Very good!', 'Great work!']
JWELCOME = 'Hello, and welcome! In one hundred short videos we learn the Japanese of every day. First listen, then understand, then say it aloud.'
HINDI = {5: {'raat': 'रात'}, 7: {'patta': 'पत्ता'}, 11: {'ji': 'जी'}, 12: {'hai': 'है'}, 15: {'ka': 'का', 'ke': 'के', 'ki': 'की'}, 17: {'saadhe': 'साढ़े'}, 19: {'somvaar': 'सोमवार'}, 20: {'bhi': 'भी'}, 21: {'main school jaata hoon': 'मैं स्कूल जाता हूँ'}, 24: {'gaya': 'गया', 'gayi': 'गई', 'gaye': 'गए'}, 27: {'mein': 'में', 'par': 'पर', 'se': 'से'}, 28: {'somvaar ko': 'सोमवार को', 'ko': 'को'}, 29: {'se': 'से', 'tak': 'तक'}}
SOUND = 'ko-o-hi-i|kyo-o|shi|chi|tsu|kya|ka|ki|hu|fu|ha|wa|ya|yu|yo|ji|zu|ti'
def jcut(note, n):
    note = re.sub(r'[\u3400-\u9fff々]+\[([^\]]*)\]', r'\1', note); words = HINDI.get(n, {})
    pick = '|'.join([r'[\u3040-\u30ff]+', *(rf'\b{re.escape(w)}\b' for w in sorted(words, key=len, reverse=True)), *([rf'\b(?:{SOUND})\b', r'(?<=\()n(?=\))', r'(?<=is )n\b', r'(?<=\()so(?=\))', r'a i u e o'] if n < 13 else []), r'(?<=read )[eo]\b'])
    return re.split(f'({pick})', note), words
def jpieces(note, n):
    parts, words = jcut(note, n); return [bool(re.match(r'[\u3040-\u30ff]', p)) for i, p in enumerate(parts) if i % 2 and p not in words]
def jnote(note, n):
    """English with Japanese words in it. Lone は and へ are read wa and e once they are small words."""
    parts, words = jcut(note, n); out, at = '', []
    for i, p in enumerate(parts):
        if i % 2 == 0: p = re.sub(r'[()“”/]', ' ', p).replace('…', ' ').replace('…', ''); out += (english(p) if re.search(r'[A-Za-z0-9]', p) else re.sub(r'[^ .,;:?!]', '', p)) + (' ' if p.endswith(' ') else ''); continue
        if p in words: out += hindi(words[p]).strip(); continue
        at.append(len(out)); out += {'は': 'ha' if n < 4 else 'βa', 'へ': 'he' if n < 5 else 'e', 'を': 'o'}.get(p) or (kana(p) if re.match(r'[\u3040-\u30ff]', p) else 'ɴ' if p == 'n' else japanese(p.replace('-', '')) if p != 'a i u e o' else 'a, i, ɯ, e, o')
        out += ' '
    return re.sub(r'\s+', ' ', re.sub(r'\s+([.,;:?!])', r'\1', out)).strip(), at
def film_ja(n, L, T):
    f, l, t, d = Film(), L[n - 1], T[n - 1], {}; f.put(START, .1); f.t = .9
    d['t'] = f.say(SHE, japanese(t[2]) + '.', .95); f.rest(.25); d['t'] += f.say(MISS, english(f'Lesson {n}. ') + ' ' + jnote(t[0] + '.', 50)[0]); f.rest(.5)
    if n == 1: d['w'] = f.say(MISS, english(JWELCOME)); f.rest(.4)
    s, at = jnote(l['n'], n); f.say(MISS, english(JLEAD[n % 5])); f.rest(.25); a, b = f.say(MISS, s, .95); d['r'] = [a, b, [round(a + (b - a) * x / max(1, len(s)), 2) for x in at]]; f.rest(.5)
    if l.get('k'):
        f.say(MISS, english('Now the letters. Listen, and say each one.')); f.rest(.4); d['k'] = []
        for row in l['k']: d['k'].append([f.say(SHORT, kana(k[0]) + '.', .8) + [f.rest(.55)] for k in row]); f.rest(.35)
        d['k'] = [[c[:2] for c in row] for row in d['k']]
    d['g'] = f.say(MISS, english('Now eight words. Listen, then say them aloud.' if l.get('k') else JGO[n % 4])); f.rest(.45); d['s'] = []; first = []
    for i, r in enumerate(l['s']):
        p = japanese(r[1]); tiny = len(p.replace(' ', '')) < 12; w = tiny or i % 2 == 0; v = SHORT if tiny else SHE if w else HE; first.append((v, p)); a = f.say(v, p, .95); f.rest(.35); b = f.say(MISS, english(r[3])); f.rest(.35); c = f.say(v, p, .74)
        f.put(TURN, f.t + .12); f.t += max(1.5, (c[1] - c[0]) * 1.05 + .5); d['s'].append([*a, *b, *c, round(f.t, 2), int(w)]); f.rest(.2)
    if l.get('x'): m = f.say(MISS, english(JSLIP[n % 3])); f.rest(.25); f.put(WRONG, f.t - .1); a = f.say(HE, japanese(l['x'][0][1])); f.rest(.45); f.say(MISS, english('Say this.')); f.rest(.2); b = f.say(SHE, japanese(l['x'][1][1])); f.put(RIGHT); d['m'] = [m[0], *a, *b]; f.rest(.8)
    if l.get('g'): d['q'] = quiz(f, l['g'], first, lambda k: f.say(MISS, english(JASK[n % 2] if k == 0 else JASK2[n % 3])))
    d['z'] = f.say(MISS, english(JDONE[n % 3])); f.put(START, f.t - .2); f.rest(.3); f.say(MISS, english('In the next video:') + ' ' + jnote(T[n][0] + '.', 50)[0] if n < len(T) else english('You have finished all one hundred videos. Keep speaking a little every day.')); f.rest(.6); return f, d

def word_files():
    """Single words for the cards of the typing practice: one sound file per unit, and where each word lies in it."""
    lessons = load('en')[0]; out = []
    for u in range(10):
        f, at, words = Film(), {}, {}; f.t = .15
        for l in lessons[u * 10:u * 10 + 10]:
            for s in l['s']:
                for w in s[0].replace('*', '').split(' '):
                    w = re.sub(r"^[^\w]+|[^\w]+$", '', w); key = re.sub(r"[^a-z0-9']", '', w.lower()); words.setdefault(key, w if w == 'I' or not w[:1].isupper() else w)
        words.pop('', None)
        for key, w in sorted(words.items()): at[key] = f.say(HER, english(w), .92); f.rest(.22)
        size, name = f.save(ROOT / f'audio/en/words-{u + 1}.mp3', f'English words of unit {u + 1}'); out.append([name, at]); print('words', u + 1, len(at), size, 's', flush=True)
    (WORK / 'words.json').write_text(json.dumps(out, separators=(',', ':')))

def join():
    """One file for the page: times of all films, their pictures and covers. For Japanese only the pieces written in kana or kanji light up in the rule."""
    for lang in ('en', 'ja'):
        L = load(lang)[0]; pics = json.loads((WORK / f'{lang}-pictures.json').read_text()); films = []
        for n in range(1, 101):
            p = WORK / lang / f'{n:03}.json'
            if not p.exists(): print(lang, n, 'is missing'); continue
            f = json.loads(p.read_text()); f['p'] = pics['p'][n - 1]
            if lang == 'ja':
                kinds = jpieces(L[n - 1]['n'], n); assert len(kinds) == len(f['r'][2]), (n, len(kinds), len(f['r'][2])); f['r'][2] = [t for t, k in zip(f['r'][2], kinds) if k]
                shown = len(re.findall(r'[\u3040-\u30ff\u3400-\u9fff々ー]+(?:\[[^\]]*\][\u3040-\u30ff]*)*', L[n - 1]['n']))
                if shown != len(f['r'][2]): print('ja', n, 'pieces on the board', shown, 'spoken', len(f['r'][2]))
            films.append(f)
        out = {'films': films, 'covers': pics['covers'], 'cast': pics['cast']}; words = WORK / 'words.json'
        if lang == 'en' and words.exists(): out['words'] = json.loads(words.read_text())
        file = ROOT / f'data/film/{lang}.json'; file.parent.mkdir(parents=True, exist_ok=True); file.write_text(json.dumps(out, separators=(',', ':')) + '\n')
        print(lang, len(films), 'films', round(sum(x['d'] for x in films) / 3600, 2), 'hours', file.stat().st_size, 'bytes')

def main():
    if sys.argv[1] == 'join': join(); return
    if sys.argv[1] == 'words': word_files(); return
    lang, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); L, T = load(lang); (WORK / lang).mkdir(parents=True, exist_ok=True)
    for n in range(a, b + 1):
        f, d = (film_en if lang == 'en' else film_ja)(n, L, T); d['d'], d['v'] = f.save(ROOT / f'audio/{lang}/{n:03}.mp3', f'{"English" if lang == "en" else "Japanese"} lesson {n}: {T[n - 1][0]}')
        (WORK / lang / f'{n:03}.json').write_text(json.dumps(d, separators=(',', ':'))); print(lang, n, d['d'], 's', flush=True)
if __name__ == '__main__': main()
