#!/usr/bin/env python3
"""Writes data/life/needs.json: what a person needs in a day, in four official tables, for every age from one year.

Usage: python3 tools/life/needs.py FOLDER   with these copies of the official tables in FOLDER:
  i3.csv   ICMR-NIN 2020, brief note tables 3 and 4 and short report page 14 (children)
  e1.json  EFSA, DRV Finder, unchanged values
  d1.json  Dietary Reference Intakes, summary tables of the US and Canadian academies
  s3.csv   the same tables after the 2019 report on sodium and potassium
Only values that were found in two copies, or in the official data itself, are written here by hand.
Ages are whole years: from is included, to is not."""
import csv, json, pathlib, sys

END = 200
UNITS_G = {'potassium': 1000, 'sodium': 1000}
EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS NO LI CH GB'.split()

def main(folder):
    f = pathlib.Path(folder)
    dri = json.loads((f / 'd1.json').read_text())['tables']
    out = {}
    def add(table, nutrient, who, a, b, v, kind, **more):
        rows = table.setdefault(nutrient, [])
        rows.append({'who': who, 'from': a, 'to': b, 'v': v, 'as': kind, **{k: x for k, x in more.items() if x is not None}})

    # upper limits by age, from the American table, shown with every set
    AGES = {'1-3 y': (1, 4), '4-8 y': (4, 9), '9-13 y': (9, 14), '14-18 y': (14, 19), '19-30 y': (19, 31), '31-50 y': (31, 51), '51-70 y': (51, 71), '> 70 y': (71, END)}
    KEY = {'vitamin_a': 'a', 'vitamin_c': 'c', 'vitamin_d': 'd', 'vitamin_e': 'e', 'vitamin_k': 'k', 'folate': 'folate', 'vitamin_b12': 'b12', 'calcium': 'calcium', 'iron': 'iron', 'magnesium': 'magnesium', 'zinc': 'zinc',
           'total_fiber': 'fibre', 'linoleic_acid': 'omega6', 'alpha_linolenic_acid': 'omega3', 'protein': 'protein', 'carbohydrate': 'carbs'}
    def rows(name): return [(r.get('life_stage_group') or r.get('group'), AGES.get(r['life_stage'].replace('–', '-')) or AGES.get(r['life_stage'] + ' y'), r.get('values') or r) for r in dri[name]['rows']]
    top = {}
    for name in ('upper_limits_vitamins', 'upper_limits_elements'):
        for group, age, v in rows(name):
            if group not in ('Children', 'Females') or not age: continue
            for k, n in KEY.items():
                if isinstance(v.get(k), dict) and v[k].get('value') is not None: top.setdefault(n, {})[age] = v[k]['value']

    # 1. India
    I = {}
    name = {'calcium_mg': 'calcium', 'magnesium_mg': 'magnesium', 'iron_mg': 'iron', 'zinc_mg': 'zinc', 'folate_ug': 'folate', 'vitamin_b12_ug': 'b12', 'vitamin_c_mg': 'c', 'vitamin_a_ug': 'a', 'vitamin_d_ug': 'd'}
    data = [r for r in csv.reader((f / 'i3.csv').open(encoding='utf-8')) if r and not r[0].startswith('#')]
    for r in data[1:]:
        r = dict(zip(data[0], r)); n = name.get(r['nutrient_id'])
        if n: add(I, n, r['sex_basis'][0], int(r['age_from']), END if int(r['age_to']) > 100 else int(r['age_to']), float(r['amount']), 'RDA')
    for n, preg, breast in (('calcium', 1000, 1200), ('magnesium', 440, 400), ('iron', 27, 23), ('zinc', 14.5, 14.1), ('folate', 570, 330), ('b12', 2.45, 3.2), ('c', 80, 115), ('a', 900, 950), ('d', 15, 15)):
        add(I, n, 'f', 18, 60, preg, 'RDA', now='pregnant'); add(I, n, 'f', 18, 60, breast, 'RDA', now='breastfeeding')
    add(I, 'protein', 'all', 18, END, .83, 'RDA', per='kg')
    add(I, 'protein', 'f', 18, 60, .83, 'RDA', per='kg', now='pregnant', plus=[9.5, 22]); add(I, 'protein', 'f', 18, 60, .83, 'RDA', per='kg', now='breastfeeding', plus=[13, 17])

    # 2. European Union
    E = {}
    en = {'Calcium': 'calcium', 'Iron': 'iron', 'Magnesium': 'magnesium', 'Potassium': 'potassium', 'Sodium': 'sodium', 'Zinc': 'zinc', 'Cobalamin (vitamin B12)': 'b12', 'Folate': 'folate', 'Vitamin A': 'a', 'Vitamin C': 'c', 'Vitamin D': 'd',
          'Vitamin E': 'e', 'Vitamin K as phylloquinone': 'k', 'Dietary Fibre': 'fibre', 'Protein': 'protein', 'Total carbohydrates': 'carbs', 'Total fat': 'fat'}
    adult = {}
    for r in json.loads((f / 'e1.json').read_text())['rows']:
        n = en.get(r['Name']); pop = r['Target population']
        if not n or pop == 'Infants' or r['Age Unit'] != 'y': continue
        kind, v = next(((k, r[c]) for c, k in (('PRIs', 'PRI'), ('AIs', 'AI'), ('SSI', 'limit'), ('RI', 'range')) if r.get(c) not in ('', 'NA', 'NA.', None)), (None, None))
        if kind is None: continue
        sex = r['Sex']; now = {'Pregnant women': 'pregnant', 'Lactating women': 'breastfeeding'}.get(pop)
        a, b = int(r['From Age']), min(END, int(r['To Age']) + 1)
        if now: a, b = max(a, 18), 60
        if n == 'zinc' and 'LPI' in sex:
            if '600' not in sex: continue
            sex = sex.split()[0]; adult[sex] = float(v)
        who = {'Male': 'm', 'Female': 'f'}.get(sex, 'f' if now else 'all')
        more = {'now': now}
        if n == 'iron' and pop == 'Adults' and who == 'f': a, b = (18, 51) if float(v) == 16 else (51, END)
        if isinstance(v, str) and v.startswith('(+)'):
            plus = float(v[3:])
            if n == 'zinc': v = round(adult['Female'] + plus, 1)
            else:
                old = next((x for x in E.get(n, []) if x.get('now') == now), None)
                if old: old['plus'] = sorted(old['plus'] + [plus]); continue
                v, more['plus'] = .83, [plus]
        if kind == 'range': lo, hi = (float(x) for x in str(v).split('–')); v = [lo, hi]; more['per'] = 'energy'
        else:
            v = float(v)
            if r[{'PRI': 'PRIs', 'AI': 'AIs', 'limit': 'SSI'}[kind] + ' Unit'].startswith('g/day') and n == 'sodium': v *= 1000
            if n == 'protein': more['per'] = 'kg'
            if n == 'fat' and kind == 'AI': continue
        if n == 'protein' and a == b - 1 and any(x['who'] == who and x['from'] == a and not x.get('now') for x in E.get(n, [])): continue   # the first of two rows for one year
        add(E, n, who, a, b, v, kind, **more)

    # 3. United States and Canada
    U = {}
    now_of = {'Pregnancy': 'pregnant', 'Lactation': 'breastfeeding'}
    for t in ('vitamins_rda_ai', 'elements_rda_ai', 'total_water_and_macronutrients'):
        for group, age, v in rows(t):
            if group == 'Infants' or not age: continue
            for k, n in KEY.items():
                cell = v.get(k)
                if not isinstance(cell, dict) or cell.get('value') is None or n in ('protein', 'carbs'): continue
                who = {'Children': 'all', 'Males': 'm'}.get(group, 'f')
                add(U, n, who, age[0], age[1], float(cell['value']), 'AI' if cell.get('basis') == 'AI' else 'RDA', now=now_of.get(group))
    data = [r for r in csv.reader((f / 's3.csv').open(encoding='utf-8')) if r and not r[0].startswith('#')]
    for r in data[1:]:
        r = dict(zip(data[0], r))
        if r['nutrient_id'] == 'potassium_mg': add(U, 'potassium', r['sex_basis'][0], int(r['age_from']), END if int(r['age_to']) > 100 else int(r['age_to']), float(r['amount']), 'AI')
    add(U, 'potassium', 'f', 19, 51, 2900, 'AI', now='pregnant'); add(U, 'potassium', 'f', 19, 51, 2800, 'AI', now='breastfeeding')
    for a, b, v in ((1, 4, 1200), (4, 9, 1500), (9, 14, 1800), (14, END, 2300)): add(U, 'sodium', 'all', a, b, v, 'limit')
    add(U, 'protein', 'all', 19, END, .8, 'RDA', per='kg')
    for n, kids, teens, grown in (('fat', [30, 40], [25, 35], [20, 35]), ('carbs', [45, 65], [45, 65], [45, 65])):
        for (a, b), v in zip(((1, 4), (4, 19), (19, END)), (kids, teens, grown)): add(U, n, 'all', a, b, v, 'range', per='energy')

    # 4. World Health Organization
    W = {}
    for a, b, v in ((2, 6, 15), (6, 10, 21), (10, END, 25)): add(W, 'fibre', 'all', a, b, v, 'least')
    add(W, 'sugar', 'all', 2, END, 10, 'limit', per='energy', better=5)
    add(W, 'sat', 'all', 2, END, 10, 'limit', per='energy')
    add(W, 'fat', 'all', 18, END, 30, 'limit', per='energy')
    add(W, 'sodium', 'all', 16, END, 2000, 'limit'); add(W, 'potassium', 'all', 16, END, 3510, 'least'); add(W, 'protein', 'all', 18, END, .83, 'RDA', per='kg')

    sets = {
        'icmr': {'name': 'ICMR-NIN, India', 'year': 2020, 'link': 'https://www.nin.res.in/rdabook/brief_note.pdf', 'for': ['IN'], 'rest': ['who', 'nasem'], 'of': I},
        'nasem': {'name': 'National Academies, USA and Canada', 'year': 2019, 'link': 'https://www.nationalacademies.org/read/25353/chapter/28', 'for': ['US', 'CA'], 'rest': ['who'], 'of': U},
        'efsa': {'name': 'EFSA, European Union', 'year': 2019, 'link': 'https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values', 'for': EU, 'rest': ['who', 'nasem'], 'of': E},
        'who': {'name': 'WHO', 'year': 2023, 'link': 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet', 'for': [], 'rest': ['nasem'], 'of': W}}
    only = {'a': 'retinol', 'magnesium': 'supplements', 'folate': 'supplements', 'e': 'supplements'}
    upper = {n: {**({'only': only[n]} if n in only else {}), 'v': [[a, b, v] for (a, b), v in sorted(t.items())]} for n, t in top.items()}
    out = {
        'sets': sets,
        'upper': {'source': 'nasem', 'of': upper},
        'energy': {'source': 'Mifflin and others, 1990', 'year': 1990, 'link': 'https://pubmed.ncbi.nlm.nih.gov/2305711/', 'form': {'f': [[18, END, 10, 6.25, -5, -161]], 'm': [[18, END, 10, 6.25, -5, 5]]},
                   'active': {'low': [1.4, 1.55], 'some': [1.55, 1.7], 'much': [1.7, 2], 'very': [2, 2.4]}, 'activeFrom': 'pal', 'more': {'icmr': {'pregnant': [350, 350], 'breastfeeding': [520, 600]}}},
        'sport': {
            'endurance': [{'what': 'carbs', 'low': 5, 'high': 7, 'per': 'kg', 'unit': 'g', 'when': 'day', 'hours': 1, 'source': 'acsm'}, {'what': 'carbs', 'low': 6, 'high': 10, 'per': 'kg', 'unit': 'g', 'when': 'day', 'hours': 3, 'source': 'acsm'},
                          {'what': 'carbs', 'low': 30, 'high': 60, 'per': 'hour', 'unit': 'g', 'when': 'during', 'source': 'acsm'}, {'what': 'protein', 'low': 1.4, 'high': 2, 'per': 'kg', 'unit': 'g', 'when': 'day', 'source': 'issn'}],
            'strength': [{'what': 'protein', 'low': 1.4, 'high': 2, 'per': 'kg', 'unit': 'g', 'when': 'day', 'source': 'issn'}, {'what': 'protein', 'low': .25, 'high': .25, 'per': 'kg/meal', 'unit': 'g', 'when': 'after', 'about': [20, 40], 'source': 'issn'}]},
        'sources': {
            'icmr': {'name': 'ICMR-National Institute of Nutrition: Nutrient requirements for Indians', 'year': 2020, 'link': 'https://www.nin.res.in/rdabook/brief_note.pdf'},
            'dgi': {'name': 'ICMR-National Institute of Nutrition: Dietary guidelines for Indians', 'year': 2024, 'link': 'https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf'},
            'nasem': {'name': 'National Academies: Dietary reference intakes, summary tables', 'year': 2019, 'link': 'https://www.nationalacademies.org/read/25353/chapter/28'},
            'efsa': {'name': 'European Food Safety Authority: DRV Finder', 'year': 2019, 'link': 'https://multimedia.efsa.europa.eu/drvs/index.htm'},
            'who': {'name': 'World Health Organization: Healthy diet', 'year': 2026, 'link': 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'},
            'whofibre': {'name': 'World Health Organization: Carbohydrate intake for adults and children', 'year': 2023, 'link': 'https://www.who.int/publications/i/item/9789240073593'},
            'whosalt': {'name': 'World Health Organization: Sodium and potassium intake', 'year': 2012, 'link': 'https://www.who.int/publications/i/item/9789241504836'},
            'pal': {'name': 'FAO, WHO and UNU: Human energy requirements', 'year': 2004, 'link': 'https://www.fao.org/4/y5686e/y5686e07.htm'},
            'mifflin': {'name': 'Mifflin and others: Resting energy in healthy people', 'year': 1990, 'link': 'https://pubmed.ncbi.nlm.nih.gov/2305711/'},
            'issn': {'name': 'International Society of Sports Nutrition: Protein and exercise', 'year': 2017, 'link': 'https://pubmed.ncbi.nlm.nih.gov/28642676/'},
            'acsm': {'name': 'Academy of Nutrition and Dietetics, Dietitians of Canada and ACSM: Nutrition and athletic performance', 'year': 2016, 'link': 'https://pubmed.ncbi.nlm.nih.gov/26917108/'},
            'reds': {'name': 'International Olympic Committee: Relative energy deficiency in sport', 'year': 2023, 'link': 'https://pubmed.ncbi.nlm.nih.gov/37752011/'}}}
    tidy = lambda x: int(x) if isinstance(x, float) and x == int(x) else [tidy(y) for y in x] if isinstance(x, list) else {k: tidy(y) for k, y in x.items()} if isinstance(x, dict) else x
    out = tidy(out)
    target = pathlib.Path(__file__).resolve().parents[2] / 'data/life/needs.json'
    target.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    return out

if __name__ == '__main__':
    out = main(sys.argv[1])
    # every person must get exactly one row for every nutrient a set knows, with no hole between the ages
    bad = 0
    for s, t in out['sets'].items():
        for n, rs in t['of'].items():
            for who in 'fm':
                hits = [sum(1 for r in rs if r['who'] in ('all', who) and r['from'] <= age < r['to'] and not r.get('now')) for age in range(1, 100)]
                if max(hits) > 1 or any(h == 0 for h in hits[18:]): bad += 1; print('hole or double', s, n, who, hits[:25])
    for s, t in out['sets'].items(): print(s, len(t['of']), 'nutrients', sum(map(len, t['of'].values())), 'rows')
    print('bad', bad)
