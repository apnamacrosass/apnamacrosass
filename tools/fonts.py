#!/usr/bin/env python3
"""Splits the extra Latin letters of the font Inter into three files. In one file, a single ₹ or ć costs a visitor 83 KB.

  python3 tools/fonts.py        needs: pip install fonttools brotli

Original: tools/fonts/inter-latin-ext.woff2, the file that Google Fonts serves (SIL Open Font License, assets/fonts/OFL-inter.txt).
The ranges below are also written in css/fonts.css: the script stops when the two are not the same.
"""
import pathlib, re, sys
from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE, OUT, CSS = ROOT / 'tools/fonts/inter-latin-ext.woff2', ROOT / 'assets/fonts', ROOT / 'css/fonts.css'
PARTS = {
    'inter-signs': 'U+0192, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113',                      # ₹ and the other currencies, ƒ
    'inter-latin-a': 'U+0100-0130, U+0132-0151, U+0154-017F, U+0218-021B',                  # ā č ł ő š ž ș and so on
    'inter-latin-b': 'U+0180-0191, U+0193-0217, U+021C-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, '
                     'U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2C60-2C7F, U+A720-A7FF',     # everything else that the original has
}


def numbers(text):
    """All characters of a CSS unicode-range."""
    spans = [part.strip()[2:].split('-') for part in text.split(',')]
    return {n for span in spans for n in range(int(span[0], 16), int(span[-1], 16) + 1)}


def main():
    css = CSS.read_text(encoding='utf-8')
    have = set(subset.load_font(SOURCE, subset.Options()).getBestCmap())
    lost = have - set().union(*(numbers(r) for r in PARTS.values())) - set(range(0x20, 0x7f))
    for name, wanted in PARTS.items():
        written = re.search(rf"{name}\.woff2\)[^}}]*unicode-range: ([^;}}]+)", css)
        if not written or numbers(written[1]) != numbers(wanted):
            sys.exit(f'css/fonts.css does not have the range of {name}: {wanted}')
        how = subset.Options(flavor='woff2', layout_features=['*'], name_IDs=['*'], notdef_outline=True, recalc_timestamp=False)
        font = subset.load_font(SOURCE, how)
        cutter = subset.Subsetter(how)
        cutter.populate(unicodes=numbers(wanted) & have)
        cutter.subset(font)
        file = OUT / f'{name}.woff2'
        subset.save_font(font, file, how)
        print(f'{file.relative_to(ROOT)}: {len(numbers(wanted) & have)} letters, {file.stat().st_size / 1024:.1f} KB')
    print('Letters of the original that no part has:', ' '.join(f'U+{n:04X}' for n in sorted(lost)) or 'none')


if __name__ == '__main__':
    main()
