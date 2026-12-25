# Run: pip install cairocffi; python3 iridium-diagrams.py "../../../Vault-Assets/Images" (needs the Inter font). Not part of the build.
"""The four diagrams on the Iridium page. Our own drawings, no Iridium or Rocket Lab artwork or logos.

1. Iridium constellation planes.png: the six orbital planes seen from above the North Pole, and the four crosslinks of one satellite.
2. Iridium network path.png: how a call or a message travels: user link, crosslinks, feeder link, gateway.
3. Iridium spectrum.png: the three bands the network uses, with the L-band service link drawn to scale.
4. Iridium subscribers and revenue.png: billable subscribers by year, and 2025 revenue by line.

The numbers are the ones on the page (Organization/Subsidiaries/Iridium.md), where each has its source.
Change them here and on the page together, and redraw rather than editing the pictures.
"""
import math
import sys
import cairocffi as cairo

OUT = sys.argv[1]
BG = (0.071, 0.071, 0.078)
PANEL = (0.105, 0.105, 0.118)
INK = (0.90, 0.90, 0.92)
DIM = (0.62, 0.62, 0.67)
FAINT = (0.30, 0.30, 0.34)
SEA = (0.10, 0.17, 0.25)
SEA_EDGE = (0.24, 0.42, 0.60)
VIOLET = (0.66, 0.56, 0.95)  # Iridium, as on the Satellite tracker
AMBER = (0.86, 0.66, 0.28)
GREEN = (0.36, 0.74, 0.34)
BLUE = (0.42, 0.67, 0.90)
RED = (0.88, 0.42, 0.38)
FS = 1.22  # the pictures are shown at about 60% of their size, so the writing is drawn larger


def canvas(w, h):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h)
    c = cairo.Context(surf)
    c.set_source_rgb(*BG)
    c.paint()
    return surf, c


def text(c, x, y, s, size=15, color=INK, bold=False, align="left"):
    c.select_font_face("Inter", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size * FS)
    w = c.text_extents(s)[4]
    c.set_source_rgb(*color)
    c.move_to(x + {"left": 0, "center": -w / 2, "right": -w}[align], y)
    c.show_text(s)
    c.new_path()
    return w


def line(c, x0, y0, x1, y1, color, width=2, dash=None):
    c.set_source_rgb(*color)
    c.set_line_width(width)
    c.set_dash(dash or [])
    c.move_to(x0, y0)
    c.line_to(x1, y1)
    c.stroke()
    c.set_dash([])


def dot(c, x, y, r, color, hollow=False, width=2):
    c.new_path()
    c.arc(x, y, r, 0, 7)
    if hollow:
        c.set_source_rgb(*BG)
        c.fill_preserve()
        c.set_source_rgb(*color)
        c.set_line_width(width)
        c.stroke()
    else:
        c.set_source_rgb(*color)
        c.fill()


def box(c, x, y, w, h, color, r=10, fill=True, width=2):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    c.close_path()
    c.set_source_rgb(*color)
    if fill:
        c.fill()
    else:
        c.set_line_width(width)
        c.stroke()


def arrow(c, x, y, angle, color, size=9):
    c.set_source_rgb(*color)
    c.move_to(x + size * math.cos(angle), y + size * math.sin(angle))
    c.line_to(x + size * math.cos(angle + 2.5), y + size * math.sin(angle + 2.5))
    c.line_to(x + size * math.cos(angle - 2.5), y + size * math.sin(angle - 2.5))
    c.close_path()
    c.fill()


# ---------------------------------------------------------------- 1. the planes
def planes():
    W, H = 1600, 900
    surf, c = canvas(W, H)
    cx, cy, re = 450, 480, 262
    ro = re * (6378 + 780) / 6378
    inc = math.radians(86.4)
    spacing, n = 31.6, 11
    first = 56.0  # the angle of plane 1's ascending side on the picture, in degrees

    text(c, 60, 62, "Six planes over the poles", 26, bold=True)
    text(c, 60, 92, "Seen from above the North Pole. Not to scale: the orbits are 780 km up, a ninth of Earth’s radius.", 15, DIM)

    # Earth
    c.new_path()
    c.arc(cx, cy, re, 0, 7)
    c.set_source_rgb(*SEA)
    c.fill_preserve()
    c.set_source_rgb(*SEA_EDGE)
    c.set_line_width(1.5)
    c.stroke()
    for f in (1 / 3, 2 / 3):  # latitude rings
        c.new_path()
        c.arc(cx, cy, re * f, 0, 7)
        c.set_source_rgba(0.24, 0.42, 0.60, 0.35)
        c.set_line_width(1)
        c.stroke()
    text(c, cx, cy + 5, "N", 14, DIM, bold=True, align="center")

    def project(omega, u):
        # the place of a satellite: omega is the angle of its plane, u how far round its orbit it is
        x1, y1, z = ro * math.cos(u), ro * math.sin(u) * math.cos(inc), ro * math.sin(u) * math.sin(inc)
        o = math.radians(omega)
        return cx + x1 * math.cos(o) - y1 * math.sin(o), cy - (x1 * math.sin(o) + y1 * math.cos(o)), z

    for k in range(6):
        omega = first + spacing * k
        o = math.radians(omega)
        # the orbit, almost a straight line from here
        line(c, cx + ro * math.cos(o), cy - ro * math.sin(o), cx - ro * math.cos(o), cy + ro * math.sin(o), FAINT, 1.5)
        # direction of travel: north on the ascending side, south on the other
        for side, col in ((1, VIOLET), (-1, AMBER)):
            ax, ay = cx + side * (ro + 22) * math.cos(o), cy - side * (ro + 22) * math.sin(o)
            arrow(c, ax, ay, math.atan2(math.sin(o), -math.cos(o)), col, 10)
        lx, ly = cx + (ro + 54) * math.cos(o), cy - (ro + 54) * math.sin(o)
        text(c, lx, ly + 6, str(k + 1), 19, INK, bold=True, align="center")
        phase = (math.pi / n) * (k % 2)  # neighbouring planes are half a step out of phase
        for j in range(n):
            u = phase + j * 2 * math.pi / n
            x, y, z = project(omega, u)
            hidden = z < 0 and math.hypot(x - cx, y - cy) < re
            if not hidden:
                dot(c, x, y, 6.5, VIOLET if math.cos(u) > 0 else AMBER)  # north-bound on the half that starts at the equator

    # the seam
    a0, a1 = math.radians(first + spacing * 5), math.radians(first + 180)
    c.set_source_rgb(*RED)
    c.set_line_width(2.5)
    c.new_path()
    c.arc_negative(cx, cy, ro + 90, -a0, -a1)
    c.stroke()
    mid = (a0 + a1) / 2
    sx, sy = cx + (ro + 126) * math.cos(mid), cy - (ro + 126) * math.sin(mid)
    text(c, sx - 30, sy + 6, "seam, 22°", 15, RED, bold=True, align="center")

    # key
    kx, ky = 60, 846
    dot(c, kx + 7, ky - 5, 6.5, VIOLET)
    w = text(c, kx + 22, ky, "heading north", 14, DIM)
    dot(c, kx + 22 + w + 30, ky - 5, 6.5, AMBER)
    text(c, kx + 22 + w + 45, ky, "heading south, on the far side of the same plane", 14, DIM)
    text(c, kx, ky + 26, "Satellites over the southern hemisphere are behind the Earth in this view and are left out.", 14, DIM)

    # right: numbers and the mesh
    px = 900
    box(c, px, 150, 640, 270, PANEL)
    rows = [
        ("6 planes × 11 satellites", "66 in service"),
        ("Altitude", "about 780 km"),
        ("Inclination", "86.4°"),
        ("One orbit", "about 100 minutes"),
        ("Between neighbouring planes", "31.6°"),
        ("Across the seam (planes 1 and 6)", "22°"),
    ]
    for i, (a, b) in enumerate(rows):
        y = 196 + i * 40
        text(c, px + 30, y, a, 16, DIM)
        text(c, px + 610, y, b, 17, INK, bold=True, align="right")
        if i:
            line(c, px + 30, y - 26, px + 610, y - 26, FAINT, 1)

    text(c, px, 492, "Each satellite talks to four others", 20, bold=True)
    text(c, px, 520, "Two in its own plane, one in the plane on each side, at 23 GHz.", 15, DIM)
    gx, gy, dx, dy = px + 120, 590, 200, 62
    pts = {}
    for col in range(3):
        for r in range(4):
            pts[(col, r)] = (gx + col * dx, gy + r * dy + (dy / 2 if col % 2 else 0))
    for col in range(3):
        line(c, gx + col * dx, gy - 30, gx + col * dx, gy + 3.5 * dy + 20, FAINT, 1.5, [4, 6])
        text(c, gx + col * dx, gy + 3.5 * dy + 48, ["Plane to the west", "Same plane", "Plane to the east"][col], 14, DIM, align="center")
    me = pts[(1, 1)]
    for other in (pts[(1, 0)], pts[(1, 2)], pts[(0, 1)], pts[(2, 1)]):
        line(c, me[0], me[1], other[0], other[1], GREEN, 3)
    for key, (x, y) in pts.items():
        dot(c, x, y, 9, VIOLET if key != (1, 1) else INK)
    text(c, me[0] + 18, me[1] + 32, "this satellite", 14, INK, bold=True)
    arrow(c, gx + dx, gy - 38, -math.pi / 2, DIM, 8)
    text(c, gx + dx + 16, gy - 34, "direction of travel", 13, DIM)
    surf.write_to_png(f"{OUT}/Iridium constellation planes.png")


# ---------------------------------------------------------------- 2. the path of a call
def path():
    W, H = 1600, 860
    surf, c = canvas(W, H)
    text(c, 60, 62, "How a message crosses the network", 26, bold=True)
    text(c, 60, 92, "From a device anywhere on Earth, satellite to satellite, down to a gateway. Not to scale.", 15, DIM)

    # the ground, as an arc
    gx, gy, gr = W / 2, 2640, 2050
    c.new_path()
    c.arc(gx, gy, gr, 0, 7)
    c.set_source_rgb(*SEA)
    c.fill_preserve()
    c.set_source_rgb(*SEA_EDGE)
    c.set_line_width(1.5)
    c.stroke()

    def ground(x):
        return gy - math.sqrt(gr * gr - (x - gx) ** 2)

    def orbit(x):
        return ground(x) - 330

    sats = [230, 520, 810, 1100, 1390]
    # crosslinks
    for a, b in zip(sats, sats[1:]):
        line(c, a, orbit(a), b, orbit(b), GREEN, 3)
    text(c, (sats[1] + sats[2]) / 2, orbit(665) - 50, "Crosslinks, 23 GHz (K-band)", 15, GREEN, bold=True, align="center")
    text(c, (sats[1] + sats[2]) / 2, orbit(665) - 26, "the traffic hops from satellite to satellite", 13, DIM, align="center")

    # user link
    ux = 230
    uy = ground(ux)
    line(c, ux, uy - 16, ux, orbit(ux) + 16, VIOLET, 3, [10, 7])
    text(c, ux + 18, (uy + orbit(ux)) / 2 - 8, "Service link, L-band", 15, VIOLET, bold=True)
    text(c, ux + 18, (uy + orbit(ux)) / 2 + 14, "1,617.775 to 1,626.5 MHz", 14, INK)
    text(c, ux + 18, (uy + orbit(ux)) / 2 + 34, "the same band both ways, 48 beams a satellite", 13, DIM)
    dot(c, ux, uy - 8, 9, INK)
    text(c, ux, uy + 28, "Phone, tracker, ship, aircraft", 14, INK, bold=True, align="center")
    text(c, ux, uy + 48, "or sensor, anywhere", 13, DIM, align="center")

    # feeder link
    fx = 1100
    fy = ground(fx)
    line(c, fx, fy - 30, fx, orbit(fx) + 16, AMBER, 3, [10, 7])
    text(c, fx - 18, (fy + orbit(fx)) / 2 - 8, "Feeder link, Ka-band", 15, AMBER, bold=True, align="right")
    text(c, fx - 18, (fy + orbit(fx)) / 2 + 14, "down 19.4 to 19.6 GHz", 14, INK, align="right")
    text(c, fx - 18, (fy + orbit(fx)) / 2 + 34, "up 29.1 to 29.3 GHz", 14, INK, align="right")
    # the gateway dish
    c.set_source_rgb(*AMBER)
    c.set_line_width(3)
    c.new_path()
    c.arc(fx, fy - 30, 20, 0.15 * math.pi, 0.85 * math.pi)
    c.stroke()
    line(c, fx, fy - 10, fx, fy, AMBER, 3)
    text(c, fx, fy + 28, "Gateway, Tempe, Arizona", 14, INK, bold=True, align="center")
    text(c, fx, fy + 48, "to phone networks and the internet", 13, DIM, align="center")

    # satellites on top of the links
    for i, x in enumerate(sats):
        y = orbit(x)
        box(c, x - 34, y - 5, 22, 10, BLUE, 2)
        box(c, x + 12, y - 5, 22, 10, BLUE, 2)
        dot(c, x, y, 11, VIOLET)

    # control
    tx = sats[4]
    line(c, tx, orbit(tx) + 16, tx, ground(tx) - 16, BLUE, 2, [3, 6])
    text(c, tx - 16, (ground(tx) + orbit(tx)) / 2 - 8, "Tracking and commands", 15, BLUE, bold=True, align="right")
    text(c, tx - 16, (ground(tx) + orbit(tx)) / 2 + 14, "telemetry down, orders up", 13, DIM, align="right")
    dot(c, tx, ground(tx) - 8, 7, BLUE)
    text(c, tx, ground(tx) + 28, "Ground stations", 14, INK, bold=True, align="center")
    text(c, tx, ground(tx) + 48, "Alaska, Arizona, Svalbard, Chile", 13, DIM, align="center")

    box(c, 60, 760, 1480, 70, PANEL)
    text(c, 84, 792, "Controlled from the satellite network operations center in Leesburg, Virginia.", 15, INK)
    text(c, 84, 816, "U.S. government traffic lands at a separate gateway that the government owns and runs.", 15, DIM)
    surf.write_to_png(f"{OUT}/Iridium network path.png")


# ---------------------------------------------------------------- 3. spectrum
def spectrum():
    W, H = 1600, 740
    surf, c = canvas(W, H)
    text(c, 60, 62, "The spectrum Iridium uses", 26, bold=True)
    text(c, 60, 92, "Three bands, licensed by the FCC and coordinated through the ITU. The L-band strip is to scale.", 15, DIM)

    # overview, on a logarithmic scale from 1 to 40 GHz
    x0, x1, y = 110, 1490, 190
    lo, hi = math.log10(1), math.log10(40)

    def fx(ghz):
        return x0 + (math.log10(ghz) - lo) / (hi - lo) * (x1 - x0)

    line(c, x0, y, x1, y, FAINT, 2)
    for g in (1, 2, 5, 10, 20, 40):
        line(c, fx(g), y - 6, fx(g), y + 6, FAINT, 2)
        text(c, fx(g), y + 30, f"{g} GHz", 13, DIM, align="center")
    marks = [
        (1.622, VIOLET, "L-band", "to and from devices", -1, 0),
        (19.5, AMBER, "Ka-band, down", "satellite to gateway", -1, -40),
        (23.28, GREEN, "K-band", "satellite to satellite", 1, 0),
        (29.2, AMBER, "Ka-band, up", "gateway to satellite", -1, 50),
    ]
    for g, col, name, what, side, shift in marks:
        x = fx(g)
        dot(c, x, y, 9, col)
        x += shift  # the two Ka-band labels are moved apart
        if side < 0:
            text(c, x, y - 44, name, 15, col, bold=True, align="center")
            text(c, x, y - 24, what, 13, DIM, align="center")
        else:
            text(c, x, y + 62, name, 15, col, bold=True, align="center")
            text(c, x, y + 82, what, 13, DIM, align="center")

    # the L-band, to scale
    text(c, 60, 340, "Service link: 1,610 to 1,626.5 MHz", 19, bold=True)
    text(c, 60, 366, "Iridium is licensed for 8.725 MHz in one piece. The lowest 0.95 MHz of it is shared with Globalstar.", 15, DIM)
    a, b, by, bh = 1610.0, 1626.5, 436, 64

    def lx(mhz):
        return x0 + (mhz - a) / (b - a) * (x1 - x0)

    segs = [(1610.0, 1617.775, FAINT, "Globalstar", "7.775 MHz"), (1617.775, 1618.725, AMBER, "", ""), (1618.725, 1626.5, VIOLET, "Iridium only", "7.775 MHz")]
    for s, e, col, name, size in segs:
        c.rectangle(lx(s) + 1, by, lx(e) - lx(s) - 2, bh)
        c.set_source_rgb(*col)
        c.fill()
        if name:
            dark = col == VIOLET
            text(c, (lx(s) + lx(e)) / 2, by + 28, name, 17, BG if dark else INK, bold=True, align="center")
            text(c, (lx(s) + lx(e)) / 2, by + 50, size, 14, BG if dark else DIM, align="center")
    for m in (1610.0, 1617.775, 1618.725, 1626.5):
        line(c, lx(m), by + bh, lx(m), by + bh + 10, DIM, 1.5)
    text(c, lx(1610.0), by + bh + 30, "1,610", 13, DIM, align="center")
    text(c, lx(1617.775) - 6, by + bh + 30, "1,617.775", 13, DIM, align="right")
    text(c, lx(1618.725) + 6, by + bh + 30, "1,618.725", 13, DIM)
    text(c, lx(1626.5), by + bh + 30, "1,626.5 MHz", 13, DIM, align="right")
    mx = (lx(1617.775) + lx(1618.725)) / 2
    line(c, mx, by - 6, mx, by - 20, AMBER, 1.5)
    text(c, mx, by - 28, "shared, 0.95 MHz", 14, AMBER, bold=True, align="center")
    # bracket for Iridium's licence
    yy = by + bh + 52
    line(c, lx(1617.775), yy, lx(1626.5), yy, VIOLET, 2)
    line(c, lx(1617.775), yy - 6, lx(1617.775), yy + 6, VIOLET, 2)
    line(c, lx(1626.5), yy - 6, lx(1626.5), yy + 6, VIOLET, 2)
    text(c, (lx(1617.775) + lx(1626.5)) / 2, yy + 24, "Iridium’s licence: 8.725 MHz", 15, VIOLET, bold=True, align="center")

    box(c, 60, 630, 1480, 70, PANEL)
    text(c, 84, 662, "Feeder links: 400 MHz of Ka-band (19.4 to 19.6 GHz and 29.1 to 29.3 GHz). Crosslinks: 200 MHz of K-band near 23 GHz.", 15, INK)
    text(c, 84, 686, "Sources: Iridium’s annual report for 2025 (the amounts), and the FCC’s band plan for the split with Globalstar.", 14, DIM)
    surf.write_to_png(f"{OUT}/Iridium spectrum.png")


# ---------------------------------------------------------------- 4. subscribers and revenue
def numbers():
    W, H = 1600, 760
    surf, c = canvas(W, H)
    text(c, 60, 62, "Subscribers and revenue", 26, bold=True)
    text(c, 60, 92, "Billable subscribers at the end of each period, and where the $871.7 million of 2025 revenue came from.", 15, DIM)

    subs = [("2021", 1723), ("2022", 1999), ("2023", 2279), ("2024", 2460), ("2025", 2537), ("Sep 2026", 2696)]
    x0, base, top, bw, gap = 90, 640, 190, 78, 34
    text(c, x0, 150, "Billable subscribers, thousands", 17, bold=True)
    for v in (1000, 2000, 3000):
        y = base - v / 3000 * (base - top)
        line(c, x0, y, x0 + 6 * (bw + gap), y, FAINT, 1, [3, 6])
        text(c, x0 + 6 * (bw + gap) + 8, y + 5, f"{v:,}", 12, DIM)
    for i, (name, v) in enumerate(subs):
        x = x0 + i * (bw + gap)
        h = v / 3000 * (base - top)
        last = i == len(subs) - 1
        c.rectangle(x, base - h, bw, h)
        c.set_source_rgb(*(AMBER if last else VIOLET))
        c.fill()
        text(c, x + bw / 2, base - h - 10, f"{v:,}", 15, INK, bold=True, align="center")
        text(c, x + bw / 2, base + 26, name, 14, DIM, align="center")
    line(c, x0, base, x0 + 6 * (bw + gap), base, DIM, 1.5)
    text(c, x0, base + 62, "The last bar is the end of September 2026, the newest figure Iridium published.", 13, DIM)

    lines = [
        ("Commercial voice and data", 232.2, VIOLET),
        ("Commercial IoT data", 181.4, VIOLET),
        ("Engineering and support", 156.6, BLUE),
        ("U.S. government service", 108.0, GREEN),
        ("Subscriber equipment", 81.1, AMBER),
        ("Hosted payloads and other data", 61.6, VIOLET),
        ("Commercial broadband", 50.7, VIOLET),
    ]
    rx, ry, rw = 880, 190, 420
    text(c, rx, 150, "2025 revenue by line, $ millions", 17, bold=True)
    for i, (name, v, col) in enumerate(lines):
        y = ry + i * 58
        text(c, rx, y + 4, name, 15, INK)
        w = v / 232.2 * rw
        c.rectangle(rx, y + 14, w, 20)
        c.set_source_rgb(*col)
        c.fill()
        text(c, rx + w + 12, y + 30, f"{v:.1f}", 15, INK, bold=True)
    ky = ry + len(lines) * 58 + 24
    x = rx
    for name, col in (("Commercial service", VIOLET), ("Government service", GREEN), ("Engineering", BLUE), ("Equipment", AMBER)):
        c.rectangle(x, ky - 11, 12, 12)
        c.set_source_rgb(*col)
        c.fill()
        x += 20 + text(c, x + 18, ky, name, 13, DIM) + 22
    text(c, rx, ky + 30, "Sources: Iridium’s annual report for 2025 and its quarterly results.", 13, DIM)
    surf.write_to_png(f"{OUT}/Iridium subscribers and revenue.png")


planes()
path()
spectrum()
numbers()
