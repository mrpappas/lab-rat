/**
 * Builds the four launch lists: Launches, Launches By Year, Launches By Quarter and Launches Trailing.
 * They share one list with filters. On Launches the chart is a view of that list, called Calendar. On the others it is above the list.
 * In the vault they stay Dataview tables.
 */
import { flightName, type Flight } from "./emblem"
import type { Shares } from "./share"
import { FIGURE, type Card, type Figure } from "./share-card"
import { readUpcoming, missionName } from "./upcoming"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Launch = { p: Page; no: string; name: string; date: string; flown: boolean; ok: boolean; customer: string; vehicle: string }
type Site = { url: (dest: string) => string; flights: Map<any, Flight>; launches: Launch[]; pages: Page[]; shares: Shares }

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const DAY = 864e5
const at = (d: string) => Date.parse(d.slice(0, 10) + "T00:00:00Z")
const show = (d: string, year = true) => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}${year ? `, ${d.slice(0, 4)}` : ""}`
const many = (n: number, one: string, more = one + "es") => `${n} ${n === 1 ? one : more}`
const tell = (n: number, lost: number) => `${many(n, "launch")}${lost ? `, ${lost} failed` : ""}`
const quarterOf = (d: string) => `${d.slice(0, 4)} Q${Math.ceil(+d.slice(5, 7) / 3)}`
const list = (v: unknown): string[] => (Array.isArray(v) ? v : v ? [v] : []).map(String)
const PAGES = {
  "Launches.md": "All launches",
  "Launch/Launches By Year.md": "By year",
  "Launch/Launches By Quarter.md": "By quarter",
  "Launch/Launches Trailing.md": "Last 12 months",
} as const // "Upcoming" is in lists.ts, because it has its own list
type Src = keyof typeof PAGES

export function createLaunchLists(site: Site) {
  const all = site.launches
  const flown = all.filter((l) => l.flown).sort((a, b) => a.date.localeCompare(b.date))
  const coming = all.filter((l) => !l.flown)
  const newest = flown.at(-1)!
  const lastYear = newest.date.slice(0, 4)
  /** The day the site is built. */
  const built = new Date().toISOString().slice(0, 10)
  const years = Array.from({ length: +lastYear - +flown[0].date.slice(0, 4) + 1 }, (_, i) => String(+flown[0].date.slice(0, 4) + i))
  const inYear = (y: string) => flown.filter((l) => l.date.startsWith(y))
  const rate = (ls: Launch[]) => `${Math.round((ls.filter((l) => l.ok).length / ls.length) * 1000) / 10}%`
  const rocket = (l: Launch) => site.flights.get(l.p)!.rocket || "Unknown"
  const url = (l: Launch) => site.url(l.p.dest)
  const patch = (l: Launch) => `<img src="/assets/patches/${l.no}.webp" alt="" loading="lazy">`
  const label = (l: Launch) => `${l.name}, ${show(l.date)}${l.ok ? "" : ", failed"}`
  const partner = new Map(site.pages.filter((p) => p.src.startsWith("Organization/Partners/")).map((p) => [p.src.split("/").pop()!.slice(0, -3), p]))
  /** "[[EchoStar|EchoStar (Confidential)]]" -> the partner's page and the words to show */
  const customers = (l: Launch) =>
    list(l.p.data.customer).map((c) => {
      const [, page, words] = c.match(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/) ?? [, "", ""]
      return { name: page || (/^(unknown\*?|n\/a|confidential customer)$/i.test(c) ? "Not disclosed" : c), words: words || page || (/^n\/a$/i.test(c) ? "Test flight" : "Not disclosed"), to: partner.get(page!) }
    })
  const place = (l: Launch) => String(l.p.data.location ?? "").match(/Launch Complex \d+/)?.[0] ?? ""

  // ---------- tiles ----------
  const tile = (name: string, num: string, under: string, cls = "") =>
    `<div class="tile-num${cls}"><div class="top"><span>${name}</span></div><div class="num">${num}</div><div class="was">${under}</div></div>`
  function summary() {
    const streak = flown.length - 1 - flown.findLastIndex((l) => !l.ok)
    const lastLoss = flown.findLast((l) => !l.ok)
    const now = inYear(lastYear).length
    const before = Math.max(...years.slice(0, -1).map((y) => inYear(y).length))
    const of = (r: string) => flown.filter((l) => rocket(l) === r).length
    return `<div class="tiles ll-tiles">${[
      tile("Launches", String(flown.length), (["Electron", "HASTE", "Neutron"] as const).filter(of).map((r) => `${of(r)} ${r}`).join(", "), " lead"),
      tile("Success rate", rate(flown), `${flown.filter((l) => l.ok).length} of ${flown.length} launches`),
      tile("Successes in a row", String(streak), lastLoss ? `Since <a href="${url(lastLoss)}">${esc(lastLoss.name)}</a> in ${MONTHS[+lastLoss.date.slice(5, 7) - 1]} ${lastLoss.date.slice(0, 4)}` : ""),
      tile(`Launches in ${lastYear}`, String(now), now > before ? `A record. The most before was ${before}` : `The record is ${before}`),
    ].join("")}</div>`
  }

  // ---------- charts ----------
  /** A share picture with one of the charts below (scripts/share-card.ts). */
  const chartCard = (file: string, title: string, lede: string, figure: Figure): Card => ({ file, kind: `As of ${show(newest.date)}`, title, lede, filed: "", accent: "launch", figure, tiles: [] })
  /** Every launch as its patch, in the month it flew. It is the Calendar view of the list on the Launches page, so it starts hidden. */
  function calendar() {
    const most = (m: number) => Math.max(...years.map((y) => inYear(y).filter((l) => +l.date.slice(5, 7) === m).length))
    return `<div class="ll-when" role="group" aria-label="Every launch so far, by year and month" hidden><div class="ll-cal" style="--cols:${MONTHS.map((_, m) => `minmax(0,${Math.max(2, Math.min(3, most(m + 1)))}fr)`).join(" ")}"><span></span>${MONTHS.map((m) => `<span class="m">${m}<i>${m[0]}</i></span>`).join("")}${years
      .toReversed()
      .map((y) => `<b>${y}</b>${MONTHS.map((_, m) => `<div>${inYear(y).filter((l) => +l.date.slice(5, 7) === m + 1).map((l) => `<a data-no-popover="true" href="${url(l)}"${l.ok ? "" : ` class="lost"`} title="${esc(label(l))}" aria-label="${esc(label(l))}">${patch(l)}</a>`).join("")}</div>`).join("")}`)
      .join("")}</div><p class="small">Faded patches with a red ring are launches that failed.</p></div>`
  }
  /** One line a year, climbing a step at each launch. The same chart is the page's share picture, at that picture's size. */
  function race(p: Page, data: Record<string, any>) {
    const page = raceChart(760, 380)
    const now = inYear(lastYear).length
    const heading = `${many(now, "launch")} in ${lastYear} so far`
    const before = Math.max(...years.slice(0, -1).map((y) => inYear(y).length))
    const versus = now > before ? `the most in any year; the record before was ${before}` : `the record is ${before}`
    const card = chartCard("launches-by-year", "The race through the year", `Rocket Lab launches, one line for each year and one step for each launch. ${heading}, ${versus}.`, raceChart(FIGURE.width, FIGURE.height).figure)
    const text = `Rocket Lab launches by year: ${heading}, ${versus}`
    const share = site.shares.add(p, data, { card, key: "launches by year", text, description: `${text}.`, to: `${site.url(p.dest)}#the-race-through-the-year` })
    return `## The race through the year\n\n${share}<div class="charts ll-race">${page.svg}</div><p class="small">Each step up is a launch. The thin lines are ${years[0]} to ${years.at(-5)}.</p>\n`
  }
  function raceChart(W: number, H: number) {
    const L = 34, R = 64, T = 14, B = 30 // prettier-ignore
    const top = Math.ceil((Math.max(...years.map((y) => inYear(y).length)) + 1) / 5) * 5
    const x = (d: string) => L + ((at(d) - at(d.slice(0, 4) + "-01-01")) / (366 * DAY)) * (W - L - R)
    const y = (n: number) => H - B - (n / top) * (H - T - B)
    const grid = Array.from({ length: top / 5 + 1 }, (_, i) => i * 5).map((n) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(n)}" y2="${y(n)}"/><text class="tick" x="${L - 8}" y="${y(n) + 4}" text-anchor="end">${n}</text>`).join("") // prettier-ignore
    const months = MONTHS.map((m, i) => `<text class="tick" x="${x(`2024-${String(i + 1).padStart(2, "0")}-01`).toFixed(1)}" y="${H - 8}">${m}</text>`).join("")
    // labels for the busiest recent years, kept a line apart
    const named = years.slice(-4)
    let floor = Infinity
    const spot = new Map(named.map((yr) => [yr, y(inYear(yr).length) + 5] as const).sort((a, b) => b[1] - a[1]).map(([yr, v]) => [yr, (floor = Math.min(v, floor - 22))])) // prettier-ignore
    const lines = years
      .map((yr) => {
        const ls = inYear(yr)
        const end = yr === lastYear ? x(newest.date) : W - R
        const d = `M${L} ${y(0)}` + ls.map((l, i) => `H${x(l.date).toFixed(1)}V${y(i + 1).toFixed(1)}`).join("") + `H${end.toFixed(1)}`
        const cls = yr === lastYear ? "now" : named.includes(yr) ? "near" : "far"
        return `<path class="${cls}" d="${d}"><title>${yr}: ${many(ls.length, "launch")}</title></path>` + (spot.has(yr) ? `<text class="value ${cls}" x="${W - R + 8}" y="${spot.get(yr)!.toFixed(1)}">${yr}</text>` : "")
      })
      .join("")
    // the same chart for a picture: the words are set by share-card.ts, which has the fonts
    const INK: Record<string, string> = { now: "var(--c-launch)", near: "var(--gray)", far: "var(--ns-ghost)" }
    const bare = (grid + lines)
      .replace(/<text[\s\S]*?<\/text>/g, "")
      .replace(/<title>[\s\S]*?<\/title>/g, "")
      .replace(/class="grid"/g, 'stroke="var(--tile)" stroke-width="1"')
      .replace(/class="(now|near|far)"/g, (_, k: string) => `fill="none" stroke="${INK[k]}" stroke-width="${k === "now" ? 5 : 2.5}" stroke-linejoin="round"`)
    const labels: Figure["labels"] = [
      ...Array.from({ length: top / 5 + 1 }, (_, i) => ({ x: L - 8, y: y(i * 5) - 10, text: String(i * 5), size: 16, color: "var(--gray)", anchor: "end" as const })),
      ...MONTHS.map((m, i) => ({ x: x(`2024-${String(i + 1).padStart(2, "0")}-01`), y: H - 24, text: m, size: 16, color: "var(--gray)" })),
      ...[...spot].map(([yr, v]) => ({ x: W - R + 10, y: v - 18, text: yr, size: yr === lastYear ? 21 : 18, bold: true, color: yr === lastYear ? "var(--a-launch)" : "var(--gray)" })),
    ]
    const figure: Figure = { width: W, height: H, labels, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${bare}</svg>` }
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart: how the number of launches grew through each year. The totals are in the bars above.">${grid}${months}${lines}</svg>`
    return { svg, figure }
  }
  function yearBars(p: Page, data: Record<string, any>) {
    const most = Math.max(...years.map((y) => inYear(y).length))
    const total = `${many(flown.length, "launch")} since ${years[0]}, ${inYear(lastYear).length} of them in ${lastYear}`
    const share = site.shares.add(p, data, { card: chartCard("launches-each-year", "Launches by year", `${total}. Hatched parts are launches that failed.`, yearFigure()), key: "launches each year", text: `Rocket Lab: ${total}`, to: site.url(p.dest), row: true, second: true })
    return `${share}<div class="f-years ll-years"><p class="chart-name">Launches by year</p><p>Select a year to see only its launches. Hatched parts are failures.</p><div>${years
      .map((y) => {
        const ls = inYear(y)
        const lost = ls.filter((l) => !l.ok).length
        return `<button type="button" data-set="year" data-value="${y}" aria-pressed="false" aria-label="${y}: ${many(ls.length, "launch")}${lost ? `, ${lost} failed` : ""}"><span>${ls.length}</span><i style="height:${Math.round((ls.length / most) * 130)}px">${lost ? `<em style="height:${Math.round((lost / ls.length) * 100)}%"></em>` : ""}</i><b>${y}</b></button>`
      })
      .join("")}</div></div>`
  }
  /** The bars for a picture, in the same colors as on the page. */
  function yearFigure(): Figure {
    const { width, height } = FIGURE
    const slot = width / years.length
    const wide = slot - 14
    const base = height - 34
    const most = Math.max(...years.map((y) => inYear(y).length))
    const labels: Figure["labels"] = []
    const bars = years.map((yr, i) => {
      const n = inYear(yr).length
      const lost = inYear(yr).filter((l) => !l.ok).length
      const tall = (n / most) * (base - 40)
      const [x, y, bad] = [i * slot + 7, base - tall, n ? (tall * lost) / n : 0]
      labels.push({ x: x + wide / 2, y: y - 34, text: String(n), size: 24, bold: true, anchor: "middle" }, { x: x + wide / 2, y: base + 7, text: yr, size: 20, bold: yr === lastYear, color: yr === lastYear ? "var(--a-launch)" : "var(--gray)", anchor: "middle" })
      return `<rect x="${x}" y="${y}" width="${wide}" height="${tall}" rx="4" fill="var(--c-launch)"${yr === lastYear ? "" : ` fill-opacity=".5"`}/>${bad ? `<rect x="${x}" y="${base - bad}" width="${wide}" height="${bad}" fill="var(--tile)"/><rect x="${x}" y="${base - bad}" width="${wide}" height="${bad}" fill="url(#lost)"/>` : ""}`
    })
    return { width, height, labels, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><defs><pattern id="lost" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="9" fill="var(--lost)"/></pattern></defs>${bars.join("")}</svg>` }
  }
  /** The grid of quarters for a picture: stronger color means more launches, as on the page. */
  function quarterFigure(count: Map<string, Launch[]>, most: number, first: string, last: string): Figure {
    const { width, height } = FIGURE
    const [left, right, head] = [84, 84, 28]
    const col = (width - left - right) / 4
    const row = (height - head) / years.length
    const size = Math.min(22, row - 10)
    const labels: Figure["labels"] = [...[1, 2, 3, 4].map((q) => ({ x: left + (q - 0.5) * col, y: 0, text: `Q${q}`, size: 18, color: "var(--gray)", anchor: "middle" as const })), { x: width, y: 0, text: "Year", size: 18, color: "var(--gray)", anchor: "end" }]
    const cells = years.toReversed().flatMap((yr, i) => {
      const top = head + i * row
      const line = top + row / 2 - size * 0.6
      labels.push({ x: 0, y: line, text: yr, size, bold: true }, { x: width, y: line, text: String(inYear(yr).length), size, bold: true, anchor: "end" })
      return [1, 2, 3, 4].map((q) => {
        const k = `${yr} Q${q}`
        const ls = count.get(k) ?? []
        const lost = ls.filter((l) => !l.ok).length
        if (k < first || k > last) return ""
        const mid = left + (q - 0.5) * col
        labels.push({ x: mid, y: line, text: String(ls.length), size, bold: !!ls.length, color: ls.length ? undefined : "var(--gray)", anchor: "middle" })
        if (lost) labels.push({ x: mid + 22, y: top + row / 2 - 9, text: `${lost} failed`, size: 15 })
        return ls.length ? `<rect x="${left + (q - 1) * col + 3}" y="${top + 2.5}" width="${col - 6}" height="${row - 5}" rx="5" fill="var(--c-launch)" fill-opacity="${(0.12 + (ls.length / most) * 0.5).toFixed(2)}"/>` : ""
      })
    })
    return { width, height, labels, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${cells.join("")}</svg>` }
  }
  function quarterGrid(p: Page, data: Record<string, any>) {
    const count = new Map<string, Launch[]>()
    for (const l of flown) count.set(quarterOf(l.date), [...(count.get(quarterOf(l.date)) ?? []), l])
    const most = Math.max(...[...count.values()].map((ls) => ls.length))
    const [first, last] = [quarterOf(flown[0].date), quarterOf(newest.date)]
    // the busiest quarter so far; when several share the record, only the number is given
    const busiest = [...count].filter(([, ls]) => ls.length === most).map(([k]) => k)
    const record = busiest.length === 1 ? `${busiest[0].replace(/(\d+) (Q\d)/, "$2 $1")} has the most, with ${most}` : `The most in one quarter is ${most}`
    const latest = `${many(count.get(last)!.length, "launch")} in ${last.replace(/(\d+) (Q\d)/, "$2 $1")} so far`
    const text = `Rocket Lab launches by quarter: ${latest}. ${record}`
    const share = site.shares.add(p, data, { card: chartCard("launches-by-quarter", "Launches by quarter", `${latest}. ${record}. Stronger color means more launches.`, quarterFigure(count, most, first, last)), key: "launches by quarter", text, description: `${text}.`, to: site.url(p.dest), row: true })
    return `${share}<div class="ll-quarters"><span></span>${[1, 2, 3, 4].map((q) => `<span class="m">Q${q}</span>`).join("")}<span class="m">Year</span>${years
      .toReversed()
      .map(
        (y) =>
          `<b>${y}</b>${[1, 2, 3, 4]
            .map((q) => {
              const k = `${y} Q${q}`
              const ls = count.get(k) ?? []
              const lost = ls.filter((l) => !l.ok).length
              if (!ls.length) return `<span class="none">${k < first || k > last ? "" : "0"}</span>`
              return `<button type="button" data-set="quarter" data-value="${k}" aria-pressed="false" style="--heat:${Math.round((ls.length / most) * 100)}%" aria-label="${k}: ${many(ls.length, "launch")}${lost ? `, ${lost} failed` : ""}">${ls.length}${lost ? `<small>${lost} failed</small>` : ""}</button>`
            })
            .join("")}<span class="sum">${inYear(y).length}</span>`,
      )
      .join("")}</div><p class="small">Stronger color means more launches. Select a quarter to see them.</p>`
  }
  /** Launches in the twelve months up to the start of each month, the newest launch and today. It ends today so that its last number is the one in the "Last 12 months" panel. */
  function rollChart(W: number, H: number) {
    const L = 34, R = 46, T = 22, B = 30 // prettier-ignore
    const ends: number[] = []
    for (let y = +years[0] + 1, m = 1; Date.UTC(y, m, 1) <= at(built); m === 12 ? (y++, (m = 1)) : m++) ends.push(Date.UTC(y, m, 1))
    // the end of the newest launch's day, so the line shows that launch, and the end of today
    for (const d of [newest.date, built]) if (!ends.includes(at(d) + DAY)) ends.push(at(d) + DAY)
    ends.sort((a, b) => a - b)
    const back = (t: number) => Date.UTC(new Date(t).getUTCFullYear() - 1, new Date(t).getUTCMonth(), new Date(t).getUTCDate())
    const vals = ends.map((t) => flown.filter((l) => at(l.date) < t && at(l.date) >= back(t)).length)
    const top = Math.ceil((Math.max(...vals) + 1) / 5) * 5
    const x = (t: number) => L + ((t - ends[0]) / (ends.at(-1)! - ends[0])) * (W - L - R)
    const y = (n: number) => H - B - (n / top) * (H - T - B)
    const line = vals.map((v, i) => `${i ? "L" : "M"}${x(ends[i]).toFixed(1)} ${y(v).toFixed(1)}`).join("")
    const grid = Array.from({ length: top / 5 + 1 }, (_, i) => i * 5).map((n) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(n)}" y2="${y(n)}"/><text class="tick" x="${L - 8}" y="${y(n) + 4}" text-anchor="end">${n}</text>`).join("") // prettier-ignore
    const marks = years.slice(1).filter((yr) => Date.UTC(+yr, 0, 1) >= ends[0]).map((yr) => [yr, x(Date.UTC(+yr, 0, 1))] as const) // prettier-ignore
    const words = marks.map(([yr, v]) => `<text class="tick" x="${v.toFixed(1)}" y="${H - 8}" text-anchor="middle">${yr}</text>`).join("")
    const [last, ex, ey] = [vals.at(-1)!, x(ends.at(-1)!), y(vals.at(-1)!)]
    const area = `${line}L${ex.toFixed(1)} ${y(0)}L${L} ${y(0)}z`
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Area chart of launches in the previous 12 months, from ${vals[0]} at first to ${last} now.">${grid}${words}<path class="area" d="${area}"/><path class="now" d="${line}"/><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="5"/><text class="value" x="${(ex + 10).toFixed(1)}" y="${(ey + 5).toFixed(1)}">${last}</text></svg>`
    // the same chart for a picture: the words are set by share-card.ts, which has the fonts
    const steps = Array.from({ length: top / 5 + 1 }, (_, i) => i * 5)
    const figure: Figure = {
      width: W,
      height: H,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${steps.map((n) => `<path d="M${L} ${y(n)}H${W - R}" stroke="var(--tile)"/>`).join("")}<path d="${area}" fill="var(--c-launch)" fill-opacity=".28"/><path d="${line}" fill="none" stroke="var(--a-launch)" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${ex}" cy="${ey}" r="8" fill="var(--a-launch)"/></svg>`,
      labels: [
        ...steps.map((n) => ({ x: L - 8, y: y(n) - 10, text: String(n), size: 16, color: "var(--gray)", anchor: "end" as const })),
        ...marks.map(([yr, v]) => ({ x: v, y: H - 24, text: yr, size: 16, color: "var(--gray)", anchor: "middle" as const })),
        { x: ex + 14, y: ey - 16, text: String(last), size: 26, bold: true },
      ],
    }
    return { svg, figure }
  }
  function rolling(p: Page, data: Record<string, any>) {
    return `## Trailing 12-month launches\n\n${shareTrailing(p, data)}<div class="charts ll-roll">${rollChart(760, 270).svg}</div><p class="small">Each point counts the launches in the 12 months before it. The line ends on ${show(built)}, when this page was last updated.</p>\n`
  }
  /** The three panels above that chart. The numbers are for the day the site was built, and the script in the browser counts them again for today, by the same rule. */
  const PERIODS = ([["30", "Last 30 days"], ["90", "Last 90 days"], ["365", "Last 12 months"]] as const).map(([d, name]) => {
    const age = (l: Launch) => Math.floor((at(built) - at(l.date)) / DAY)
    const count = (from: number, to: number) => flown.filter((l) => age(l) >= from && age(l) < to).length
    return { d, name, now: count(0, +d), prior: count(+d, +d * 2), before: `in the ${name.slice(5)} before` }
  })
  /** The Share button, on the line of the chart's heading. Its picture holds the panels and the chart, as on the page. */
  function shareTrailing(p: Page, data: Record<string, any>) {
    const { width, height } = FIGURE
    const [tall, gap] = [104, 12]
    const chart = rollChart(width, height - tall - gap)
    const wide = (width - 2 * gap) / 3
    const panels = PERIODS.map((k, i) => {
      const x = i * (wide + gap)
      // the last panel is filled, as on the page, where its launches are the ones listed
      const [ink, dim] = i === 2 ? ["var(--ink)", "var(--ink)"] : [undefined, "var(--gray)"]
      return {
        svg: `<rect x="${x}" width="${wide}" height="${tall}" rx="8" fill="var(--${i === 2 ? "c-launch" : "tile"})"/>`,
        labels: [
          { x: x + 18, y: 10, text: k.name, size: 18, bold: true, color: ink },
          { x: x + 18, y: 27, text: String(k.now), size: 40, bold: true, color: ink },
          { x: x + 18, y: 74, text: `${k.prior} ${k.before}`, size: 16, color: dim },
        ],
      }
    })
    const figure: Figure = {
      width,
      height,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${panels.map((k) => k.svg).join("")}<g transform="translate(0 ${tall + gap})">${chart.figure.svg.replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g></svg>`,
      labels: [...panels.flatMap((k) => k.labels), ...chart.figure.labels.map((l) => ({ ...l, y: l.y + tall + gap }))],
    }
    // the panels and the end of the line both count back from the day the picture was drawn, so the picture gives that day
    const card = { ...chartCard("launches-in-12-months", "Trailing 12-month launches", `Rocket Lab launches. Each point on the line counts the 12 months before it.`, figure), kind: `As of ${show(built)}` }
    const text = `Rocket Lab: ${PERIODS.map((k) => `${k.now} in the ${k.name.toLowerCase()}`).join(", ").replace(" in", " launches in")}, as of ${show(built)}`
    // the key keeps the chart's first name, because the short link is worked out from it
    return site.shares.add(p, data, { card, key: "launches in any 12 months", text, description: `${text}.`, to: site.url(p.dest) })
  }
  function periods() {
    return `<div class="tiles ll-periods">${PERIODS.map((k) => `<button type="button" class="tile-num" data-set="period" data-value="${k.d}" aria-pressed="${k.d === "365"}"><span class="top">${k.name}</span><span class="num">${k.now}</span><span class="was"><span class="prior">${k.prior}</span> ${k.before}</span></button>`).join("")}</div>`
  }

  // ---------- the list ----------
  function row(l: Launch) {
    const who = customers(l)
    const orbit = rocket(l) === "HASTE" ? "Suborbital" : String(l.p.data.target_orbit ?? "").split("|")[0].trim()
    const mass = String(l.p.data.payload_mass ?? "").trim()
    const facts = [orbit, mass].filter((v) => v && !/^(unknown|classified|n\/a|0 kg)$/i.test(v)).join(", ")
    const data = { date: l.date.slice(0, 10), year: l.date.slice(0, 4), quarter: quarterOf(l.date), rocket: rocket(l), result: l.ok ? "won" : "lost", site: place(l), customer: who.map((w) => w.name).join("|"), words: `${+l.no} ${l.name} ${l.customer} ${rocket(l)}`.toLowerCase() } // prettier-ignore
    return `<li${l.ok ? "" : ` class="lost"`} ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")}><a data-no-popover="true" class="pic" href="${url(l)}" tabindex="-1" aria-hidden="true">${patch(l)}</a><div class="what"><a href="${url(l)}">${+l.no}. ${esc(l.name)}</a><span>${who.slice(0, 3).map((w) => (w.to ? `<a href="${site.url(w.to.dest)}">${esc(w.words)}</a>` : esc(w.words))).join(", ")}${who.length > 3 ? ` and ${who.length - 3} more` : ""}</span></div><div class="when"><b>${show(l.date)}</b><span>${flightName(site.flights.get(l.p)!)}</span></div><div class="facts">${esc(facts)}</div><div class="end">${l.ok ? "Success" : "Failed"}</div></li>`
  }
  function launchTable(by: "year" | "quarter" | "", preset: Record<string, string> = {}, chart = "", first = "") {
    const groups = new Map<string, Launch[]>()
    for (const l of flown.toReversed()) {
      const k = by === "year" ? l.date.slice(0, 4) : by === "quarter" ? quarterOf(l.date) : ""
      groups.set(k, [...(groups.get(k) ?? []), l])
    }
    const tally = (xs: string[]) => [...new Set(xs)].map((x) => [x, xs.filter((y) => y === x).length] as const)
    const chip = (set: string, value: string, name: string, n: number) => (n ? `<button type="button" data-set="${set}" data-value="${value}" aria-pressed="false">${name} <small>${n}</small></button>` : "")
    const options = (name: string, key: string, xs: (readonly [string, number])[], every: string) =>
      `<label>${name}<select data-by="${key}"><option value="">${every}</option>${xs.map(([x, n]) => `<option value="${esc(x)}">${esc(x)} (${n})</option>`).join("")}</select></label>`
    const who = tally(flown.flatMap((l) => [...new Set(customers(l).map((c) => c.name))])).sort((a, b) => a[0].localeCompare(b[0]))
    return (
      `<div class="launch-list" data-preset="${esc(JSON.stringify(preset))}"><div class="f-chips" role="group" aria-label="Rocket or result"><button type="button" data-set="all" data-value="" aria-pressed="true">Everything <small>${flown.length}</small></button>${["Electron", "HASTE", "Neutron"].map((r) => chip("rocket", r, r, flown.filter((l) => rocket(l) === r).length)).join("")}${chip("result", "lost", "Failed", flown.filter((l) => !l.ok).length)}</div>` +
      `<div class="f-pick"><label class="ll-find">Find<input type="search" data-by="words" placeholder="Name, number or customer" autocomplete="off"></label>${options("Year", "year", tally(flown.map((l) => l.date.slice(0, 4))).toReversed(), "All years")}${options("Customer", "customer", who, "Everyone")}${options("Launch site", "site", tally(flown.map(place).filter(Boolean)).sort(), "All sites")}</div>` +
      `<div class="ll-bar"><p class="f-count" aria-live="polite"><span>${many(flown.length, "launch")}, ${rate(flown)} successful</span><button type="button" class="f-clear" hidden>Clear filters</button></p><div class="ll-view" role="group" aria-label="View"><button type="button" data-view="list" aria-pressed="true">List</button><button type="button" data-view="patches" aria-pressed="false">Patches</button>${chart ? `<button type="button" data-view="calendar" aria-pressed="false">Calendar</button>` : ""}</div></div>${chart}${first}` +
      [...groups]
        .map(([k, ls]) => `<section>${k ? `<h3>${k} <small>${tell(ls.length, ls.filter((l) => !l.ok).length)}</small></h3>` : ""}<ul class="ll-rows">${ls.map(row).join("")}</ul></section>`)
        .join("") +
      `<p class="ll-none" hidden>No launches match these filters.</p></div>\n`
    )
  }

  // ---------- pages ----------
  /**
   * "Next up": the launch pages marked ⌛, soonest first. They are the launches that are days away, so each has a page already.
   * They are not in the list, the charts or any count until their page says they flew.
   */
  const announced = readUpcoming(site.pages)
  const liftoff = (l: Launch) => (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(l.date) ? `${l.date.slice(0, 10)}T${l.date.slice(11, 16)}Z` : "")
  const nextUp = coming.toSorted((a, b) => (a.date || "9").localeCompare(b.date || "9") || a.no.localeCompare(b.no))
  const card = (l: Launch) => {
    const who = customers(l).map((w) => w.words).join(", ")
    const unsure = list(l.p.data.unconfirmed).some((k) => /launch_date|customer/.test(k))
    const day = /^\d{4}-\d{2}-\d{2}/.test(l.date) ? `No earlier than ${show(l.date)}` : "Date not announced"
    const data = { date: l.date.slice(0, 10), year: l.date.slice(0, 4), quarter: quarterOf(l.date), rocket: rocket(l), result: "", site: place(l), customer: customers(l).map((w) => w.name).join("|"), words: `${+l.no} ${l.name} ${l.customer} ${rocket(l)}`.toLowerCase() } // prettier-ignore
    return `<a data-no-popover="true" class="ll-next-card" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")} href="${url(l)}">${patch(l)}<span class="what"><small>${esc(rocket(l))}${unsure ? " · not confirmed by Rocket Lab" : ""}</small><b>${esc(l.name)}</b><span>${esc([who, place(l)].filter(Boolean).join(" · "))}</span></span><span class="when"><b>${day}</b>${liftoff(l) ? `<span>${l.date.slice(11, 16)} UTC</span><span class="countdown" data-liftoff="${liftoff(l)}"></span>` : ""}</span></a>`
  }
  /** The first group of the list on Launches, above the newest year. The filters hide the cards that don't match, and the counts leave them out. */
  const next = nextUp.length ? `<section class="ll-next"><h3>Next up <small>Not flown yet</small></h3>${nextUp.map(card).join("")}</section>` : ""
  /** One line at the top of Launches: the next few launches, those with a page first, and a link to the Upcoming list. */
  const later = [
    ...nextUp.map((l) => `<a href="${url(l)}">${esc(l.name)}</a>${/^\d{4}-\d{2}-\d{2}/.test(l.date) ? ` <small>(${show(l.date, false)})</small>` : ""}`),
    ...announced.map((u) => `${esc(missionName(u))} <small>(${esc(u.when.replace(/^No earlier than /, "NET "))})</small>`),
  ]
  const soon = later.length ? `<p class="what"><b>Coming up:</b> ${later.slice(0, 3).join(", ")}${later.length > 3 ? ` and ${later.length - 3} more` : ""}. <a href="/launch/upcoming-launches">See every upcoming launch</a></p>` : ""
  /** Lines in the note about one launch, such as why it is listed in a certain quarter. They start with a link to it. */
  const remarks = (p: Page) => (p.body.match(/^\[\[\d{3} - .*$/gm) ?? []).map((s) => `<p class="small">\n\n${s}\n\n</p>`).join("\n\n")

  return {
    applies: (p: Page) => p.src in PAGES,
    build(p: Page, data: Record<string, any>) {
      data.cssclasses = [...list(data.cssclasses), "launch-lists"]
      const src = p.src as Src
      const body: Record<Src, () => string[]> = {
        "Launches.md": () => [`<p class="lede">Every rocket Rocket Lab has launched since its first test in ${flown[0].date.slice(0, 4)}${nextUp.length ? ", and the launches coming next" : ""}.</p>`, soon, summary(), "## Find a launch", launchTable("year", {}, calendar(), next)],
        "Launch/Launches By Year.md": () => [yearBars(p, data), race(p, data), "## Launches", launchTable("year")],
        "Launch/Launches By Quarter.md": () => [quarterGrid(p, data), remarks(p), "## Launches", launchTable("quarter")],
        "Launch/Launches Trailing.md": () => [periods(), rolling(p, data), "## Launches", launchTable("", { period: "365" })],
      }
      return [...body[src]()].filter(Boolean).join("\n\n") + "\n"
    },
  }
}

/** Runs in the reader's browser: filters, search and the views. Without it, every launch is shown. */
export const launchListScript = `document.addEventListener("nav", () => {
  const box = document.querySelector(".launch-list")
  if (!box) return
  const page = box.closest("article")
  const rows = [...box.querySelectorAll(".ll-rows li")]
  const buttons = [...page.querySelectorAll("button[data-set]")]
  const picks = [...box.querySelectorAll("[data-by]")]
  const clear = box.querySelector(".f-clear")
  const preset = JSON.parse(box.dataset.preset)
  const none = { rocket: "", result: "", year: "", quarter: "", customer: "", site: "", period: "", words: "" }
  const on = { ...none, ...preset }
  const asked = new URLSearchParams(location.search)
  for (const k in none) if (asked.has(k)) on[k] = asked.get(k)
  const plain = (s) => s.normalize("NFD").replace(/[\\u0300-\\u036f’']/g, "").toLowerCase().trim()
  for (const r of [...rows, ...box.querySelectorAll(".ll-next-card")]) r.words = plain(r.dataset.words)
  const today = Date.now()
  const age = (r) => (today - Date.parse(r.dataset.date + "T00:00:00Z")) / 864e5
  const fits = (r, skip) => Object.entries(on).every(([k, v]) => !v || k === skip || (
    k === "words" ? plain(v).split(/\\s+/).every((w) => r.words.includes(w))
    : k === "customer" ? r.dataset.customer.split("|").includes(v)
    : k === "period" ? age(r) <= +v
    : r.dataset[k] === v))
  for (const b of buttons) if (b.dataset.set === "period") {
    const d = +b.dataset.value
    b.querySelector(".num").textContent = rows.filter((r) => age(r) <= d).length
    b.querySelector(".prior").textContent = rows.filter((r) => age(r) > d && age(r) <= 2 * d).length
  }
  const count = (n) => n + (n === 1 ? " launch" : " launches")
  const draw = () => {
    const hits = rows.filter((r) => fits(r))
    const open = new Set(hits)
    for (const r of rows) r.hidden = !open.has(r)
    // the calendar keeps every launch in its month, and fades the ones that don't match
    const links = new Set(hits.map((r) => r.querySelector(".pic").href))
    for (const a of box.querySelectorAll(".ll-cal a")) a.inert = !links.has(a.href)
    // "Next up": the same filters, but never counted. A filter on the result hides them, because they have none
    const ahead = box.querySelector(".ll-next")
    if (ahead) {
      let shown = 0
      for (const c of ahead.querySelectorAll(".ll-next-card")) { c.hidden = !fits(c); shown += c.hidden ? 0 : 1 }
      ahead.hidden = !shown
    }
    for (const s of box.querySelectorAll("section:not(.ll-next)")) {
      const seen = [...s.querySelectorAll("li")].filter((r) => open.has(r))
      const n = seen.length
      const lost = seen.filter((r) => r.dataset.result === "lost").length
      s.hidden = !n
      const small = s.querySelector("h3 small")
      if (small) small.textContent = count(n) + (lost ? ", " + lost + " failed" : "")
    }
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.set === "all" ? !on.rocket && !on.result : on[b.dataset.set] === b.dataset.value))
    for (const p of picks) if (p.value !== on[p.dataset.by]) p.value = on[p.dataset.by]
    const won = hits.filter((r) => r.dataset.result === "won").length
    box.querySelector(".f-count span").textContent = hits.length ? count(hits.length) + ", " + Math.round((won / hits.length) * 1000) / 10 + "% successful" : "No launches"
    box.querySelector(".ll-none").hidden = hits.length > 0
    clear.hidden = Object.keys(none).every((k) => on[k] === (preset[k] ?? ""))
    // the address remembers the filters, so a filtered list can be shared
    const to = new URL(location.href)
    for (const k in none) on[k] !== (preset[k] ?? "") ? to.searchParams.set(k, on[k]) : to.searchParams.delete(k)
    if (to.href !== location.href) history.replaceState(history.state, "", to)
  }
  const set = (change) => { Object.assign(on, change); draw() }
  for (const b of buttons) b.addEventListener("click", () => {
    const { set: k, value } = b.dataset
    if (k === "all") return set({ rocket: "", result: "" })
    const next = on[k] === value ? (preset[k] === value ? value : "") : value
    set(k === "rocket" || k === "result" ? { rocket: "", result: "", [k]: next } : k === "quarter" ? { year: "", quarter: next } : k === "year" ? { quarter: "", year: next } : { [k]: next })
  })
  for (const p of picks) p.addEventListener("input", () => set(p.dataset.by === "year" ? { quarter: "", year: p.value } : { [p.dataset.by]: p.value }))
  clear.addEventListener("click", () => set({ ...none, ...preset }))
  const views = [...box.querySelectorAll("[data-view]")]
  const chart = box.querySelector(".ll-when")
  const look = (view) => {
    box.classList.toggle("as-patches", view === "patches")
    box.classList.toggle("as-calendar", view === "calendar")
    if (chart) chart.hidden = view !== "calendar"
    for (const x of views) x.setAttribute("aria-pressed", String(x.dataset.view === view))
  }
  for (const v of views) v.addEventListener("click", () => {
    look(v.dataset.view)
    // the address remembers the calendar too, so it can be shared and the Back button returns to it
    const to = new URL(location.href)
    v.dataset.view === "calendar" ? to.searchParams.set("view", "calendar") : to.searchParams.delete("view")
    if (to.href !== location.href) history.replaceState(history.state, "", to)
  })
  if (chart && asked.get("view") === "calendar") look("calendar")
  draw()
})`


/** Runs in the reader's browser: how long until a planned liftoff ("in 2 days 4 hours"). Without it, only the date shows. */
export const countdownScript = `document.addEventListener("nav", () => {
  const n = (k, word) => k + " " + word + (k === 1 ? "" : "s")
  for (const el of document.querySelectorAll("[data-liftoff]")) {
    const left = Date.parse(el.dataset.liftoff) - Date.now()
    if (isNaN(left)) continue
    const mins = Math.floor(left / 6e4), hours = Math.floor(mins / 60), days = Math.floor(hours / 24)
    el.textContent = left <= 0 ? "The planned time has passed" : days ? "In " + n(days, "day") + (hours % 24 ? " " + n(hours % 24, "hour") : "") : hours ? "In " + n(hours, "hour") + (mins % 60 ? " " + n(mins % 60, "minute") : "") : "In " + n(Math.max(mins, 1), "minute")
  }
})`
