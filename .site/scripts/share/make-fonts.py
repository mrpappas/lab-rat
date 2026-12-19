"""
Makes the fonts for the share pictures (scripts/share-card.ts), once.
The picture maker (Satori) can't read the website's variable WOFF2 font, so this cuts plain TTF copies
of Archivo at the weights and widths the pictures use, with the accented letters of Western European languages
(so Kinéis and 97° are drawn). The website's font has no ā or other macron letters, so share-card.ts writes those plainly. Run it again only to change those:

    pip install fonttools brotli
    python3 scripts/share/make-fonts.py
"""
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

SRC = "quartz/static/fonts/archivo.woff2"
CUTS = {  # file: (weight, width)
    "archivo-450.ttf": (450, 100),
    "archivo-620.ttf": (620, 100),
    "archivo-wide-740.ttf": (740, 112),
    "archivo-wide-800.ttf": (800, 118),
}
for name, (wght, wdth) in CUTS.items():
    font = instancer.instantiateVariableFont(TTFont(SRC), {"wght": wght, "wdth": wdth})
    opts = subset.Options()
    opts.layout_features = ["kern", "liga", "tnum", "lnum"]
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) + [0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x2192, 0x2190])
    sub.subset(font)
    font.flavor = None
    font.save(f"scripts/share/{name}")
    print(name)
