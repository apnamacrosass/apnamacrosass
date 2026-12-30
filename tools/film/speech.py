"""Speech for the lesson films, made on our own computer with the open voice model Kokoro (Apache 2.0).
Needs: pip install kokoro-onnx misaki spacy fugashi unidic-lite soundfile, and kokoro-v1.0.onnx + voices-v1.0.bin
from https://github.com/thewh1teagle/kokoro-onnx/releases (set KOKORO to their folder)."""
import hashlib, os, re, sys
from pathlib import Path
import numpy as np
RATE = 24000
HOME, CACHE = Path(os.environ['KOKORO']), Path(os.environ['CLIPS'])

# ---------------------------------------------------------------- Japanese: from the romaji line of the lesson, so the voice says exactly what is written there
VOW = {'a': 'a', 'i': 'i', 'u': 'ɯ', 'e': 'e', 'o': 'o'}
ROW = {'': '', 'k': 'k', 'g': 'ɡ', 's': 's', 'z': 'z', 't': 't', 'd': 'd', 'n': 'n', 'h': 'h', 'b': 'b', 'p': 'p', 'm': 'm', 'y': 'j', 'r': 'ɾ', 'w': 'β', 'f': 'ɸ', 'v': 'v'}
MORA = {'shi': 'ɕi', 'chi': 'ʨi', 'tsu': 'ʦɨ', 'fu': 'ɸɯ', 'ji': 'ʥi', 'su': 'sɨ', 'zu': 'zɨ', 'ki': 'kʲi', 'gi': 'ɡʲi', 'ni': 'ɲi', 'hi': 'çi', 'bi': 'bʲi', 'pi': 'pʲi', 'mi': 'mʲi', 'ri': 'ɾʲi', 'she': 'ɕe', 'che': 'ʨe', 'je': 'ʥe', 'ti': 'tʲi', 'di': 'dʲi', 'za': 'ʣa', 'ze': 'ʣe', 'zo': 'ʣo'}
for c, p in {'sh': 'ɕ', 'ch': 'ʨ', 'j': 'ʥ', 'ky': 'kʲ', 'gy': 'ɡʲ', 'ny': 'ɲ', 'hy': 'ç', 'by': 'bʲ', 'py': 'pʲ', 'my': 'mʲ', 'ry': 'ɾʲ', 'ts': 'ʦ', 'dy': 'dʲ', 'ty': 'tʲ'}.items():
    for v in 'auoe': MORA.setdefault(c + v, p + ('ɨ' if v == 'u' else VOW[v]))
for c, p in ROW.items():
    for v in VOW: MORA.setdefault(c + v, p + VOW[v])
LONG = dict(zip('āīūēōâîûêô', 'aiueoaiueo'))
STOP = 'bcdfghjkmpqrstvwyz'
def japanese(romaji):
    out, s, i = '', re.sub(r'\bn4\b', 'enu yon', romaji.lower().replace('’', "'")), 0
    while i < len(s):
        c = s[i]
        if c in LONG: out += VOW[LONG[c]] + 'ː'; i += 1; continue
        if c == 'n' and (i + 1 == len(s) or s[i + 1] not in 'aiueoyāūōēī'):
            n = s[i + 1:i + 2]; out += 'm' if n in ('b', 'p', 'm') else 'ŋ' if n in ('k', 'g') else 'n' if n in ('t', 'd', 'n', 'z', 'r', 's', 'c', 'j') and n else 'ɴ'; i += 2 if n == "'" else 1; continue
        if c in STOP and (s[i + 1:i + 2] == c or s[i:i + 2] == 'tc'): out += 'ʔ'; i += 1; continue
        for n in (3, 2, 1):
            m = ''.join(LONG.get(x, x) for x in s[i:i + n])
            if len(m) == n and m in MORA and s[i].isalpha():
                out += MORA[m] + ('ː' if s[i + n - 1] in LONG else ''); i += n
                if s[i - 1] in 'aiueo' and s[i:i + 1] == s[i - 1]: out += 'ː'; i += 1   # aa, ii, uu …
                elif s[i - 1] == 'e' and s[i:i + 1] == 'i' and s[i + 1:i + 2] not in tuple('aiueo'): out += 'ː'; i += 1   # sensei
                break
        else:
            out += {'、': ',', '。': '.', '？': '?', '！': '!'}.get(c, c if c in ' ,.?!' else ''); i += 1
    return out
KANA = {}
def kana(text):
    """Letters of a lesson about writing: か → ka."""
    if not KANA:
        from misaki.cutlet import HEPBURN
        KANA.update({k: v for k, v in HEPBURN.items()})
    import jaconv
    s, out = jaconv.kata2hira(text), ''
    for i, ch in enumerate(s):
        if ch in 'ゃゅょぁぃぅぇぉ' and out: base = out[:-1]; out = (base if base.endswith(('ɕ', 'ʨ', 'ʥ', 'ʲ', 'ɲ', 'ç')) else base) + {'ゃ': 'a', 'ゅ': 'ɯ', 'ょ': 'o', 'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'ɯ', 'ぇ': 'e', 'ぉ': 'o'}[ch]
        elif ch == 'っ': out += 'ʔ'
        elif ch == 'ー': out += 'ː'
        elif ch == 'ん': out += 'ɴ'
        else: out += KANA.get(ch, '')
    return out

# ---------------------------------------------------------------- the engine
_k = _en = None
def engine():
    global _k
    if _k is None:
        import onnxruntime as rt
        from kokoro_onnx import Kokoro
        o = rt.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('THREADS', 2)); o.inter_op_num_threads = 1
        _k = Kokoro.from_session(rt.InferenceSession(str(HOME / 'kokoro-v1.0.onnx'), o, providers=['CPUExecutionProvider']), str(HOME / 'voices-v1.0.bin'))
    return _k
def hindi(text): return engine().tokenizer.phonemize(text, 'hi')
def english(text):
    global _en
    if _en is None:
        from misaki import en
        class Fall:   # words that are not in the dictionary, mostly names
            def __call__(self, token): return engine().tokenizer.phonemize(token.text, 'en-us'), 3
        _en = en.G2P(trf=False, british=False, fallback=Fall())
    text = re.sub(r'(\d):(\d\d)', r'\1 \2', text).replace('₹', ' rupees '); p = _en(text)[0]
    if '❓' in p: print('  unknown sound in:', text, p, file=sys.stderr)
    return p.replace('❓', '')

def level(a):
    """The same loudness for every voice, no click at the start or the end."""
    if not len(a): return a
    f = np.sqrt(np.convolve(a ** 2, np.ones(480) / 480, 'same')); loud = f[f > f.max() * .15]; a = a * (.105 / max(1e-4, float(np.sqrt(np.mean(loud ** 2)))))
    top = np.abs(a).max(); a = np.tanh(a * 1.1) / np.tanh(1.1) if top > .9 else a; n = min(240, len(a) // 4); ramp = np.linspace(0, 1, n); a[:n] *= ramp; a[-n:] *= ramp[::-1]; return a
def clip(voice, phonemes, speed=1.0):
    key = hashlib.sha1(f'{voice}|{phonemes}|{speed}'.encode()).hexdigest()[:20]; f = CACHE / f'{key}.npy'
    if f.exists(): return np.load(f).astype(np.float32) / 32767
    parts, rest = [], phonemes.strip()
    while rest:   # the model takes about 500 sounds at once: cut at the end of a sentence
        cut = len(rest) if len(rest) < 420 else max(rest.rfind('. ', 0, 420), rest.rfind('। ', 0, 420), rest.rfind(', ', 0, 420)) + 1 or 420
        parts.append(rest[:cut]); rest = rest[cut:].strip()
    out = []
    for p in parts: a, _ = engine().create(p, voice=voice, speed=speed, is_phonemes=True, trim=True); out += [np.asarray(a, np.float32).reshape(-1), np.zeros(int(.25 * RATE), np.float32)]
    a = level(np.concatenate(out[:-1])); f.parent.mkdir(parents=True, exist_ok=True); np.save(f, (np.clip(a, -1, 1) * 32767).astype(np.int16)); return a
