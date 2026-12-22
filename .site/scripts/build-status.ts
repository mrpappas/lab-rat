/**
 * Builds the Neutron build status page from `Hardware/Launch Vehicles/Neutron Build Status.md`,
 * and the banner on the Neutron page that leads to it.
 *
 * The note stays a plain note in the vault. The website reads it like this:
 * - "## Summary": what the launch date waits on, shown in a box at the top
 * - every other "##" heading with "###" headings under it is a group (Stage 1, Stage 2, Ground)
 * - each "### Name" is one part, with the lines `- **Status**:`, `- **Where**:` and `- **Next**:`,
 *   one sentence saying what it is, and one dated line for each step: `- 2026-12-03: What happened. [source](link)`
 * - `- **Shown as**:` is optional: other words for the status (the pad is "Open"), in the same color
 * - a source inside the archive can lead to the heading the words are under: `[[Interview#Topic (4:34)|Scott O interview, 4:48]]`
 * - a dated line that ends with "(report)" comes from the press, carrying Rocket Lab's words. Every other line is Rocket Lab's own
 * - "## How to read this" is shown as it is written
 * The drawing is a side view of our own, to scale. A part is drawn if its heading is one of the names in DRAWN_AS.
 * The rules are in CLAUDE.md under "Neutron build status".
 */
import type { Shares } from "./share"
import { FIGURE, type Card, type Figure } from "./share-card"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Site = {
  url: (dest: string) => string
  /** Cleans text that stays as it was written. */
  clean: (p: Page, body: string) => string
  shares: Shares
}

export const BUILD_STATUS = "Hardware/Launch Vehicles/Neutron Build Status.md"
const ROCKET = "Hardware/Launch Vehicles/Neutron.md"
/** The steps, in order. The words are the ones written after `- **Status**:` in the note. */
export const STEPS = ["In build", "In test", "Qualified", "At the pad", "Flown"] as const
export const NOT_CONFIRMED = "Not confirmed"
/** The class of each status. The colors are --ns-build to --ns-unknown in palette.scss. */
const CLASS: Record<string, string> = { "in build": "build", "in test": "test", qualified: "qual", "at the pad": "pad", flown: "flown", "not confirmed": "unknown" }
/** The headings the drawing knows. Renaming one of these in the note takes that part out of the drawing (the build log says so). */
const DRAWN_AS: Record<string, string> = {
  "tank: forward assembly": "fwd",
  "tank: mid assembly": "mid",
  "tank: aft assembly": "aft",
  "thrust module": "thrust",
  "archimedes engines": "engines",
  "landing legs": "legs",
  interstage: "interstage",
  canards: "canards",
  "hungry hippo fairing": "fairing",
  "stage 2": "stage2",
  "archimedes vacuum engine": "avac",
  "launch complex 3": "pad",
  "landing barge": "barge",
}

export type Step = { date: string; text: string; source: string; report: boolean }
export type Part = { group: string; name: string; id: string; status: string; shown: string; where: string; next: string; about: string; steps: Step[]; undated: string[] }

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const plain = (v: unknown) =>
  String(v ?? "")
    .replace(/\[\[([^\]]+)\]\]/g, (_, l: string) => l.split("|").pop()!.split("#")[0])
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|\*|<[^>]+>/g, "")
    .replace(/\\\$/g, "$")
    .trim()
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")
/** "2025-08-28" -> "Aug 28, 2025", "2025-08" -> "Aug 2025", "2025" stays. */
const day = (d: string) => {
  const m = d.match(/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?$/)
  return !m ? d : m[3] ? `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}` : m[2] ? `${MONTHS[+m[2] - 1]} ${m[1]}` : m[1]
}
const ymd = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? "")).match(/^\d{4}-\d\d-\d\d/)?.[0] ?? ""
const SOURCE = /\s*(\[\[[^\]]+\]\]|\[[^\]]+\]\([^)\s]+\))\s*(\(report\))?\s*$/i

/** Reads the note: its sections, and the parts under each group. The checker uses it too. */
export function readStatus(body: string) {
  const sections = body
    .split(/^(?=##\s)/m)
    .filter((s) => s.startsWith("## "))
    .map((s) => {
      const m = s.match(/^##\s+(.*)\n?([\s\S]*)$/)!
      return { name: m[1].trim(), text: m[2] }
    })
  const parts: Part[] = []
  for (const s of sections) {
    for (const block of s.text.split(/^(?=###\s)/m).filter((b) => b.startsWith("### "))) {
      const [head, ...lines] = block.split("\n")
      const name = head.replace(/^###\s+/, "").trim()
      const field = (key: string) => lines.map((l) => l.match(new RegExp(`^- \\*\\*${key}\\*\\*:\\s*(.*)$`, "i"))?.[1].trim()).find((v) => v !== undefined) ?? ""
      const steps: Step[] = []
      const undated: string[] = []
      const about: string[] = []
      for (const l of lines) {
        const dated = l.match(/^- (\d{4}(?:-\d\d){0,2}): (.*)$/)
        if (dated) {
          const src = dated[2].match(SOURCE)
          steps.push({ date: dated[1], text: (src ? dated[2].slice(0, src.index) : dated[2]).trim(), source: src?.[1] ?? "", report: !!src?.[2] })
        } else if (/^- \*\*[^*]+\*\*:/.test(l)) continue
        else if (l.startsWith("- ")) undated.push(l)
        else if (l.trim()) about.push(l.trim())
      }
      parts.push({ group: s.name, name, id: DRAWN_AS[name.toLowerCase()] ?? slugOf(name), status: field("Status"), shown: field("Shown as"), where: field("Where"), next: field("Next"), about: about.join(" "), steps, undated })
    }
  }
  return { sections, parts }
}

// ---------- the drawing: 1 metre is 12 units, y = 0 at the base of the vehicle, x = 350 on its centre line ----------
const M = 12
const CX = 350
const X = (x: number) => +(CX + x * M).toFixed(1)
const Y = (y: number) => +(-y * M).toFixed(1)
/**
 * The fairing, in metres from the base. Rocket Lab gives the height (43 m) and the diameters, not the fairing's length:
 * about 9 m is measured from its renderings (the landing render and the separation render), with the canards just below the seam.
 */
const SEAM = 34 // where the fairing meets Stage 1, and where its halves are hinged
const NOSE = 35 // where the straight part ends and the round nose begins
const TIP = 43
/** How far Stage 2 slides up out of Stage 1 when the fairing is open, so its vacuum engine shows above the seam. */
const SLIDE = 8.5
/** Half the width of the vehicle at a height: 7 m at the base, a gentle taper, then a round-nosed fairing. */
const hw = (y: number) => (y <= 28 ? 3.5 - (0.8 * y) / 28 : y <= NOSE ? 2.7 : 2.7 * Math.sqrt(Math.max(0, 1 - ((y - NOSE) / (TIP - NOSE)) ** 2)))
const poly = (pts: [number, number][]) => "M" + pts.map((p) => `${X(p[0])} ${Y(p[1])}`).join("L") + "Z"
/** One section of the body between two heights, with a tank dome on top or underneath if it has one (its height in metres). */
function barrel(y0: number, y1: number, domeTop = 0, domeBottom = 0) {
  const a = hw(y0)
  const b = hw(y1)
  return (
    `M${X(-a)} ${Y(y0)}L${X(-b)} ${Y(y1)}` +
    (domeTop ? `A${b * M} ${domeTop * M} 0 0 1 ${X(b)} ${Y(y1)}` : `L${X(b)} ${Y(y1)}`) +
    `L${X(a)} ${Y(y0)}` +
    (domeBottom ? `A${a * M} ${domeBottom * M} 0 0 1 ${X(-a)} ${Y(y0)}` : "") +
    "Z"
  )
}
const half = (s: number) => `M${X(0)} ${Y(SEAM)}L${X(s * 2.7)} ${Y(SEAM)}L${X(s * 2.7)} ${Y(NOSE)}A${2.7 * M} ${(TIP - NOSE) * M} 0 0 ${s > 0 ? 0 : 1} ${X(0)} ${Y(TIP)}Z`
const nozzle = (x: number, top: number, bottom: number, wt: number, wb: number) => poly([[x - wt, top], [x + wt, top], [x + wb, bottom], [x - wb, bottom]])
const leg = (s: number) => poly([[s * (hw(13) - 0.3), 13], [s * hw(13), 13], [s * (hw(2.6) + 0.7), 2.6], [s * (hw(0.3) + 0.7), 0.3], [s * (hw(0.3) - 0.3), 0.3]])
const canard = (s: number) => poly([[s * 2.6, SEAM - 1.8], [s * 4.1, SEAM - 2.1], [s * 4.1, SEAM - 0.6], [s * 2.6, SEAM]])

/**
 * The pieces of each part, in the order they are drawn (a later one covers an earlier one, which hides the tank domes until the vehicle is pulled apart).
 * `mv` is how far a piece moves when the vehicle is pulled apart, and `lab` is [x, y of the point the label's line starts from, height of the label] in metres.
 * `slide` marks the parts of Stage 2, which rise out of Stage 1 by SLIDE when the fairing is open, as the suspended stage is released.
 */
type Piece = { mv: [number, number]; d: string[] }
type Shape = { id: string; pieces?: Piece[]; halves?: [number, number]; barge?: boolean; lab?: [number, number, number]; labMv?: [number, number]; left?: boolean; slide?: boolean }
const SHAPES: Shape[] = [
  { id: "pad", pieces: [{ mv: [0, 58], d: [poly([[-9.5, -4.9], [9.5, -4.9], [9.5, -4.2], [-9.5, -4.2]]), poly([[-4.4, -4.2], [-3.4, -4.2], [-3.4, -0.05], [-4.4, -0.05]]), poly([[3.4, -4.2], [4.4, -4.2], [4.4, -0.05], [3.4, -0.05]])] }], lab: [9.5, -4.55, -5.3] },
  { id: "engines", pieces: [{ mv: [0, 30], d: [-2.5, -1.25, 0, 1.25, 2.5].map((x) => nozzle(x, 0.1, -1.9, 0.3, 0.6)) }], lab: [3.1, -1.5, -2.1] },
  { id: "aft", pieces: [{ mv: [0, -35], d: [barrel(3, 10, 0, 1.4)] }], lab: [hw(8), 8, 8] },
  { id: "mid", pieces: [{ mv: [0, -70], d: [barrel(10, 18, 1.2)] }], lab: [hw(14), 14, 14] },
  { id: "fwd", pieces: [{ mv: [0, -110], d: [barrel(18, 24, 1.6)] }], lab: [hw(21), 21, 21] },
  { id: "avac", pieces: [{ mv: [-92, -150], d: [nozzle(0, 30.7, 30.0, 0.4, 0.4), `M${X(-0.38)} ${Y(30)}Q${X(-1.1)} ${Y(28.6)} ${X(-1.45)} ${Y(26.8)}L${X(1.45)} ${Y(26.8)}Q${X(1.1)} ${Y(28.6)} ${X(0.38)} ${Y(30)}Z`] }], lab: [-1.2, 28, 27.6], left: true, slide: true },
  { id: "stage2", pieces: [{ mv: [-92, -172], d: [`M${X(-1.95)} ${Y(31.8)}L${X(-1.95)} ${Y(35.6)}A${1.95 * M} ${1.2 * M} 0 0 1 ${X(1.95)} ${Y(35.6)}L${X(1.95)} ${Y(31.8)}A${1.95 * M} ${1.2 * M} 0 0 1 ${X(-1.95)} ${Y(31.8)}Z`, poly([[-1.3, 36.6], [1.3, 36.6], [0.9, 37.6], [-0.9, 37.6]])] }], lab: [-1.95, 32.6, 32.4], left: true, slide: true },
  { id: "interstage", pieces: [{ mv: [0, -150], d: [barrel(24, SEAM)] }], lab: [hw(27), 27, 25.4] },
  { id: "thrust", pieces: [{ mv: [0, 0], d: [barrel(0, 3)] }], lab: [hw(1.6), 1.6, 1.4] },
  { id: "fairing", halves: [0, -190], lab: [hw(38.5), 38.5, 36.4], labMv: [0, -190] },
  { id: "canards", pieces: [{ mv: [-22, -150], d: [canard(-1)] }, { mv: [22, -150], d: [canard(1)] }], lab: [4.1, SEAM - 1.2, 31], labMv: [22, -150] },
  { id: "legs", pieces: [{ mv: [-26, 0], d: [leg(-1)] }, { mv: [26, 0], d: [leg(1)] }], lab: [hw(4.8) + 0.6, 4.8, 4.8], labMv: [26, 0] },
  { id: "barge", barge: true },
]
const LX = CX + 108 // where the labels on the right start
const LXL = CX - 62 // and the ones on the left, for the parts inside the vehicle
/** The part of the drawing that is shown: [x, y, width, height]. The browser moves between these when the vehicle is pulled apart. */
const VIEW = { wide: [8, -572, 664, 652], wideApart: [8, -748, 664, 884], narrow: [150, -572, 400, 652], narrowApart: [150, -748, 400, 884], mini: [296, -524, 108, 556] }

export function createBuildStatus(pages: Page[], site: Site) {
  const note = pages.find((p) => p.src === BUILD_STATUS)
  const rocket = pages.find((p) => p.src === ROCKET)
  const read = note ? readStatus(note.body) : { sections: [], parts: [] as Part[] }
  const parts = read.parts
  const cls = (p: Part) => CLASS[p.status.toLowerCase()] ?? "unknown"
  const labelOf = (p: Part) => p.shown || p.status || NOT_CONFIRMED
  const stepOf = (p: Part) => STEPS.findIndex((s) => s.toLowerCase() === p.status.toLowerCase()) + 1
  const isGround = (p: Part) => /^ground$/i.test(p.group)
  const byId = new Map(parts.map((p) => [p.id, p]))
  if (note) for (const p of parts) if (!SHAPES.some((s) => s.id === p.id)) console.warn(`Neutron build status: "${p.name}" is not in the drawing. It is listed, but has no shape (DRAWN_AS in scripts/build-status.ts).`)

  // ---------- numbers for the top of the page and the banner ----------
  const order = ["build", "test", "qual", "pad", "flown", "unknown"]
  const WORD: Record<string, string> = { build: "in build", test: "in test", qual: "qualified", pad: "at the pad", flown: "flown", unknown: "not confirmed" }
  const counts = order.map((k) => [k, parts.filter((p) => cls(p) === k).length] as const)
  // the banner is a link, and a link can only hold spans: `tag` is "span" there
  const bar = (tag: "div" | "span") => `<${tag} class="ns-bar" role="img" aria-label="${esc(counts.filter(([, n]) => n).map(([k, n]) => `${n} ${WORD[k]}`).join(", "))}">${counts.filter(([, n]) => n).map(([k, n]) => `<i class="s-${k}" style="flex:${n}" title="${n} ${WORD[k]}"></i>`).join("")}</${tag}>`
  const keys = (tag: "p" | "span", all: boolean) => `<${tag} class="ns-keys">${counts.filter(([, n]) => all || n).map(([k, n]) => `<span class="s-${k}"><i class="ns-dot"></i><b>${n}</b> ${WORD[k]}</span>`).join("")}</${tag}>`
  const sources = new Set(parts.flatMap((p) => p.steps.map((s) => s.source.match(/\]\(([^)]+)\)|\[\[([^\]|#]+)/)?.slice(1).find(Boolean) ?? "")).filter(Boolean))
  const newest = parts.flatMap((p) => p.steps.map((s) => s.date)).filter((d) => d.length === 10).sort().at(-1) ?? ""
  const checked = ymd(note?.data.last_checked)

  // ---------- the drawing ----------
  const sh = (d: string) => `<path class="sh" fill="url(#ns-sheen)" d="${d}"/>`
  function label(p: Part, s: Shape) {
    if (!s.lab) return ""
    const [ex, ey, ly] = s.lab
    const y = Y(ly)
    if (s.left) return `<path class="lead in" d="M${X(ex)} ${Y(ey)}L${LXL + 8} ${y}"/><circle class="ldot" cx="${LXL}" cy="${y}" r="4.5"/><text x="${LXL - 10}" y="${y - 1}" text-anchor="end">${esc(p.name)}</text><text class="st" x="${LXL - 10}" y="${y + 13}" text-anchor="end">${esc(labelOf(p))}, inside</text>`
    return `<path class="lead" d="M${X(ex)} ${Y(ey)}L${LX - 8} ${y}"/><circle class="ldot" cx="${LX}" cy="${y}" r="4.5"/><text x="${LX + 10}" y="${y - 1}">${esc(p.name)}</text><text class="st" x="${LX + 10}" y="${y + 13}">${esc(labelOf(p))}</text>`
  }
  /** The whole vehicle. `mini` is the small copy on the banner: closed, without labels, pad or barge. */
  function drawing(mini = false) {
    let slide = false // set for the parts of Stage 2
    const mv = (v: [number, number]) => (mini ? "" : ` data-mv="${v.join(",")}"${slide ? ` data-slide="0,${-SLIDE * M}"` : ""}`)
    let out = `<defs><linearGradient id="ns-sheen" class="ns-sheen" gradientUnits="userSpaceOnUse" x1="${CX - 44}" y1="0" x2="${CX + 44}" y2="0"><stop offset="0"/><stop offset=".3"/><stop offset=".55"/><stop offset="1"/></linearGradient><clipPath id="ns-above"><rect x="-2000" y="-3000" width="5000" height="${3000 + Y(SEAM)}"/></clipPath></defs>`
    if (!mini) out += `<line class="ground" x1="0" x2="${CX + 90}" y1="${Y(-4.9)}" y2="${Y(-4.9)}"/>`
    for (const s of SHAPES) {
      const p = byId.get(s.id)
      if (!p || (mini && (s.id === "pad" || s.barge))) continue
      slide = !!s.slide
      let inner = ""
      if (s.barge) {
        const [bx, by] = [34, 30]
        inner = `<g class="mv"><path class="sh" d="M${bx} ${by}h186l-8 17h-170z"/><path class="sh" d="M${bx + 10} ${by}v-11h30v11z"/><path class="sh" d="M${bx + 150} ${by}v-7h22v7z"/><g class="lab"><circle class="ldot" cx="${bx + 4}" cy="${by - 36}" r="4.5"/><text x="${bx + 14}" y="${by - 37}">${esc(p.name)}</text><text class="st" x="${bx + 14}" y="${by - 23}">${esc(labelOf(p))}</text></g></g>`
      } else if (s.halves) {
        inner = `<g class="mv"${mv(s.halves)}>${[-1, 1].map((side) => `<g class="hinge" data-side="${side}" style="transform-origin:${X(side * 2.7)}px ${Y(SEAM)}px">${sh(half(side))}</g>`).join("")}</g>`
      } else inner = s.pieces!.map((pc) => `<g class="mv"${mv(pc.mv)}>${pc.d.map(sh).join("")}</g>`).join("")
      if (!mini && !s.barge) inner += `<g class="mv lab"${mv(s.labMv ?? s.pieces?.[0].mv ?? [0, 0])}>${label(p, s)}</g>`
      out += mini
        ? `<g class="p s-${cls(p)}${isGround(p) ? " ground-part" : ""}">${inner}</g>`
        : `<g class="p s-${cls(p)}${isGround(p) ? " ground-part" : ""}" id="ns-${s.id}" data-id="${s.id}" tabindex="0" role="button" aria-label="${esc(`${p.name}: ${labelOf(p)}`)}">${inner}</g>`
    }
    const view = mini ? VIEW.mini : VIEW.wide
    return `<svg class="ns-draw${mini ? " mini" : ""}" viewBox="${view.join(" ")}"${mini ? ' aria-hidden="true"' : ` role="img" aria-label="Side view of Neutron, split into its parts. Each part is outlined in the color of its status." data-views="${esc(JSON.stringify(VIEW))}"`}>${out}</svg>`
  }

  // ---------- the card of one part ----------
  function card(p: Part, first: boolean) {
    const step = stepOf(p)
    const ladder = isGround(p) ? "" : `<div class="ns-ladder" role="img" aria-label="${step ? `Step ${step} of ${STEPS.length}` : NOT_CONFIRMED}">${STEPS.map((s, i) => `<i${i < step ? ' class="on"' : ""}>${s}</i>`).join("")}</div>`
    const rows = p.steps.map((s) => `- <span class="when">${day(s.date)}</span> ${s.text}${s.source ? ` <span class="by">${s.source} <i class="${s.report ? "rep" : "own"}">${s.report ? "Report" : "Rocket Lab"}</i></span>` : ""}`)
    return [
      `<div class="ns-card s-${cls(p)}${first ? " on" : ""}" data-id="${p.id}"><p class="ns-group">${esc(p.group)}</p><p class="ns-name">${esc(p.name)}</p><p class="ns-status"><span class="ns-pill">${esc(labelOf(p))}</span></p>${ladder}`,
      note ? site.clean(note, p.about) : "",
      `<div class="ns-facts">`,
      [p.where && `- **Where** ${p.where}`, p.next && `- **Next** ${p.next}`].filter(Boolean).join("\n"),
      `</div>`,
      `<p class="ns-h">History and sources (${p.steps.length})</p>`,
      `<div class="ns-hist">`,
      rows.join("\n"),
      `</div>`,
      `</div>`,
    ]
      .filter(Boolean)
      .join("\n\n")
  }

  // ---------- the list of every part ----------
  function table() {
    const groups = [...new Set(parts.map((p) => p.group))]
    const row = (p: Part, first: boolean) => {
      const [latest] = p.steps
      return `<button type="button" class="ns-row s-${cls(p)}" data-id="${p.id}" aria-current="${first}"><i class="ns-dot"></i><b>${esc(p.name)}</b><span class="st">${esc(labelOf(p))}</span><span class="dim c-where">${esc(plain(p.where))}</span><span class="dim c-date">${latest ? day(latest.date) : ""}</span><span class="dim c-latest">${latest ? esc(plain(latest.text)) : ""}</span></button>`
    }
    return `<div class="ns-list"><div class="ns-row head" aria-hidden="true"><span></span><span>Part</span><span>Status</span><span class="c-where">Where</span><span class="c-date">Latest</span><span class="c-latest"></span></div>${groups
      .map((g) => `<p class="ns-h">${esc(g)}</p><div class="ns-rows">${parts.filter((p) => p.group === g).map((p) => row(p, p === parts[0])).join("")}</div>`)
      .join("")}</div>`
  }

  // ---------- the share picture (scripts/share-card.ts): the small drawing, and every part with its status ----------
  function shareCard(): Card {
    const { width, height } = FIGURE
    const labels: Figure["labels"] = []
    const color = (k: string) => `var(--ns-${k})`
    /** A filled dot, or a ring for "not confirmed", as on the page. */
    const dot = (k: string, x: number, y: number, r: number) => (k === "unknown" ? `<circle cx="${x}" cy="${y}" r="${r - 1}" fill="none" stroke="${color(k)}" stroke-width="2"/>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="${color(k)}"/>`)
    // the drawing of the banner, with the rules that custom.scss gives it written out
    const style = `<style>${order.map((k) => `.s-${k} .sh{stroke:${color(k)}}`).join("")}.sh{stroke-width:4;stroke-linejoin:round}.s-unknown .sh{fill:var(--ns-ghost);fill-opacity:.5;stroke-dasharray:5 4}${[1, 2, 3, 4].map((i) => `#ns-sheen stop:nth-child(${i}){stop-color:var(--ns-body-${i})}`).join("")}</style>`
    const [, , vw, vh] = VIEW.mini
    const tall = height - 16
    const wide = (tall * vw) / vh
    const rocketDrawing = drawing(true).replace(/^<svg [^>]*>/, `<svg x="24" y="8" width="${wide.toFixed(1)}" height="${tall}" viewBox="${VIEW.mini.join(" ")}">${style}`)
    // the bar of counts
    const left = 24 + wide + 40
    const across = width - left
    let x = left
    const bar = counts
      .filter(([, n]) => n)
      .map(([k, n]) => {
        const w = (across * n) / parts.length
        const piece = `<rect x="${x.toFixed(1)}" y="4" width="${(w - 3).toFixed(1)}" height="14" fill="${k === "unknown" ? "none" : color(k)}"${k === "unknown" ? ` stroke="${color(k)}" stroke-width="2" stroke-dasharray="5 4"` : ""}/>`
        x += w
        return piece
      })
      .join("")
    x = left
    const key = counts
      .filter(([, n]) => n)
      .map(([k, n]) => {
        const words = `${n} ${WORD[k]}`
        labels.push({ x: x + 22, y: 28, text: words, size: 19, bold: true })
        const mark = dot(k, x + 7, 40, 7)
        x += 22 + words.length * 10 + 24
        return mark
      })
      .join("")
    // every part, in two columns
    const rows = Math.ceil(parts.length / 2)
    const step = Math.min(44, (height - 72) / rows)
    const column = (across - 36) / 2
    const lines = parts.map((q, i) => {
      const at = left + (i < rows ? 0 : column + 36)
      const y = 72 + (i % rows) * step
      labels.push({ x: at + 22, y: y + step / 2 - 12, text: q.name, size: 20, bold: true }, { x: at + column, y: y + step / 2 - 11, text: labelOf(q).length > 16 ? WORD[cls(q)].replace(/^./, (ch) => ch.toUpperCase()) : labelOf(q), size: 18, color: "var(--gray)", anchor: "end" })
      return `<path d="M${at.toFixed(1)} ${y.toFixed(1)}h${column.toFixed(1)}" stroke="var(--ns-ghost)" stroke-width="1"/>${dot(cls(q), at + 7, y + step / 2, 7)}`
    })
    return {
      file: "neutron-build-status",
      kind: checked ? `As of ${day(checked)}` : "Build status",
      title: "Neutron build status",
      lede: "Where every major part of the first Neutron stands, each step from a named source.",
      filed: "",
      accent: "hardware",
      figure: { width, height, labels, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${rocketDrawing}${bar}${key}${lines.join("")}</svg>` },
      tiles: [],
    }
  }

  function build(p: Page, data: Record<string, any>) {
    data.title = String(p.data.title ?? "Neutron build status").trim()
    data.description ??= plain(p.data.headline)
    data.cssclasses = [...(Array.isArray(data.cssclasses) ? data.cssclasses : []), "build-status"]
    const text = (name: RegExp) => read.sections.find((s) => name.test(s.name))?.text.trim() ?? ""
    const [gate] = text(/^summary$/i).split(/\n\s*\n/)
    const how = text(/^how to read this$/i)
    const first = String(rocket?.data.first_launch ?? "")
    const said = counts.filter(([, n]) => n).map(([k, n]) => `${n} ${WORD[k]}`).join(", ")
    const share = site.shares.add(p, data, {
      card: shareCard(),
      key: "neutron build status",
      text: `Neutron build status: ${said}`,
      description: `Where every major part of the first Neutron stands: ${said}.`,
      to: site.url(p.dest),
      row: true,
    })
    const facts = [checked && `Checked ${day(checked)}`, newest && `Newest source ${day(newest)}`, `${sources.size} sources`, first && `First launch: ${first.replace(/^./, (c) => c.toLowerCase())}`].filter(Boolean)
    return [
      `<div class="filed-by"><p>${rocket ? `<a class="internal" href="${esc(site.url(rocket.dest))}">Neutron</a> · ` : ""}${esc(facts.join(" · "))}</p></div>`,
      `<p class="lede">${esc(plain(p.data.headline))}</p>`,
      share,
      `<div class="ns-page">`,
      `<div class="ns-sum">${bar("div")}${keys("p", true)}</div>`,
      gate ? `<div class="ns-gate">\n\n${site.clean(p, gate)}\n\n</div>` : "",
      `<div class="ns-work"><div class="ns-stage"><div class="ns-tools"><button type="button" class="ns-apart" aria-pressed="false">Pull apart</button><button type="button" class="ns-open" aria-pressed="true">Close fairing</button></div>${drawing()}<p class="ns-hint">Select a part for its history. A simplified side view of our own, to scale. The barge is not to scale.</p></div><div class="ns-cards">`,
      parts.map((x, i) => card(x, i === 0)).join("\n\n"),
      `</div></div>`,
      `## All parts`,
      table(),
      how ? `## How to read this\n\n<div class="ns-how">\n\n${site.clean(p, how)}\n\n</div>` : "",
      `</div>`,
    ]
      .filter(Boolean)
      .join("\n\n")
  }

  /** The banner on the Neutron page: a small drawing, the count of each status and the way to the page. It goes above the page's first section. */
  function banner(body: string) {
    if (!note || !parts.length) return body
    const html = `<div class="ns-banner-box"><a class="ns-banner" data-no-popover="true" href="${esc(site.url(note.dest))}">${drawing(true)}<span class="ns-b-text"><small>Build status</small><b>Where every part of the first Neutron stands</b>${bar("span")}${keys("span", false)}<span class="ns-b-note">${parts.length} parts, ${sources.size} sources${checked ? `, checked ${day(checked)}` : ""}</span></span><span class="ns-b-go">See the build status<i aria-hidden="true">→</i></span></a></div>`
    const at = body.search(/^## /m)
    return at < 0 ? `${body}\n\n${html}\n` : `${body.slice(0, at)}${html}\n\n${body.slice(at)}`
  }

  return { applies: (p: Page) => p.src === BUILD_STATUS, build: (p: Page, data: Record<string, any>) => build(p, data) + "\n", isRocket: (p: Page) => p.src === ROCKET, banner }
}

/** Runs in the reader's browser: choosing a part, pulling the vehicle apart and opening the fairing. Without it, every part's history is shown in a row. */
export const buildStatusScript = `document.addEventListener("nav", () => {
  for (const root of document.querySelectorAll(".ns-page")) {
    const stage = root.querySelector(".ns-stage"), svg = root.querySelector(".ns-draw")
    if (!stage || !svg || root.dataset.ready) continue
    root.dataset.ready = "1"
    root.classList.add("js")
    const views = JSON.parse(svg.dataset.views)
    let apart = false, open = true, box = null, raf = 0, wasOut = false
    // Stage 2 stays behind the fairing. A copy of it, in front of the open halves and cut off at the seam, fades in once it has risen,
    // so it ends up in front without a jump. The copy has no labels and moves with the original.
    const stage2 = [...svg.querySelectorAll(".p")].filter((g) => g.querySelector("[data-slide]"))
    const fronts = stage2.map((g) => {
      const c = g.cloneNode(true)
      c.removeAttribute("id"); c.removeAttribute("tabindex"); c.removeAttribute("role"); c.removeAttribute("aria-label"); c.setAttribute("aria-hidden", "true")
      for (const l of c.querySelectorAll(".lab")) l.remove()
      c.classList.add("front"); c.setAttribute("clip-path", "url(#ns-above)"); c.style.opacity = "0"; c.style.pointerEvents = "none"
      svg.appendChild(c)
      return c
    })
    const OPEN_MS = 500, SLIDE_MS = 800, FADE_MS = 250 // the halves open, then Stage 2 slides up, then it comes to the front
    const HINGE = "transform 500ms cubic-bezier(0.3, 0.7, 0.2, 1) ", SLIDE = "transform " + SLIDE_MS + "ms cubic-bezier(0.45, 0, 0.25, 1) ", FADE = "opacity " + FADE_MS + "ms ease "
    const narrow = () => stage.clientWidth < 560
    const setBox = (b) => { box = b; svg.setAttribute("viewBox", b.map((n) => n.toFixed(1)).join(" ")) }
    const apply = (now) => {
      stage.classList.toggle("narrow", narrow())
      stage.classList.toggle("apart", apart)
      const instant = now || matchMedia("(prefers-reduced-motion: reduce)").matches
      // Opening: halves open, Stage 2 slides up, then fades to the front. Closing: back behind, slides down, then the halves close.
      const out = open && !apart
      const rising = out && !wasOut, sinking = !out && wasOut
      wasOut = out
      const t = (what, delay) => (instant ? "none" : what + delay + "ms")
      for (const g of svg.querySelectorAll(".mv[data-mv]")) {
        let [dx, dy] = apart ? g.dataset.mv.split(",").map(Number) : [0, 0]
        if (g.dataset.slide) {
          if (out) { const [sx, sy] = g.dataset.slide.split(",").map(Number); dx += sx; dy += sy }
          g.style.transition = t(SLIDE, rising ? OPEN_MS : sinking ? FADE_MS : 0)
        }
        g.style.transform = dx || dy ? "translate(" + dx + "px," + dy + "px)" : "none"
      }
      for (const c of fronts) { c.style.transition = t(FADE, rising ? OPEN_MS + SLIDE_MS : 0); c.style.opacity = out ? "1" : "0"; c.style.pointerEvents = out ? "" : "none" }
      const angle = open ? 26 : apart ? 13 : 0
      const wait = !open && sinking ? FADE_MS + SLIDE_MS : 0 // the halves wait for Stage 2 to be back inside
      for (const g of svg.querySelectorAll(".hinge")) { g.style.transition = t(HINGE, wait); g.style.transform = "rotate(" + g.dataset.side * angle + "deg)" }
      const to = views[(narrow() ? "narrow" : "wide") + (apart ? "Apart" : "")]
      cancelAnimationFrame(raf)
      if (now || !box || matchMedia("(prefers-reduced-motion: reduce)").matches) return setBox(to)
      const from = box.slice(), start = performance.now()
      const tick = (t) => { const k = Math.min(1, (t - start) / 500), e = 1 - Math.pow(1 - k, 3); setBox(from.map((f, i) => f + (to[i] - f) * e)); if (k < 1) raf = requestAnimationFrame(tick) }
      raf = requestAnimationFrame(tick)
    }
    const select = (id, jump) => {
      for (const g of svg.querySelectorAll(".p")) g.classList.toggle("sel", g.dataset.id === id)
      for (const c of root.querySelectorAll(".ns-card")) c.classList.toggle("on", c.dataset.id === id)
      for (const r of root.querySelectorAll(".ns-row[data-id]")) r.setAttribute("aria-current", String(r.dataset.id === id))
      if (jump) stage.scrollIntoView({ behavior: "smooth", block: "start" })
    }
    svg.addEventListener("click", (e) => { const g = e.target.closest(".p"); if (g) select(g.dataset.id) })
    svg.addEventListener("keydown", (e) => { const g = e.target.closest(".p"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(g.dataset.id) } })
    for (const r of root.querySelectorAll(".ns-row[data-id]")) r.addEventListener("click", () => select(r.dataset.id, true))
    const bApart = root.querySelector(".ns-apart"), bOpen = root.querySelector(".ns-open")
    bApart.addEventListener("click", () => { apart = !apart; bApart.setAttribute("aria-pressed", String(apart)); bApart.textContent = apart ? "Put together" : "Pull apart"; apply() })
    bOpen.addEventListener("click", () => { open = !open; bOpen.setAttribute("aria-pressed", String(open)); bOpen.textContent = open ? "Close fairing" : "Open fairing"; apply() })
    let was = narrow()
    new ResizeObserver(() => { if (narrow() !== was) { was = narrow(); apply(true) } }).observe(stage)
    apply(true)
    select((root.querySelector(".ns-card.on") || root.querySelector(".ns-card")).dataset.id)
  }
})`
