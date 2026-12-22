# Run: pip install cairocffi; python3 haste-profiles.py "../../../Vault-Assets/Images" (needs the Inter font). Not part of the build.
"""The flight profile diagram on the HASTE page. Our own drawing, no Rocket Lab artwork or logos. Not to scale.

It shows where a payload is let go on three kinds of test, with an orbital Electron launch for comparison.
"""
import sys
import cairocffi as cairo

OUT = sys.argv[1]
W, H = 1600, 800
GROUND = 590
BG = (0.071, 0.071, 0.078)
INK = (0.90, 0.90, 0.92)
DIM = (0.62, 0.62, 0.67)
SEA = (0.24, 0.42, 0.60)
SEA_DARK = (0.10, 0.17, 0.25)
AMBER = (0.86, 0.66, 0.28)
GREEN = (0.36, 0.74, 0.34)
BLUE = (0.42, 0.67, 0.90)

surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
c = cairo.Context(surf)


def text(x, y, s, size=15, color=INK, bold=False, align="left"):
    c.select_font_face("Inter", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size)
    w = c.text_extents(s)[4]
    c.set_source_rgb(*color)
    c.move_to(x + {"left": 0, "center": -w / 2, "right": -w}[align], y)
    c.show_text(s)


def route(start, curves, color, width=3, dash=None):
    c.set_source_rgb(*color)
    c.set_line_width(width)
    c.set_dash(dash or [])
    c.move_to(*start)
    for p in curves:
        c.curve_to(*p)
    c.stroke()
    c.set_dash([])


def release(x, y, color):
    c.arc(x, y, 8, 0, 7)
    c.set_source_rgb(*BG)
    c.fill_preserve()
    c.set_source_rgb(*color)
    c.set_line_width(3)
    c.stroke()


c.set_source_rgb(*BG)
c.paint()
# the atmosphere gets thicker toward the ground
air = cairo.LinearGradient(0, 270, 0, GROUND)
air.add_color_stop_rgba(0, 0.30, 0.50, 0.72, 0)
air.add_color_stop_rgba(1, 0.30, 0.50, 0.72, 0.34)
c.rectangle(0, 270, W, GROUND - 270)
c.set_source(air)
c.fill()
c.rectangle(0, GROUND, W, H - GROUND)
c.set_source_rgb(*SEA_DARK)
c.fill()
c.set_source_rgb(*SEA)
c.set_line_width(1.5)
c.move_to(0, GROUND)
c.line_to(W, GROUND)
c.stroke()
c.set_source_rgb(*DIM)
c.set_dash([3, 6])
c.set_line_width(1.2)
c.move_to(60, 290)
c.line_to(1540, 290)
c.stroke()
c.set_dash([])

text(60, 58, "Where HASTE lets go of its payload", 30, INK, True)
text(60, 92, "The trajectory and the release point are set for each test. Not to scale.", 16, DIM)
text(60, 280, "80 km", 14, DIM)
text(60, 312, "Atmosphere", 14, DIM)

pad = (170, GROUND)
# an orbital launch, for comparison
route(pad, [(175, 380, 300, 170, 640, 135), (900, 112, 1200, 106, 1500, 106)], DIM, 2, [3, 7])
# re-entry: up and out of the atmosphere, then steeply back
route(pad, [(180, 420, 300, 250, 500, 215)], INK)
route((500, 215), [(760, 160, 1010, 200, 1180, GROUND)], BLUE)
# boost glide: over the top early, then a long shallow glide
route(pad, [(185, 450, 290, 330, 420, 282)], INK)
route((420, 282), [(600, 225, 720, 320, 830, 366), (960, 418, 1000, 372, 1110, 380), (1290, 396, 1420, 450, 1500, GROUND)], GREEN)
# direct inject: let go inside the atmosphere, on the way up
route(pad, [(190, 500, 240, 455, 330, 432)], INK)
route((330, 432), [(480, 398, 640, 420, 760, 460), (840, 488, 880, 530, 900, GROUND)], AMBER)
for x, y, k in ((500, 215, BLUE), (420, 282, GREEN), (330, 432, AMBER)):
    release(x, y, k)
text(512, 242, "Release", 14, DIM)

text(60, 630, "Launch site", 15, INK, True)
text(60, 654, "Wallops Island,", 14, DIM)
text(60, 673, "Virginia", 14, DIM)


def block(x, title, color, lines):
    c.set_source_rgb(*color)
    c.rectangle(x, 616, 34, 4)
    c.fill()
    text(x, 646, title, 18, color, True)
    for i, s in enumerate(lines):
        text(x, 674 + i * 22, s, 15, INK if i < 3 else DIM)


block(280, "Air-breathing", AMBER, ["Released low, while the rocket", "is still climbing, where an engine", "has air to burn."])
block(610, "Boost glide", GREEN, ["Released near the top of the", "atmosphere, then a long glide", "without power."])
block(930, "Re-entry and space-based", BLUE, ["Released above the atmosphere.", "Works in space, or falls back", "into the air at high speed."])
block(1270, "For comparison: Electron", DIM, ["Keeps going until its", "payload is in orbit."])
text(60, 772, "A simplified drawing of the kinds of test Rocket Lab offers. It does not show the path of a real flight. RKLB Wiki drawing.", 13, DIM)
surf.write_to_png(f"{OUT}/HASTE flight profiles.png")
