"""Cuts the two typefaces down to what Vidura draws. Run by hand; the results are kept in src/fonts.

    uv run --with fonttools --with brotli tools/fonts.py Inter.ttf NewsreaderItalic.ttf

Sources: github.com/google/fonts, ofl/inter and ofl/newsreader. Both are under the SIL Open Font License
(src/fonts/*-OFL.txt). The basic file holds what almost every sentence needs; the browser fetches the
wide one only when a letter outside it is drawn.
"""
import sys
from io import BytesIO
from pathlib import Path
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

OUT = Path(__file__).parent.parent / 'src/fonts'
BASIC = [*range(0x20, 0x7F), *range(0xA0, 0x100), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2212, 0x20AC, 0x20B9]
WIDE = [*range(0x100, 0x250), *range(0x300, 0x370), *range(0x1E00, 0x1F00), *(c for c in range(0x20A0, 0x20C1) if c not in BASIC)]
# opsz is pinned to the size the screens were drawn with. Inter keeps its weights from 400 to 600.
FACES = [('inter', sys.argv[1], {'opsz': 14, 'wght': (400, 600)}), ('newsreader-italic', sys.argv[2], {'opsz': 16, 'wght': 400})]

for name, source, axes in FACES:
    for part, letters in (('basic', BASIC), ('wide', WIDE)):
        whole = BytesIO()
        instantiateVariableFont(TTFont(source), axes).save(whole)   # saved and read again: the subsetter trips over a font fresh from the instancer
        font = TTFont(whole)
        options = Options()
        options.flavor = 'woff2'
        options.layout_features = ['kern', 'liga', 'clig', 'calt', 'ccmp', 'locl', 'mark', 'mkmk', 'tnum', 'rlig']
        options.hinting = False
        cut = Subsetter(options)
        cut.populate(unicodes=letters)
        cut.subset(font)
        font.flavor = 'woff2'
        font.save(OUT / f'{name}-{part}.woff2')
