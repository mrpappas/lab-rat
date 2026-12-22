/**
 * Builds the quarterly report pages from the key numbers in each page's properties.
 *
 * A page gets this design once it has a `headline` property. Pages with numbers but no headline keep
 * their plain look, and still feed the trend charts and year-on-year changes of the pages after them.
 * The properties are listed in CLAUDE.md. A property left blank shows as "Not confirmed".
 */
import path from "node:path"
import type { Shares } from "./share"
import { PANEL, type Card, type CardTile, type Figure } from "./share-card"

type Page = { src: string; data: Record<string, any>; body: string }
type Basis = "gaap" | "non-gaap" | ""
type Unit = "money" | "percent" | "share" | "count"

const FOLDER = "Financial/Quarterly Reports/"
const TREND_QUARTERS = 8
/** Everyone else who speaks in the Q&A is an analyst. */
const COMPANY: Record<string, string> = {
  "Peter Beck": "Chief executive",
  "Adam Spice": "Chief financial officer",
  "Murielle Baker": "Rocket Lab",
  "Muriel Baker": "Rocket Lab",
  "Colin Canfield": "Rocket Lab",
  "Morgan Bailey": "Rocket Lab",
  "Gideon Massey": "Rocket Lab",
  "Arjun Kampani": "Rocket Lab",
}

const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  )
const num = (p: Page | undefined, key: string): number | null => {
  const v = p?.data[key]
  return v === null || v === undefined || v === "" || isNaN(+v) ? null : +v
}
const round = (v: number, places: number) => Number(v.toFixed(places))

/** Money is in $ millions: 267.834 -> "$267.8 M", 3573 -> "$3.57 B". */
function show(v: number, unit: Unit) {
  if (unit === "percent") return `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}%`
  if (unit === "share") return `$${Math.abs(v).toFixed(2)}`
  if (unit === "count") return String(v)
  const a = Math.abs(v)
  return a >= 999.95 ? `$${(a / 1000).toFixed(2)} B` : `$${a.toFixed(1)} M`
}

const tag = (b: Basis) =>
  b
    ? `<span class="basis ${b === "gaap" ? "is-gaap" : "is-non-gaap"}">${b === "gaap" ? "GAAP" : "Non-GAAP"}</span>`
    : ""
const arrow = (up: boolean) =>
  `<svg width="11" height="11" viewBox="0 0 11 11" aria-hidden="true"><path d="${up ? "M5.5 1 10 9H1z" : "M5.5 10 1 2h9z"}" fill="currentColor"/></svg>`

// ---------- number tiles ----------
/** The first pages have no page a year before them, so they carry those numbers themselves as `year_ago_...`. */
function olderYear(p: Page): Page | undefined {
  const old = Object.entries(p.data).filter(([k]) => k.startsWith("year_ago_"))
  return old.length
    ? {
        src: "",
        body: "",
        data: Object.fromEntries(old.map(([k, v]) => [k.replace("year_ago_", ""), v])),
      }
    : undefined
}

type Measure = { key: string; name: string; basis: Basis; unit: Unit; loss?: boolean }

/** Year-on-year change in words, with an arrow. Green is good news, red is bad. */
function change(m: Measure, now: number, then: number) {
  const line = (up: boolean, good: boolean, text: string) =>
    `<span class="change ${good ? "good" : "bad"}">${arrow(up)} ${text}</span>`
  const same = `<span class="change">No change</span>`
  if (m.loss) {
    if (now < 0 !== then < 0)
      return line(now < 0, now < 0, now < 0 ? "From a loss to a profit" : "From a profit to a loss")
    const word = now < 0 ? "profit" : "loss"
    const bigger = Math.abs(now) > Math.abs(then)
    const size =
      m.unit === "share"
        ? round(Math.abs(Math.abs(now) - Math.abs(then)), 2)
        : Math.round(Math.abs(now / then - 1) * 100)
    if (!size) return same
    return line(
      bigger,
      bigger === now < 0,
      `${m.unit === "share" ? `$${size.toFixed(2)}` : `${size}%`} ${bigger ? "bigger" : "smaller"} ${word}`,
    )
  }
  if (m.unit === "percent") {
    const d = round(round(now, 1) - round(then, 1), 1)
    return d ? line(d > 0, d > 0, `${Math.abs(d).toFixed(1)} points`) : same
  }
  if (m.unit === "count")
    return now === then
      ? same
      : line(now > then, now > then, `${Math.abs(now - then)} ${now > then ? "more" : "fewer"}`)
  const pct = Math.round((now / then - 1) * 100)
  return pct ? line(pct > 0, pct > 0, `${Math.abs(pct).toLocaleString("en-US")}%`) : same
}

function figure(m: Measure, p: Page, before: Page | undefined) {
  const now = num(p, m.key)
  const then = num(before, m.key)
  const name =
    m.loss && now !== null && now < 0
      ? m.name.replace("Loss", "Profit").replace("loss", "profit")
      : m.name
  const was =
    then === null
      ? ""
      : `${show(then, m.unit)}${m.loss && now !== null && then < 0 !== now < 0 ? (then < 0 ? " profit" : " loss") : ""} a year ago`
  return (
    `<div class="top"><span>${name}</span>${tag(m.basis)}</div>` +
    (now === null
      ? `<div class="unknown">Not confirmed</div>`
      : `<div class="num">${show(now, m.unit)}</div>${then === null ? "" : change(m, now, then)}`) +
    (was ? `<div class="was">${was}</div>` : "")
  )
}

const M = {
  revenue: { key: "revenue_gaap", name: "Revenue", basis: "gaap", unit: "money" },
  margin: { key: "gross_margin_gaap", name: "Gross margin", basis: "gaap", unit: "percent" },
  marginAdj: {
    key: "gross_margin_non_gaap",
    name: "Gross margin",
    basis: "non-gaap",
    unit: "percent",
  },
  net: { key: "net_loss_gaap", name: "Net loss", basis: "gaap", unit: "money", loss: true },
  share: {
    key: "loss_per_share_gaap",
    name: "Loss per share",
    basis: "gaap",
    unit: "share",
    loss: true,
  },
  ebitda: {
    key: "adj_ebitda_loss_non_gaap",
    name: "Adj. EBITDA loss",
    basis: "non-gaap",
    unit: "money",
    loss: true,
  },
  backlog: { key: "backlog", name: "Backlog", basis: "", unit: "money" },
  cash: { key: "cash_and_securities", name: "Cash and securities", basis: "", unit: "money" },
  launches: { key: "launches", name: "Electron launches", basis: "", unit: "count" },
} satisfies Record<string, Measure>

function segments(p: Page, before: Page | undefined) {
  const parts = [
    ["Space Systems", "space_systems_revenue", "space"],
    ["Launch Services", "launch_services_revenue", "launch"],
  ].map(([name, key, cls]) => ({ name, cls, now: num(p, key), then: num(before, key) }))
  if (parts.some((s) => s.now === null)) return ""
  const total = parts[0].now! + parts[1].now!
  const moved = (now: number, then: number | null) => {
    if (!then) return ""
    const pct = Math.round((now / then - 1) * 100)
    return pct
      ? `, ${pct > 0 ? "up" : "down"} ${Math.abs(pct).toLocaleString("en-US")}%`
      : ", no change"
  }
  return (
    `<div class="split-bar" aria-hidden="true">${parts.map((s) => `<i class="${s.cls}" style="width:${((s.now! / total) * 100).toFixed(1)}%"></i>`).join("")}</div>` +
    `<div class="split-key">${parts.map((s) => `<span class="${s.cls}">${s.name} <b>${show(s.now!, "money")}</b>${moved(s.now!, s.then)}</span>`).join("")}</div>`
  )
}

const tiles = (p: Page, before: Page | undefined) =>
  `<div class="tiles"><div class="tile-num lead">${figure(M.revenue, p, before)}${segments(p, before)}</div>` +
  `<div class="tile-num margins"><div>${figure(M.margin, p, before)}</div><div>${figure(M.marginAdj, p, before)}</div></div>` +
  [M.net, M.share, M.ebitda, M.backlog, M.cash, M.launches]
    .map((m) => `<div class="tile-num">${figure(m, p, before)}</div>`)
    .join("") +
  `</div>`

// ---------- trend charts ----------
const BASE = 178
const TOP = 26
const step = (range: number) => {
  const raw = range / 4
  const ten = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 2.5, 5, 10].map((k) => k * ten).find((k) => k >= raw)!
}
const grid = (ticks: number[], y: (v: number) => number, right: number) =>
  ticks
    .map(
      (v) =>
        `<line class="grid" x1="34" x2="${right}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="tick" x="27" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${v < 0 ? "−" : ""}${Math.abs(v)}</text>`,
    )
    .join("")
const quarterOf = (p: Page) => path.posix.basename(p.src, ".md")
const dates = (ps: Page[], x: (i: number) => number) =>
  ps
    .map((p, i) => {
      const [year, q] = quarterOf(p).split(" ")
      const at = `x="${x(i).toFixed(1)}" text-anchor="middle"`
      return `<text class="tick${i === ps.length - 1 ? " on" : ""}" ${at} y="196">${q}</text>${i === 0 || q === "Q1" ? `<text class="tick" ${at} y="212">${year}</text>` : ""}`
    })
    .join("")

function revenueChart(ps: Page[], before: Page | undefined) {
  const vals = ps.map((p) => num(p, M.revenue.key))
  const most = Math.max(...vals.map((v) => v ?? 0))
  const s = step(most)
  const max = Math.ceil((most * 1.04) / s) * s
  const y = (v: number) => BASE - (v / max) * (BASE - TOP)
  const slot = 342 / ps.length
  const x = (i: number) => 34 + slot * (i + 0.5)
  const bars = vals
    .map((v, i) => {
      if (v === null) return ""
      const now = i === ps.length - 1
      const h = Math.max(4, BASE - y(v))
      return (
        `<path class="${now ? "bar-now" : "bar-then"}" d="M${(x(i) - 12).toFixed(1)} ${BASE}v-${(h - 4).toFixed(1)}q0-4 4-4h16q4 0 4 4v${(h - 4).toFixed(1)}z"><title>${quarterOf(ps[i])}: ${show(v, "money")}</title></path>` +
        (now || ps[i] === before
          ? `<text class="value" x="${x(i).toFixed(1)}" y="${(BASE - h - 7).toFixed(1)}" text-anchor="middle">${v.toFixed(1)}</text>`
          : "")
      )
    })
    .join("")
  const ticks = Array.from({ length: Math.round(max / s) + 1 }, (_, i) => round(i * s, 2))
  return `<svg viewBox="0 0 380 218" role="img" aria-label="Bar chart of quarterly revenue. The numbers are in the table below.">${grid(ticks, y, 376)}${bars}${dates(ps, x)}</svg>`
}

function marginChart(ps: Page[]) {
  // one very low early quarter would squash the rest of the line flat, so leave it off and say so
  const tooLow = (p: Page) =>
    p !== ps.at(-1) && Math.min(num(p, M.margin.key) ?? 0, num(p, M.marginAdj.key) ?? 0) < -50
  const lines = [M.marginAdj, M.margin].map((m) => ({
    m,
    vals: ps.map((p) => (tooLow(p) ? null : num(p, m.key))),
  }))
  const left = ps.filter(tooLow)
  const note = left.length
    ? `<p class="small">Too low to show: ${left.map((p) => `${quarterOf(p)}, at ${show(num(p, M.margin.key)!, "percent")} GAAP and ${show(num(p, M.marginAdj.key)!, "percent")} non-GAAP`).join("; ")}.</p>`
    : ""
  const all = lines.flatMap((l) => l.vals).filter((v) => v !== null)
  const s = Math.max(10, step(Math.max(...all) - Math.min(...all)))
  const low = Math.floor(Math.min(...all) / s) * s
  const top = Math.max(low + 2 * s, Math.ceil(Math.max(...all) / s) * s)
  const y = (v: number) => BASE - ((v - low) / (top - low)) * (BASE - TOP)
  const gap = ps.length > 1 ? 248 / (ps.length - 1) : 0
  const x = (i: number) => 48 + i * gap
  const ends = lines.map((l) => (l.vals.at(-1) === null ? null : y(l.vals.at(-1)!) + 5))
  // keep the two end labels at least a line apart
  if (ends[0] !== null && ends[1] !== null && Math.abs(ends[0] - ends[1]) < 17) {
    const mid = (ends[0] + ends[1]) / 2
    const way = ends[0] <= ends[1] ? 1 : -1
    ends[0] = mid - 8.5 * way
    ends[1] = mid + 8.5 * way
  }
  const drawn = lines
    .map(({ m, vals }, k) => {
      let pen = "M"
      const d = vals.map((v, i) => {
        if (v === null) return ((pen = "M"), "")
        const part = `${pen}${x(i).toFixed(1)} ${y(v).toFixed(1)}`
        pen = "L"
        return part
      })
      const name = m.basis === "gaap" ? "GAAP" : "Non-GAAP"
      const cls = m.basis === "gaap" ? "gaap" : "non-gaap"
      return (
        `<path class="line ${cls}" d="${d.join("")}"/>` +
        vals
          .map((v, i) =>
            v === null
              ? ""
              : `<circle class="dot ${cls}" cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${i === ps.length - 1 ? 5 : 3.5}"><title>${quarterOf(ps[i])}, ${name}: ${show(v, "percent")}</title></circle>`,
          )
          .join("") +
        (ends[k] === null
          ? ""
          : `<text class="value" x="310" y="${ends[k]!.toFixed(1)}">${show(vals.at(-1)!, "percent")}</text>`)
      )
    })
    .join("")
  const ticks = Array.from({ length: Math.round((top - low) / s) + 1 }, (_, i) => low + i * s)
  return (
    `<svg viewBox="0 0 380 218" role="img" aria-label="Line chart of GAAP and non-GAAP gross margin. The numbers are in the table below.">${grid(ticks, y, 304)}${drawn}${dates(ps, x)}</svg>` +
    note
  )
}

function trends(ps: Page[], before: Page | undefined) {
  const cell = (p: Page, m: Measure) => {
    const v = num(p, m.key)
    return `<td>${v === null ? "Not confirmed" : show(v, m.unit)}</td>`
  }
  return (
    `<div class="charts"><div><p class="chart-name">Revenue, $ millions</p>${tag("gaap")}${revenueChart(ps, before)}</div>` +
    `<div><p class="chart-name">Gross margin, %</p>${tag("gaap")}${tag("non-gaap")}${marginChart(ps)}</div></div>` +
    `<details class="numbers"><summary>Show the numbers</summary><table><thead><tr><th scope="col">Quarter</th><th scope="col">Revenue (GAAP)</th><th scope="col">Gross margin (GAAP)</th><th scope="col">Gross margin (non-GAAP)</th></tr></thead><tbody>` +
    ps
      .map(
        (p) =>
          `<tr><th scope="row">${quarterOf(p)}</th>${cell(p, M.revenue)}${cell(p, M.margin)}${cell(p, M.marginAdj)}</tr>`,
      )
      .join("") +
    `</tbody></table></details>`
  )
}

// ---------- guidance ----------
type Guided = {
  key: string
  actual: string
  name: string
  basis: Basis
  unit: "money" | "percent"
  kind: "more is better" | "cost" | "loss"
}
const GUIDED: Guided[] = [
  {
    key: "next_revenue_gaap",
    actual: M.revenue.key,
    name: "Revenue",
    basis: "gaap",
    unit: "money",
    kind: "more is better",
  },
  {
    key: "next_gross_margin_gaap",
    actual: M.margin.key,
    name: "Gross margin",
    basis: "gaap",
    unit: "percent",
    kind: "more is better",
  },
  {
    key: "next_gross_margin_non_gaap",
    actual: M.marginAdj.key,
    name: "Gross margin",
    basis: "non-gaap",
    unit: "percent",
    kind: "more is better",
  },
  {
    key: "next_operating_expenses_gaap",
    actual: "operating_expenses_gaap",
    name: "Operating expenses",
    basis: "gaap",
    unit: "money",
    kind: "cost",
  },
  {
    key: "next_operating_expenses_non_gaap",
    actual: "operating_expenses_non_gaap",
    name: "Operating expenses",
    basis: "non-gaap",
    unit: "money",
    kind: "cost",
  },
  {
    key: "next_adj_ebitda_loss_non_gaap",
    actual: M.ebitda.key,
    name: "Adj. EBITDA loss",
    basis: "non-gaap",
    unit: "money",
    kind: "loss",
  },
]
/** "270 to 290" -> [270, 290], and a single number "13" -> [13, 13] */
function range(p: Page | undefined, key: string): [number, number] | null {
  const m = String(p?.data[key] ?? "").match(/^\s*(-?[\d.]+)\s*(?:(?:to|–)\s*(-?[\d.]+)\s*)?$/)
  return m ? [+m[1], +(m[2] ?? m[1])] : null
}
const showRange = ([lo, hi]: [number, number], unit: Guided["unit"]) => {
  const one = (n: number) =>
    `${n < 0 ? "−" : ""}${unit === "money" ? "$" : ""}${Math.abs(n)}${unit === "money" ? " M" : "%"}`
  if (lo === hi) return one(lo)
  if (lo < 0) return `${one(lo)} to ${one(hi)}`
  return unit === "money" ? `$${lo}–${hi} M` : `${lo}–${hi}%`
}

function verdict(kind: Guided["kind"], v: number, [lo, hi]: [number, number]): [string, string] {
  // guidance is given in round numbers, so a result within a hair of either end is at that end, not outside it
  const near = (end: number) => Math.abs(v - end) <= Math.min(0.5, Math.abs(end) * 0.02)
  if (near(hi) && v >= hi - 0.05) return ["", lo === hi ? "As guided" : "Top of range"]
  if (v >= lo && v <= hi) return ["", "Within range"]
  if (near(lo)) return ["", lo === hi ? "As guided" : "Bottom of range"]
  const above = v > hi
  if (kind === "cost") return above ? ["bad", "Higher costs"] : ["good", "Lower costs"]
  if (kind === "loss") return above ? ["bad", "Bigger loss"] : ["good", "Smaller loss"]
  const what = lo === hi ? "guidance" : "range"
  return above ? ["good", `Above ${what}`] : ["bad", `Below ${what}`]
}

function strip(v: number, [lo, hi]: [number, number]) {
  const from = Math.min(lo, v)
  const to = Math.max(hi, v)
  const pad = Math.max(to - from, hi - lo) * 0.28
  const at = (n: number) => 6 + ((n - from + pad) / (to - from + 2 * pad)) * 148
  return `<svg width="160" height="22" viewBox="0 0 160 22" aria-hidden="true"><line class="rail" x1="0" x2="160" y1="11" y2="11"/><rect class="band" x="${at(lo).toFixed(1)}" y="4" width="${Math.max(4, at(hi) - at(lo)).toFixed(1)}" height="14" rx="3"/><circle class="result" cx="${at(v).toFixed(1)}" cy="11" r="6"/></svg>`
}

function guidance(p: Page, last: Page) {
  const month = new Date(String(last.data.date).slice(0, 10) + "T00:00:00Z").toLocaleDateString(
    "en-US",
    { month: "short", timeZone: "UTC" },
  )
  const rows = GUIDED.map((g) => {
    const r = range(last, g.key)
    if (!r) return ""
    const v = num(p, g.actual)
    const [cls, text] = v === null ? ["", "Not confirmed"] : verdict(g.kind, v, r)
    const label = showRange(r, g.unit)
    return `<tr><th scope="row">${g.name}<br>${tag(g.basis)}<span class="narrow">Guided ${label}</span></th><td class="wide-only">${label}</td><td class="wide-only">${v === null ? "" : strip(v, r)}</td><td><b>${v === null ? "" : show(v, g.unit)}</b><span class="narrow ${cls}">${text}</span></td><td class="wide-only ${cls}">${text}</td></tr>`
  }).join("")
  return rows
    ? `<table class="guidance"><thead><tr><th scope="col">Measure</th><th scope="col" class="wide-only">Guided in ${month}</th><th scope="col" class="wide-only">Range and result</th><th scope="col">Actual</th><th scope="col" class="wide-only">Result</th></tr></thead><tbody>${rows}</tbody></table>`
    : ""
}
function nextGuidance(p: Page) {
  const cells = GUIDED.map((g) => {
    const r = range(p, g.key)
    return r ? `<div><b>${showRange(r, g.unit)}</b>${g.name}<br>${tag(g.basis)}</div>` : ""
  }).join("")
  return cells ? `<div class="next-guide">${cells}</div>` : ""
}

// ---------- links ----------
/** The Links section stays a plain list in Obsidian and becomes buttons here. */
function buttons(section: string) {
  const found: [string, string][] = []
  for (const m of section.matchAll(
    /\[([^\]]+)\]\((https?:[^)\s]+)\)|Webcast[^\n]*?(https?:\S+)/g,
  )) {
    const name = m[3]
      ? "Webcast"
      : m[1]
          .replace(/[\p{Extended_Pictographic}️]/gu, "")
          .replace(/Earnings Presentation/i, "Presentation")
          .replace(/Official Press Release/i, "Press release")
          .replace(/Financial Statement\s*/i, "")
          .trim() || "Financial statement"
    found.push([name, m[2] ?? m[3]])
  }
  // a filing or interview in the vault: "[[page|💰 Financial Statement 10-Q]]", "[[page|🎙️ Shareholder questions]]"
  const saved = [...section.matchAll(/\[\[([^\]|]+)\|[^\]]*?(10-[QK]|8-K|Shareholder questions)\]\]/g)].map(
    (m) => `[[${m[1]}|${m[2]}]]`,
  )
  const first = (n: string) => (n === "Press release" ? 0 : n === "Presentation" ? 1 : 2)
  found.sort((a, b) => first(a[0]) - first(b[0]))
  if (!found.length && !saved.length) return ""
  const outside = found
    .map(([n, u]) => `<a data-no-popover="true" href="${esc(u)}">${esc(n)}</a>`)
    .join("")
  return `<div class="doc-links">${outside}${saved.length ? `\n\n${saved.join("\n")}\n\n` : ""}</div>`
}

// ---------- transcript ----------
/** A turn with no speaker yet (who = "") belongs to whoever spoke last. `topic` is a heading shown above the turn. */
type Turn = { who: string; note: string; time: string; text: string; qa: boolean; topic: string }

const isQA = (heading: string) => /^(Q&A|Questions?\b)/i.test(heading)
const isOperator = (who: string) => /\boperator\b/i.test(who)
/** "Sir Peter Beck" and "Adam C. Spice" are still Peter Beck and Adam Spice. */
const companyRole = (who: string) => COMPANY[who.replace(/^Sir /, "").replace(/ [A-Z]\. /, " ")]
/** Splits "Jane Doe (Some Bank)" or "Jane Doe (02:20)" into a name and a note or time. */
function speaker(heading: string) {
  const m = heading.trim().match(/^(.*?)\s*(?:\(([^)]*)\))?$/)!
  const timed = /^\d[\d:]*$/.test(m[2] ?? "")
  return { who: m[1], time: timed ? m[2] : "", note: timed ? "" : (m[2] ?? "") }
}

/** Most transcripts: one "### Name" heading per speaker. */
function headedTurns(section: string): { intro: string; list: Turn[] } {
  const [intro, ...blocks] = section.split(/^### +/m)
  const list: Turn[] = []
  let qa = false
  for (const block of blocks) {
    const [head, ...rest] = block.split("\n")
    const text = rest.join("\n").trim()
    if (isQA(head.trim())) {
      qa = true
      continue
    }
    if (!text) continue
    const s = speaker(head)
    const last = list.at(-1)
    // a heading that is only a time carries on with the same speaker
    if (!s.who && last) last.text += `\n\n<span class="at">${s.time}</span>\n\n${text}`
    else list.push({ ...s, text, qa, topic: "" })
  }
  return { intro: intro.trim(), list }
}

/** Some transcripts: headings are topics, and speakers are bold, as in "[0:35:04] **Jane Doe (Some Bank):** Thanks." */
const BOLD_SPEAKER = /^(?:\[([\d:]+)\]\s*)?\*\*([^*:]+)(?::\*\*|\*\*:)[ \t]*(.*)$/
function topicTurns(section: string): { intro: string; list: Turn[] } {
  const list: Turn[] = []
  const intro: string[] = []
  let qa = false
  let topic = ""
  for (const line of section.split("\n")) {
    const heading = line.match(/^#{3,4} +(.*)$/)
    const m = line.match(BOLD_SPEAKER)
    if (heading) {
      if (isQA(heading[1].trim())) qa = true
      else topic = heading[1].trim()
    } else if (m) {
      list.push({ ...speaker(m[2]), time: m[1] ?? "", text: m[3], qa, topic })
      topic = ""
    } else if (topic && line.trim()) {
      list.push({ who: list.at(-1)?.who ?? "", note: "", time: "", text: line, qa, topic })
      topic = ""
    } else if (list.length) list.at(-1)!.text += "\n" + line
    else intro.push(line)
  }
  for (const t of list)
    t.text = t.text.trim().replace(/^\[([\d:]+)\]\s*/gm, '<span class="at">$1</span> ')
  return { intro: intro.join("\n").trim(), list: list.filter((t) => t.text) }
}

function transcript(section: string) {
  const bold = section.split("\n").filter((l) => BOLD_SPEAKER.test(l)).length
  const { intro, list } = bold > 5 ? topicTurns(section) : headedTurns(section)
  if (!list.length) return section.trim()
  const ids = new Map<string, string>()
  const firms = new Map<string, string>()
  let introduced = "" // the firm in the operator's last introduction
  const say = (t: Turn) => {
    const operator = isOperator(t.who)
    const analyst = t.qa && !operator && (Boolean(t.note) || !companyRole(t.who))
    if (operator) {
      // "The next question comes from Jane Doe with Some Bank."
      const m = [
        ...t.text.matchAll(
          /(?:(?:comes?|is) from|goes? (?:first )?to|up is|up here from) (?:the line of )?(.+?)(?: with| from| of| at|,) ([^.,]+?)\./g,
        ),
      ].at(-1)
      introduced = m ? m[2].trim() : ""
    }
    let id = ""
    if (analyst && !ids.has(t.who)) {
      id =
        "question-" +
        t.who
          .normalize("NFD")
          .toLowerCase()
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z]+/g, "-")
          .replace(/^-|-$/g, "")
      ids.set(t.who, id)
      firms.set(t.who, t.note || introduced || "Analyst")
      introduced = ""
    }
    const role = analyst ? firms.get(t.who) : operator ? "" : (companyRole(t.who) ?? t.note)
    const under = [role, t.time].filter(Boolean).join(", ")
    const cls = analyst ? " asks" : operator ? " operator" : ""
    const topic = t.topic ? `#### ${t.topic}\n\n` : ""
    return `${topic}<div class="say${cls}"${id ? ` id="${id}"` : ""}>\n<div class="who"><b>${esc(t.who)}</b>${under ? `<span>${esc(under)}</span>` : ""}</div>\n<div class="words">\n\n${t.text}\n\n</div>\n</div>`
  }
  const remarks = list
    .filter((t) => !t.qa)
    .map(say)
    .join("\n\n")
  const questions = list
    .filter((t) => t.qa)
    .map(say)
    .join("\n\n")
  const bar = questions
    ? `<div class="jump"><a data-no-popover="true" class="to-qa" href="#qa">Jump to the Q&amp;A</a><a data-no-popover="true" href="#prepared-remarks">Prepared remarks</a></div>\n\n`
    : ""
  const people = ids.size
    ? `<p class="ask-label">Go straight to a question from:</p><div class="askers">${[...ids].map(([n, id]) => `<a data-no-popover="true" href="#${id}">${esc(n)}</a>`).join("")}</div>\n\n`
    : ""
  return (
    `<div class="transcript">\n\n${bar}${intro ? intro + "\n\n" : ""}### Prepared remarks\n\n${remarks}` +
    (questions ? `\n\n### Q&A\n\n${people}${questions}` : "") +
    `\n\n</div>`
  )
}

// ---------- the share picture (scripts/share-card.ts): the same numbers as the tiles, as plain words ----------
/** A change as the tiles show it, without its arrow: "73%", "$0.07 smaller loss". */
function changeWords(m: Measure, p: Page, before: Page | undefined) {
  const [now, then] = [num(p, m.key), num(before, m.key)]
  if (now === null || then === null) return null
  const html = change(m, now, then)
  return { text: html.replace(/<[^>]+>/g, "").trim(), good: html.includes("change good"), up: html.includes("M5.5 1 "), same: !/good|bad/.test(html) }
}
function cardOf(p: Page, before: Page | undefined, trend: Page[]): Card {
  const [year, q] = quarterOf(p).split(" ")
  const tile = (m: Measure): CardTile => {
    const v = num(p, m.key)
    const name = m.loss && v !== null && v < 0 ? m.name.replace("Loss", "Profit").replace("loss", "profit") : m.name
    const c = changeWords(m, p, before)
    const basis = m.basis === "gaap" ? "GAAP" : m.basis === "non-gaap" ? "Non-GAAP" : ""
    // "up 3.4 points in a year", "44% bigger loss in a year": the words that the arrow on the page stands for
    const moved = !c || c.same ? "" : `${m.loss ? c.text.replace("From", "from") : `${c.up ? "up" : "down"} ${c.text}`} in a year`
    return {
      label: name,
      value: v === null ? "Not confirmed" : show(v, m.unit),
      under: [basis, moved].filter(Boolean).join(", ").replace(/^./, (ch) => ch.toUpperCase()) || undefined,
      words: v === null,
    }
  }
  const revenue = num(p, M.revenue.key)
  const grew = changeWords(M.revenue, p, before)
  const space = num(p, "space_systems_revenue")
  const launch = num(p, "launch_services_revenue")
  return {
    file: `quarter-${year}-${q.toLowerCase()}`,
    kind: "Quarterly report",
    title: `Rocket Lab ${q} ${year} results`,
    lede: String(p.data.headline).replace(/'/g, "’"),
    filed: `posted ${new Date(String(p.data.date).slice(0, 10) + "T00:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })}`,
    lead: {
      label: "Revenue, GAAP",
      value: revenue === null ? "Not confirmed" : show(revenue, "money"),
      change: grew && !grew.same ? { text: `${grew.text} from a year ago`, good: grew.good } : undefined,
      bar: space && launch ? { kept: space, part: launch, keptLabel: `Space Systems ${show(space, "money")}`, partLabel: `Launch Services ${show(launch, "money")}`, down: false, colors: ["var(--q-now)", "var(--q-launch)"] } : undefined,
    },
    panel: trend.length > 1 ? { label: "Revenue by quarter", figure: revenueFigure(trend) } : undefined,
    tiles: [tile(M.margin), tile(M.net), tile(M.ebitda), tile(M.backlog)],
  }
}
/** The page's revenue chart, small enough for the panel: a bar for each quarter, with the first and the newest named. */
function revenueFigure(ps: Page[]): Figure {
  const { width, height } = PANEL
  const vals = ps.map((x) => num(x, M.revenue.key)!)
  const most = Math.max(...vals)
  const base = height - 26
  const slot = width / TREND_QUARTERS
  const from = width - slot * ps.length // with fewer quarters, the newest one still ends at the right
  const bars = vals.map((v, i) => {
    const tall = Math.max(3, (v / most) * (base - 26))
    return { x: from + i * slot + 4, y: base - tall, tall, v }
  })
  const label = (i: number, anchor?: "end"): Figure["labels"][number] => ({ x: anchor ? width - 4 : bars[i].x, y: base + 5, text: quarterOf(ps[i]), size: 16, color: "var(--gray)", anchor })
  const mid = (i: number) => bars[i].x + (slot - 8) / 2
  return {
    width,
    height,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${bars.map((b, i) => `<rect x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${(slot - 8).toFixed(1)}" height="${b.tall.toFixed(1)}" rx="3" fill="var(--${i === bars.length - 1 ? "q-now" : "q-then"})"/>`).join("")}</svg>`,
    labels: [
      ...(ps.length > 3 ? [label(0)] : []),
      label(ps.length - 1, "end"),
      ...[...new Set(ps.length > 3 ? [0, ps.length - 1] : [ps.length - 1])].map((i) => ({ x: mid(i), y: bars[i].y - 22, text: String(Math.round(vals[i])), size: 16, bold: true, anchor: "middle" as const })),
    ],
  }
}

// ---------- the page ----------
export function createEarnings(pages: Page[], site: { url: (p: any) => string; shares: () => Shares }) {
  const quarters = pages
    .filter((p) => p.src.startsWith(FOLDER) && /^\d{4} Q\d$/.test(quarterOf(p)))
    .sort((a, b) => a.src.localeCompare(b.src))
  const at = (name: string) => quarters.find((p) => quarterOf(p) === name)

  return {
    applies: (p: Page) => quarters.includes(p) && Boolean(p.data.headline),
    build(p: Page, body: string, data: Record<string, any>) {
      const i = quarters.indexOf(p)
      const [year, q] = quarterOf(p).split(" ")
      const yearAgo = `${+year - 1} ${q}`
      const before = at(yearAgo) ?? olderYear(p)
      const last = quarters[i - 1]
      const next = quarters[i + 1]
      const after = q === "Q4" ? `${+year + 1} Q1` : `${year} Q${+q[1] + 1}`

      const sections = new Map<string, string>()
      for (const s of body.split(/^## +/m).slice(1)) {
        const cut = s.indexOf("\n")
        sections.set(s.slice(0, cut).trim().toLowerCase(), s.slice(cut + 1).trim())
      }
      const take = (name: string) => sections.get(name) ?? ""
      const trend = quarters
        .slice(0, i + 1)
        .filter((x) => num(x, M.revenue.key) !== null)
        .slice(-TREND_QUARTERS)
      const compared = num(before, M.revenue.key) !== null ? `Arrows compare with ${yearAgo}. ` : ""
      const small = [compared + (p.data.key_numbers_note ?? "")]
        .map((s) => s.trim())
        .filter(Boolean)

      const part = (title: string, html: string) => (html ? `## ${title}\n\n${html}\n` : "")
      const link = (to: Page | undefined, text: string) =>
        to ? `[[${quarterOf(to)}|${text}]]` : ""
      const summary = take("summary")
      const headline = String(p.data.headline).replace(/'/g, "’")
      const share = site.shares().add(p, data, {
        card: cardOf(p, before, trend),
        key: `quarter ${quarterOf(p)}`,
        text: `Rocket Lab ${q} ${year} results. ${headline}`,
        description: headline,
        to: site.url(p),
      })
      return (
        [
          `<div class="quarter-nav">\n\n${[link(last, `← ${last ? quarterOf(last) : ""}`) || `<span>First quarter</span>`, link(next, `${next ? quarterOf(next) : ""} →`) || `<span>Latest quarter</span>`].join("\n\n")}\n\n</div>`,
          `<p class="lede">${esc(p.data.headline)}</p>`,
          buttons(take("links")),
          part(
            "Key numbers",
            `${share}${tiles(p, before)}` + small.map((s) => `<p class="small">${esc(s)}</p>`).join(""),
          ),
          trend.length > 1 ? part("Trends", trends(trend, before)) : "",
          last ? part("Guidance and actual", guidance(p, last)) : "",
          part(`Guidance for ${after}`, nextGuidance(p)),
          part("Key events", take("key events").replace(/(\$[\d.]+) ([MB])\b/g, "$1\u00a0$2")),
          summary
            ? `<details class="written"><summary>Read the full written summary</summary>\n\n${summary}\n\n</details>`
            : "",
          part("Webcast", take("webcast")),
          part("Transcript", transcript(take("transcript"))),
        ]
          .filter(Boolean)
          .join("\n\n") + "\n"
      )
    },
  }
}
