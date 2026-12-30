#!/usr/bin/env python3
"""Lessons of the security course: tools/cyber/chNN.txt -> data/security/chNN.json and index.json.
  # chapter | one sentence
  ## lesson | one sentence | minutes | level
  @ id type x y Name          a piece on the table (add " later" after y when it enters later)
  ~ a-b a-c c~d               cables ("~" between the ids: through the air)
  = id | question | dangerous value/another     a box above the table
  * What this step says       then, for this step:
    > a b c : thing : label [copy eve]          a message on its way ("&>" at the same time as the one before)
    ! eve = words | ^ eve mark | + bank key, - bank key lies beside | : id value | & eve enters | x eve falls | [ title | line | line
  T paragraph   D what to do   W word | Hinglish   Q question | right | wrong | wrong | why   S source | address
"""
import json, pathlib, re, sys
HERE = pathlib.Path(__file__).parent; OUT = HERE.parents[1] / 'data/security'; bad = []
JS = (HERE.parents[1] / 'js/cyber/pieces.js').read_text(encoding='utf-8')
TYPES = {'person', 'attacker', *re.findall(r'^  (\w+): \(\) => ', JS[JS.index('const HOUSE'):JS.index('export const SORTS')], re.M)}
THINGS = set(re.findall(r'(?:^  |, )(\w+): \(\) => ', JS[JS.index('const THING ='):], re.M))
def lesson(cid, n, head, lines, where):
    title, line, minutes, level = [x.strip() for x in head.split('|')]; d = {'id': f'{cid}-{n}', 'title': title, 'line': line, 'minutes': int(minutes), 'level': level, 'actors': [], 'links': [], 'status': [], 'steps': [], 'text': [], 'do': [], 'words': [], 'quiz': [], 'sources': []}
    ids, boxes = set(), set(); say = lambda t: bad.append(f'{where} {d["id"]}: {t}')
    def known(*names):
        for i in names:
            if i not in ids: say(f'unknown piece "{i}"')
    for raw in lines:
        t = raw.strip(); k, _, r = t.partition(' '); r = r.strip()
        if k == '@':
            m = re.match(r'(\w+) (\w+) ([\d.]+) ([\d.]+)( later)? (.+)$', r); i, ty, x, y, late, name = m.groups(); a = {'id': i, 'type': ty, 'name': name, 'x': float(x), 'y': float(y)}; ids.add(i)
            if late: a['later'] = True
            if ty not in TYPES: say(f'unknown type {ty}')
            for b in d['actors']:
                if ((b['x'] - a['x']) ** 2 + (b['y'] - a['y']) ** 2) ** .5 < 1.35: say(f'{i} stands too near to {b["id"]}')
            if len(name) > 16: say(f'name too long: {name}')
            d['actors'].append(a)
        elif k == '~':
            for p in r.split():
                a, b = re.split('[-~]', p); known(a, b); d['links'].append([a, b, 'air'] if '~' in p else [a, b])
        elif k == '=':
            i, text, wrong = [x.strip() for x in r.split('|')]; boxes.add(i); d['status'].append({'id': i, 'text': text, 'bad': [x.strip() for x in wrong.split('/') if x.strip()]})
        elif k == '*': d['steps'].append({'say': r}); st = d['steps'][-1]
        elif k in ('>', '&>'):
            c = re.search(r'\[copy (\w+)\]$', r); r = re.sub(r'\s*\[copy \w+\]$', '', r); p = [x.strip() for x in r.split(':', 2)]; path = p[0].split(); known(*path); m = {'path': path, 'what': p[1]}
            if p[1] not in THINGS: say(f'unknown thing {p[1]}')
            if len(p) > 2 and p[2]: m['label'] = p[2]; len(p[2]) > 26 and say(f'label too long: {p[2]}')
            if c: known(c[1]); m['copy'] = c[1]
            if k == '&>': m['with'] = True
            st.setdefault('send', []).append(m)
        elif k == '!': a, _, w = r.partition('='); known(a.strip()); st.setdefault('bubble', {})[a.strip()] = w.strip(); len(w.strip()) > 46 and say(f'bubble too long: {w}')
        elif k == '^': known(*r.split()); st['mark'] = r.split()
        elif k in '+-' and k: a, th = r.split(); known(a); st.setdefault('put' if k == '+' else 'take', []).append([a, th]); th not in THINGS and say(f'unknown thing {th}')
        elif k == ':': a, _, w = r.partition(' '); a in boxes or say(f'unknown box {a}'); st.setdefault('set', {})[a] = w.strip()
        elif k == '&': known(*r.split()); st['enter'] = r.split()
        elif k == 'x': known(*r.split()); st['fall'] = r.split()
        elif k == '[': st['paper'] = [x.strip() for x in r.split('|')]
        elif k == 'T': d['text'].append(r)
        elif k == 'D': d['do'].append(r)
        elif k == 'W': d['words'].append([x.strip() for x in r.split('|')])
        elif k == 'Q': p = [x.strip() for x in r.split('|')]; len(p) == 5 or say(f'question needs 5 parts: {r[:40]}'); d['quiz'].append({'q': p[0], 'a': p[1:4], 'why': p[-1]})
        elif k == 'S': p = [x.strip() for x in r.split('|')]; p[1].startswith('https://') or say('source without https'); d['sources'].append(p)
        else: say(f'line not understood: {t[:60]}')
    words = sum(len(x.split()) for x in d['text'])
    for name, low, high in [('actors', 2, 8), ('status', 1, 3), ('steps', 4, 8), ('do', 2, 4), ('words', 2, 4), ('quiz', 2, 2), ('sources', 1, 4)]:
        if not low <= len(d[name]) <= high: say(f'{len(d[name])} {name}, wanted {low} to {high}')
    if not 60 <= words <= 170: say(f'{words} words of text')
    if any(len(s['say']) > 150 for s in d['steps']): say('a step is longer than 150 letters')
    later = {a['id'] for a in d['actors'] if a.get('later')}; entered = {i for s in d['steps'] for i in s.get('enter', [])}
    if later != entered: say(f'later {later} but entered {entered}')
    return d
def main():
    OUT.mkdir(parents=True, exist_ok=True); index = []
    for f in sorted(HERE.glob('ch*.txt')):
        parts = re.split(r'^## ', f.read_text(encoding='utf-8'), flags=re.M); title, line = [x.strip() for x in parts[0].strip()[1:].split('|')]; ch = {'id': f.stem, 'title': title, 'line': line, 'lessons': []}
        for n, p in enumerate(parts[1:], 1):
            head, _, rest = p.partition('\n'); ch['lessons'].append(lesson(f.stem, n, head, [x for x in rest.split('\n') if x.strip()], f.name))
        if len(ch['lessons']) != 5: bad.append(f'{f.name}: {len(ch["lessons"])} lessons')
        (OUT / f'{f.stem}.json').write_text(json.dumps(ch, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
        index.append({'id': f.stem, 'title': title, 'line': line, 'lessons': [{'id': x['id'], 'title': x['title'], 'line': x['line'], 'minutes': x['minutes'], 'level': x['level'], 'words': x['words']} for x in ch['lessons']]})
    (OUT / 'index.json').write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    page = HERE.parents[1] / 'cybersecurity.html'
    if page.exists(): # the list of lessons stands in the page itself, so it is there at once and search engines find it
        e = lambda t: t.replace('&', '&amp;').replace('<', '&lt;').replace('"', '&quot;'); out = ''.join(f'<details{" open" if n == 0 else ""}><summary><span>{e(c["title"])}</span><b>0/{len(c["lessons"])}</b></summary><div>' + ''.join(f'<a href="#{x["id"]}" data-id="{x["id"]}" title="{e(x["line"])}" data-w="{e(" ".join(w for w, _ in x["words"]))}">{e(x["title"])}</a>' for x in c['lessons']) + '</div></details>' for n, c in enumerate(index))
        page.write_text(re.sub(r'(<!-- lessons: start -->).*?(<!-- lessons: end -->)', lambda m: m[1] + out + m[2], page.read_text(encoding='utf-8'), flags=re.S), encoding='utf-8')
    print(len(index), 'chapters', sum(len(c['lessons']) for c in index), 'lessons', len(bad), 'problems'); [print(' ', b) for b in bad]; sys.exit(bool(bad))
main()
