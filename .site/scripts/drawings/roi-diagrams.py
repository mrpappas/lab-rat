# Run: pip install cairocffi; python3 roi-diagrams.py "../../../Vault-Assets/Images" (needs the Inter font). Not part of the build.
"""Two diagrams for the Return On Investment page. Our own drawings, no Rocket Lab artwork or logos.

1. roi-to-scale: the barge in side view and plan view, with Neutron standing on the deck, to scale.
2. roi-recovery: the three ways a Neutron first stage can end its flight (not to scale).
"""
import math
import sys
import cairocffi as cairo

OUT = sys.argv[1]
BG = (0.071, 0.071, 0.078)
INK = (0.90, 0.90, 0.92)
DIM = (0.62, 0.62, 0.67)
FAINT = (0.30, 0.30, 0.34)
SEA = (0.24, 0.42, 0.60)
SEA_DARK = (0.10, 0.17, 0.25)
HULL = (0.20, 0.20, 0.23)
HOUSE = (0.32, 0.32, 0.36)
ROCKET = (0.03, 0.03, 0.035)
ROCKET_EDGE = (0.55, 0.55, 0.60)
ACCENT = (0.76, 0.58, 0.23)
GREEN = (0.29, 0.66, 0.27)
BLUE = (0.36, 0.61, 0.84)
FONT = "Inter"


def text(c, x, y, s, size=15, color=INK, bold=False, align="left", italic=False):
    c.select_font_face(FONT, cairo.FONT_SLANT_ITALIC if italic else cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size)
    w = c.text_extents(s)[4]
    dx = {"left": 0, "center": -w / 2, "right": -w}[align]
    c.set_source_rgb(*color)
    c.move_to(x + dx, y)
    c.show_text(s)
    return w


def line(c, pts, color, width=1.5, dash=None):
    c.set_source_rgb(*color)
    c.set_line_width(width)
    c.set_dash(dash or [])
    c.move_to(*pts[0])
    for p in pts[1:]:
        c.line_to(*p)
    c.stroke()
    c.set_dash([])


def rect(c, x, y, w, h, fill=None, stroke=None, width=1.5, dash=None):
    c.rectangle(x, y, w, h)
    if fill:
        c.set_source_rgb(*fill)
        c.fill_preserve() if stroke else c.fill()
    if stroke:
        c.set_source_rgb(*stroke)
        c.set_line_width(width)
        c.set_dash(dash or [])
        c.stroke()
        c.set_dash([])


def dimension(c, x1, y1, x2, y2, label, offset=0, vertical=False):
    """A dimension line with ticks at both ends and its label in the middle."""
    line(c, [(x1, y1), (x2, y2)], DIM, 1.2)
    t = 6
    if vertical:
        line(c, [(x1 - t, y1), (x1 + t, y1)], DIM, 1.2)
        line(c, [(x2 - t, y2), (x2 + t, y2)], DIM, 1.2)
        text(c, x1 + 10, (y1 + y2) / 2 + 5, label, 14, DIM)
    else:
        line(c, [(x1, y1 - t), (x1, y1 + t)], DIM, 1.2)
        line(c, [(x2, y2 - t), (x2, y2 + t)], DIM, 1.2)
        text(c, (x1 + x2) / 2, y1 - 9 + offset, label, 14, DIM, align="center")


def neutron(c, x_mid, y_base, s, outline=ROCKET_EDGE):
    """Neutron in side view: 43 m tall, 7 m at the base, a 5 m fairing, simplified. s = pixels per metre."""
    h, base, top = 43 * s, 7 * s, 5 * s
    nose = 7 * s
    c.move_to(x_mid - base / 2, y_base)
    c.line_to(x_mid - top / 2, y_base - (h - nose))
    c.curve_to(x_mid - top / 2, y_base - h + nose * 0.35, x_mid - top * 0.18, y_base - h, x_mid, y_base - h)
    c.curve_to(x_mid + top * 0.18, y_base - h, x_mid + top / 2, y_base - h + nose * 0.35, x_mid + top / 2, y_base - (h - nose))
    c.line_to(x_mid + base / 2, y_base)
    c.close_path()
    c.set_source_rgb(*ROCKET)
    c.fill_preserve()
    c.set_source_rgb(*outline)
    c.set_line_width(1.4)
    c.stroke()


def to_scale(path):
    W, H = 1600, 1140
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    c = cairo.Context(surf)
    c.set_source_rgb(*BG)
    c.paint()
    text(c, 60, 62, "Return On Investment, to scale", 30, INK, bold=True)
    text(c, 60, 92, "Side view and plan view, with a Neutron first stage standing on the deck. Every shape is drawn at the same scale.", 16, DIM)

    s = 9.6  # pixels per metre
    L, B, D = 122, 32, 7.6  # length, beam, depth in metres
    x0 = (W - L * s) / 2
    # ---------- side view ----------
    deck = 575
    top_plan = 765
    water = deck + D * s * 0.55  # roughly where the waterline sits
    keel = deck + D * s
    rect(c, 0, water, W, keel + 62 - water, fill=SEA_DARK)
    line(c, [(0, water), (W, water)], SEA, 1.5)
    # hull, with the raked ends of a deck barge
    rake = 4 * s
    c.move_to(x0, deck)
    c.line_to(x0 + L * s, deck)
    c.line_to(x0 + L * s - rake * 0.4, keel)
    c.line_to(x0 + rake, keel)
    c.close_path()
    c.set_source_rgb(*HULL)
    c.fill_preserve()
    c.set_source_rgb(*ROCKET_EDGE)
    c.set_line_width(1.4)
    c.stroke()
    # deckhouses: approximate, from Rocket Lab's rendering and its May 2026 photo
    aft_len, aft_h = 30, 10
    rect(c, x0, deck - aft_h * s, aft_len * s, aft_h * s, fill=HOUSE, stroke=ROCKET_EDGE, width=1.2, dash=[5, 4])
    rect(c, x0 + L * s - 9 * s, deck - 5 * s, 7 * s, 5 * s, fill=HOUSE, stroke=ROCKET_EDGE, width=1.2, dash=[5, 4])
    # Neutron on the landing area
    pad_x = x0 + (aft_len + (L - aft_len - 9) / 2) * s
    neutron(c, pad_x, deck, s)
    text(c, pad_x + 7 * s, deck - 30 * s, "Neutron first stage", 15, INK, bold=True)
    text(c, pad_x + 7 * s, deck - 30 * s + 20, "43 m tall, 7 m at the base", 14, DIM)
    text(c, x0 + aft_len * s / 2, deck - aft_h * s - 12, "Deckhouse", 14, DIM, align="center")
    text(c, x0 + L * s - 5.5 * s, deck - 5 * s - 12, "Smaller housings", 14, DIM, align="center")
    dimension(c, x0, keel + 34, x0 + L * s, keel + 34, "122 m (400 ft)", offset=36)
    dimension(c, x0 - 26, deck, x0 - 26, keel, "", vertical=True)
    text(c, x0 - 36, deck + 22, "7.6 m", 14, DIM, align="right")
    text(c, 60, 150, "SIDE VIEW", 13, DIM, bold=True)
    text(c, 60, top_plan - 14, "PLAN VIEW", 13, DIM, bold=True)
    # height of Neutron
    nx = pad_x - 7 * s
    dimension(c, nx, deck, nx, deck - 43 * s, "", vertical=True)
    text(c, nx - 10, deck - 21.5 * s, "43 m", 14, DIM, align="right")

    # ---------- plan view ----------
    top = 765
    rect(c, x0, top, L * s, B * s, fill=HULL, stroke=ROCKET_EDGE, width=1.4)
    rect(c, x0, top, aft_len * s, B * s, fill=HOUSE, stroke=ROCKET_EDGE, width=1.2, dash=[5, 4])
    for yy in (top + 1.5 * s, top + B * s - 6.5 * s):
        rect(c, x0 + L * s - 9 * s, yy, 7 * s, 5 * s, fill=HOUSE, stroke=ROCKET_EDGE, width=1.2, dash=[5, 4])
    cy = top + B * s / 2
    # the landing circle and Neutron's footprint (7 m)
    c.arc(pad_x, cy, 13 * s, 0, 2 * math.pi)
    c.set_source_rgb(*ACCENT)
    c.set_line_width(1.6)
    c.set_dash([8, 6])
    c.stroke()
    c.set_dash([])
    c.arc(pad_x, cy, 3.5 * s, 0, 2 * math.pi)
    c.set_source_rgb(*ROCKET)
    c.fill_preserve()
    c.set_source_rgb(*ROCKET_EDGE)
    c.set_line_width(1.4)
    c.stroke()
    text(c, pad_x + 14 * s, cy - 4, "Landing area", 14, ACCENT)
    text(c, pad_x + 14 * s, cy + 16, "(marking drawn for illustration)", 13, DIM, italic=True)
    dimension(c, x0 - 26, top, x0 - 26, top + B * s, "", vertical=True)
    text(c, x0 - 36, cy + 5, "32 m", 14, DIM, align="right")
    text(c, x0 + aft_len * s / 2, cy + 5, "Deckhouse", 14, INK, align="center")

    # scale bar and notes
    sb_y = 150
    line(c, [(W - 60 - 50 * s, sb_y), (W - 60, sb_y)], INK, 2)
    for k in range(0, 51, 10):
        xx = W - 60 - 50 * s + k * s
        line(c, [(xx, sb_y - 5), (xx, sb_y + 5)], INK, 1.5)
    text(c, W - 60 - 50 * s, sb_y - 12, "0", 13, DIM, align="center")
    text(c, W - 60, sb_y - 12, "50 m", 13, DIM, align="center")
    text(c, 60, 1098, "Length from Rocket Lab. Beam (32 m) and depth (7.6 m) are the barge’s figures as Oceanus, from WorkBoat and The Waterways Journal. Deckhouses are dashed: their", 13, DIM)
    text(c, 60, 1118, "size and place are approximate, from Rocket Lab’s rendering and its photo of May 2026. Neutron is simplified, without its landing legs. RKLB Wiki drawing.", 13, DIM)
    surf.write_to_png(path)


def recovery(path):
    W, H = 1600, 820
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    c = cairo.Context(surf)
    c.set_source_rgb(*BG)
    c.paint()
    text(c, 60, 62, "Three ways a Neutron first stage can end its flight", 30, INK, bold=True)
    text(c, 60, 92, "Payload to low Earth orbit for each, as Rocket Lab has given it. Not to scale.", 16, DIM)
    ground = 560
    coast = 470
    rect(c, 0, ground, coast, H - ground, fill=(0.16, 0.16, 0.17))
    rect(c, coast, ground, W - coast, H - ground, fill=SEA_DARK)
    line(c, [(0, ground), (coast, ground)], DIM, 1.5)
    line(c, [(coast, ground), (W, ground)], SEA, 1.5)
    text(c, 60, ground + 36, "Launch Complex 3,", 15, INK)
    text(c, 60, ground + 56, "Wallops Island, Virginia", 15, INK)
    text(c, 640, ground + 36, "Atlantic Ocean", 15, SEA)
    pad = (200, ground)
    sep = (720, 190)
    # ascent
    c.move_to(*pad)
    c.curve_to(205, 330, 420, 200, *sep)
    c.set_source_rgb(*INK)
    c.set_line_width(3)
    c.stroke()
    text(c, 150, 250, "Ascent", 15, INK)
    # second stage continues
    c.move_to(*sep)
    c.curve_to(860, 140, 1050, 125, 1240, 130)
    c.set_source_rgb(*DIM)
    c.set_line_width(2)
    c.set_dash([3, 6])
    c.stroke()
    c.set_dash([])
    text(c, 1250, 135, "Stage 2 to orbit", 15, DIM)

    def route(points, color, dash=None):
        c.move_to(*points[0])
        c.curve_to(*points[1], *points[2], *points[3])
        c.set_source_rgb(*color)
        c.set_line_width(2.6)
        c.set_dash(dash or [])
        c.stroke()
        c.set_dash([])

    # return to launch site: back under the ascent
    route([sep, (640, 300), (330, 330), (pad[0] + 40, ground - 2)], GREEN)
    # downrange landing on the barge
    barge_x = 1020
    route([sep, (860, 230), (barge_x - 30, 400), (barge_x, ground - 16)], ACCENT)
    rect(c, barge_x - 70, ground - 16, 140, 12, fill=HULL, stroke=ROCKET_EDGE, width=1.2)
    rect(c, barge_x - 70, ground - 30, 30, 14, fill=HOUSE)
    # flight one: soft splashdown, no barge
    splash = 1430
    route([sep, (950, 200), (splash - 50, 380), (splash, ground - 2)], BLUE, dash=[9, 6])
    for r in (10, 20):
        c.arc(splash, ground + 4, r, math.pi, 2 * math.pi)
        c.set_source_rgb(*BLUE)
        c.set_line_width(1.4)
        c.stroke()
    c.arc(*sep, 7, 0, 2 * math.pi)
    c.set_source_rgb(*INK)
    c.fill()
    text(c, sep[0], sep[1] - 22, "Stage separation: Stage 2 leaves through the open fairing", 15, INK, align="center")
    # labels, under the line of the sea, each under its own end
    def block(x, y, lines, color, align):
        text(c, x, y, lines[0], 17, color, bold=True, align=align)
        text(c, x, y + 22, lines[1], 15, INK, align=align)
        for i, l in enumerate(lines[2:]):
            text(c, x, y + 44 + i * 19, l, 14, DIM, align=align)
    block(pad[0] + 120, ground + 36, ["Return to launch site", "About 8 t to LEO", "Lands back at LC-3.", "Planned later on."], GREEN, "left")
    block(barge_x, ground + 76, ["Downrange landing", "About 13 t to LEO", "On Return On Investment,", "several hundred km out.", "Planned from flight two."], ACCENT, "center")
    block(W - 40, ground + 76, ["Flight one: soft splashdown", "No payload figure given", "The full landing profile,", "over open water. No barge."], BLUE, "right")
    text(c, 60, H - 22, "Expendable, with no recovery: up to 15 t. Payload figures from Rocket Lab’s releases and Adam Spice (2025). RKLB Wiki drawing.", 13, DIM)
    surf.write_to_png(path)


to_scale(OUT + "/Return On Investment to scale.png")
recovery(OUT + "/Return On Investment recovery profiles.png")
