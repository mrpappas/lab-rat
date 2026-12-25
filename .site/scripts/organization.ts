/**
 * Builds the People and Partners pages and their lists (People, Board of Directors, Partners).
 *
 * Share counts are never typed by hand: they are read from each person's newest SEC filing.
 * Launches, interviews, news and filings are found from the links on those pages.
 * The properties are listed in CLAUDE.md. A fact that is missing is left out.
 */
import path from "node:path"
import { listTitle } from "./sections"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Launch = {
  p: Page
  no: string
  name: string
  date: string
  flown: boolean
  ok: boolean
  patch: unknown
  vehicle: string
}
/** A filing about a person, as scripts/filings.ts describes it. */
export type Filed = { date: string; url: string; text: string; note: string }
/** What a person held after one filing. */
export type Holding = { date: string; url: string; form: string; left: number; detail: string }
type Site = {
  url: (dest: string) => string
  /** Address of a square photo or a logo, or "" if there is none. */
  portrait: (name: string) => string
  logo: (p: Page) => string
  /** Cleans the part of a page that stays as it was written, tables included. */
  clean: (p: Page, body: string) => string
  launches: Launch[]
  interviews: Page[]
  news: Page[]
  filed: (name: string) => Filed[]
  holdings: (name: string) => Holding[]
  /** The roster of the Iridium constellation, drawn by scripts/tracker.ts from the orbital elements. */
  fleet?: () => string
}

const PEOPLE = "Organization/People/"
const PARTNERS = "Organization/Partners/"
/** Companies Rocket Lab owns: the ones it bought and the ones it set up. */
const COMPANIES = "Organization/Subsidiaries/"
const SHOWN = 5
const PATCHES = 12

// ---------- small helpers ----------
const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  )
const nameOf = (p: Page) => path.posix.basename(p.src, ".md")
const list = (v: unknown): any[] =>
  Array.isArray(v) ? v.flat() : v === null || v === undefined || v === "" ? [] : [v]
const plain = (v: unknown) =>
  String(v ?? "")
    .replace(/\[\[([^\]]+)\]\]/g, (_, l: string) => l.split("|").pop()!.split("#")[0])
    .replace(/\[([^\]]+)\]\([^)]*\)\.?/g, "$1")
    .replace(/\*\*|<[^>]+>/g, "")
    .trim()
const target = (v: unknown) =>
  String(v ?? "")
    .match(/\[\[([^\]|#]+)/)?.[1]
    .trim() ?? ""
const links = (v: unknown) => list(v).map(target).filter(Boolean)
const count = (n: number) => n.toLocaleString("en-US")
const many = (n: number, one: string, more = one + "s") => `${count(n)} ${n === 1 ? one : more}`
const short = (n: string) => n.replace(/ \([A-Z]+\)$/, "")
const millions = (n: number) => (n >= 999_500 ? `${(n / 1e6).toFixed(2)} M` : count(n))

const MONTHS =
  "January February March April May June July August September October November December".split(" ")
const ymd = (v: unknown) => {
  const m = (v instanceof Date ? v.toISOString() : String(v ?? "")).match(
    /^(\d{4})-(\d\d?)-(\d\d?)/,
  )
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : ""
}
const day = (d: string) =>
  `${MONTHS[+d.slice(5, 7) - 1].slice(0, 3)} ${+d.slice(8, 10)}, ${d.slice(0, 4)}`
const month = (d: string) => `${MONTHS[+d.slice(5, 7) - 1].slice(0, 3)} ${d.slice(0, 4)}`
/** The vault writes "the 1st" when only the month is known, and January 1 when only the year is. */
const loose = (d: string) =>
  d.endsWith("-01-01")
    ? ""
    : d.endsWith("-01")
      ? `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`
      : `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}`

// ---------- reading a page as it was written ----------
const FACT =
  /^\s*(?:>\s*)?(?:\*\*)?(?:🔗\s*)?(?:Name|Role|Shares Owned|Joined|Left|Linked ?in|Website|Acquired|Announced|Established|Cost|Price)\s*:?\s*(?:\*\*)?\s*:?.*$/i
const DRAWN = /^(?:SEC Filings|Interviews|News|Launches)$/i
/** Splits the text of a page: the start, then each "##" section. Parts the website draws itself are left out. */
function read(p: Page) {
  let body = p.body
    .replace(/^\s*\[\[Home\|🏠\]\].*$/m, "")
    .replace(/^\s*#board-member\s*$/gm, "")
    .replace(/^>\s*\[!(?:warning|failure)\]\s*(?:No Longer With Rocket Lab|Coming Soon)\s*$/gim, "")
  const cut = body.search(/^#{1,6}\s/m)
  let start = cut < 0 ? body : body.slice(0, cut)
  let rest = cut < 0 ? "" : body.slice(cut)
  const image = start.match(/!\[\[([^\]|]+\.(?:png|jpe?g|webp|avif|gif))(?:\|[^\]]*)?\]\]/i)
  if (image) start = start.replace(image[0], "")
  let boxed = false
  start = start
    .split("\n")
    .filter((l, i) => !(FACT.test(l) && i < 30) && !/^\s*https?:\S+\s*$/.test(l))
    .map((l) => {
      // the summary box becomes ordinary text; any other box (a note, a warning) stays a box
      if (/^>\s*\[!/.test(l)) boxed = !/^>\s*\[!summary\]/i.test(l)
      else if (!l.startsWith(">")) boxed = false
      return boxed ? l : l.replace(/^>\s*\[!summary\].*$/i, "").replace(/^>\s?/, "")
    })
    .join("\n")
    .trim()
  const sections: { name: string; text: string }[] = []
  // "# ", "## " and "### Launches" all start a section here; smaller headings stay inside it
  for (const part of rest.split(/^(?=#{1,2}\s)/m)) {
    const m = part.match(/^#{1,6}\s+(.*)\n?([\s\S]*)$/)
    if (!m) continue
    const name = m[1]
      .replace(/^#+\s*/, "")
      .replace(/\*\*|[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
      .trim()
    let text = m[2]
    if (DRAWN.test(name)) text = text.replace(/```dataview[\s\S]*?```/g, "").trim()
    if (DRAWN.test(name) && !text.replace(/.*Launches w\/ Rocket Lab.*/, "").trim()) continue
    if (text.trim()) sections.push({ name, text: text.trim() })
  }
  return { start, image: image?.[1], sections }
}
/** The first sentence of a text, if it is short enough to stand at the top of the page. */
function opening(text: string): [string, string] {
  // a line with only a label, such as "**Professional Background**:", is left out
  text = text.replace(/^\*\*[^*\n]+\*\*:[ ]*\n/, "")
  const first = text.split(/\n\s*\n/)[0]
  if (/^(?:#|>|-|\||!|\d\.)/.test(first)) return ["", text]
  const m = first.match(
    /^([\s\S]*?(?<!\b(?:Mr|Ms|Mrs|Dr|Lt|Gen|Inc|Ltd|Co|Corp|U\.S|U\.K|L\.P|St|No|Jr|[A-Z]))[.!?])(?:\s+(?=[A-Z“"[*])|$)/,
  )
  if (!m || plain(m[1]).length > 260) return ["", text]
  return [m[1].trim().replace(/\s*\n/g, " "), text.slice(m[0].length).trim()]
}
export const imageOf = (p: Page) => read(p).image

// ---------- pages ----------
export function createOrganization(pages: Page[], site: Site) {
  const byName = new Map(pages.map((p) => [nameOf(p), p]))
  const inDir = (d: string) =>
    pages.filter((p) => p.src.startsWith(d)).sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
  const people = inDir(PEOPLE)
  const partners = inDir(PARTNERS)
  const a = (to: string, html: string, extra = "") =>
    `<a class="internal" href="${esc(to)}"${extra}>${html}</a>`
  const rich = (s: string) =>
    esc(s)
      .replace(/\[\[([^\]]+)\]\]/g, (_, l: string) => {
        const [to, label] = l.split("|")
        const p = byName.get(to.split("#")[0].trim())
        const text = label ?? to.split("#")[0]
        return p ? a(site.url(p.dest), text) : text
      })
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "$1")

  // ---------- parts of a page ----------
  const button = (text: string, to: unknown) =>
    /^https?:\/\//.test(String(to ?? "").trim())
      ? `<a data-no-popover="true" href="${esc(String(to).trim())}">${text}</a>`
      : ""
  const tile = (name: string, value: string, under = "", cls = "") =>
    `<div class="tile-num${cls ? ` ${cls}` : ""}"><div class="top"><span>${name}</span></div><div class="num">${value}</div>${under ? `<div class="was">${under}</div>` : ""}</div>`
  const tiles = (ts: string[]) => {
    const on = ts.filter(Boolean)
    return on.length ? `<div class="tiles o-tiles n${on.length}">${on.join("")}</div>` : ""
  }
  type Item = { date: string; url: string; text: string; note?: string }
  const item = (i: Item) =>
    `<li><span class="when">${i.date ? day(i.date) : ""}</span>${a(i.url, esc(i.text))}<span class="note">${esc(i.note ?? "")}</span></li>`
  /** The newest few, with the rest one click away. */
  function items(name: string, all: Item[], more: string) {
    if (!all.length) return ""
    const rest = all.slice(SHOWN)
    return `## ${name}\n\n<ul class="o-items">${all.slice(0, SHOWN).map(item).join("")}</ul>${
      rest.length
        ? `<details class="o-more"><summary>Show ${more.replace("%", count(all.length))}</summary><ul class="o-items">${rest.map(item).join("")}</ul></details>`
        : ""
    }\n`
  }
  const newsOf = (name: string, by: "insider" | "customer"): Item[] => {
    const seen = new Set<string>()
    return site.news
      .filter((p) => links(p.data[by]).includes(name))
      .map((p) => ({
        date: ymd(p.data.published),
        url: site.url(p.dest),
        text: listTitle(String(p.data.title ?? nameOf(p)).trim()),
      }))
      .filter((i) => !seen.has(i.text) && seen.add(i.text))
  }
  /** "- **2011 to 2018**: MaxLinear, finance chief" becomes a small timeline. */
  const timeline = (text: string) => {
    const rows = [...text.matchAll(/^\s*-\s+\*\*([^*]+?):?\*\*:?\s*(.+)$/gm)]
    return rows.length
      ? `<ul class="o-items o-career">${rows.map((m) => `<li><span class="when">${esc(m[1])}</span><span>${rich(m[2][0].toUpperCase() + m[2].slice(1))}</span></li>`).join("")}</ul>`
      : text
  }
  // ---------- satellites and other hardware on partner pages ----------
  /** A line that is only a link to a source: "[Data Sheet](https://...)" or "Datasheet: https://...". */
  const sourceLine = (line: string) => {
    const s = line.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").trim()
    const named = s.match(/^\[([^\]]+)\]\((https?:[^)\s]+)\)$/)
    if (named) return [named[1].trim(), named[2]]
    const bare = s.match(/^(?:([^:|*[\]]{2,20}):\s*)?(https?:\/\/([^/\s]+)\S*)$/)
    return bare
      ? [/^source$/i.test(bare[1] ?? "source") ? bare[3].replace(/^www\./, "") : bare[1], bare[2]]
      : undefined
  }
  const PICTURE = /^!\[\[([^\]|]+\.(?:png|jpe?g|webp|avif|gif))(?:\|[^\]]*)?\]\]\s*$/i
  /** One satellite: its text and sources beside its picture, and its numbers in a grid under them. */
  function system(p: Page, body: string) {
    const [intro, ...parts] = body.split(/^(?=####\s)/m)
    const main = [intro]
    const others: string[] = []
    for (const part of parts) {
      const own = part.match(/^####\s+(?:Summary|Specs|Specifications)\s*$/im)
      if (own?.index === 0) main.push(part.slice(own[0].length))
      else others.push(part)
    }
    const pictures: string[] = []
    let lines = main.join("\n\n").split("\n")
    lines = lines.filter((l) => !(PICTURE.test(l) && pictures.push(l.match(PICTURE)![1])))
    // a table of two columns holds the numbers. Any other table stays as it is
    const at = lines.findIndex((l) => /^\|\s*:?-{3,}[-\s:]*\|\s*:?-{3,}[-\s:]*\|\s*$/.test(l))
    let specs: string[] = []
    if (at > 0) {
      let end = at
      while (lines[end + 1]?.trim().startsWith("|")) end++
      specs = lines.splice(at - 1, end - at + 2)
    }
    // a long list of sources reads better as a list
    let sources = lines.map(sourceLine).filter((s) => s !== undefined)
    if (sources.length > 3) sources = []
    else lines = lines.filter((l) => !sourceLine(l))
    const text = lines.join("\n").trim()
    if (!text && !specs.length && !pictures.length && !sources.length && !others.length) return ""
    const image = (name: string) => `![[${name}]]`
    const html = [
      `<div class="sat${pictures.length ? " pictured" : ""}">`,
      `<div class="sat-text">`,
      site.clean(p, text),
      sources.length
        ? `<div class="doc-links">${sources.map(([name, to]) => button(esc(name), to)).join("")}</div>`
        : "",
      `</div>`,
      pictures.length ? `<div class="sat-pic">\n\n${site.clean(p, image(pictures[0]))}\n\n</div>` : "",
      specs.length ? `<div class="sat-specs">\n\n${site.clean(p, specs.join("\n"))}\n\n</div>` : "",
      ...pictures.slice(1).map((i) => `<div class="sat-more">\n\n${site.clean(p, image(i))}\n\n</div>`),
      `</div>`,
    ]
    return [...html, ...others.map((o) => site.clean(p, o))].filter(Boolean).join("\n\n")
  }
  const SYSTEMS = /^(?:Space Systems|Payloads|Tanks|.*\b(?:Thrusters?|Engines?|Bus Platform)\b.*)$/i
  /** Satellites are "###" headings, so launch pages can show one with "![[Synspective#StriX]]". */
  function systems(p: Page, text: string) {
    const blocks = text.split(/^(?=###\s)/m)
    const intro = blocks[0].startsWith("### ") ? "" : blocks.shift()!
    const named = blocks.map((b) => {
      const cut = b.search(/\n|$/)
      const body = system(p, b.slice(cut))
      return body && `${site.clean(p, b.slice(0, cut))}\n\n${body}`
    })
    const start = blocks.length ? site.clean(p, intro) : system(p, intro)
    return [start, ...named].filter((s) => s.trim()).join("\n\n")
  }
  // ---------- the pages of the companies Rocket Lab owns ----------
  /** A chart or diagram written "![[file.png|wide]]" on a line of its own, as on the hardware pages. */
  const WIDE = /^\s*!\[\[([^\]|]+\.(?:png|jpe?g|webp|avif|gif))\|\s*wide\s*\]\]\s*$/i
  const TWO_COLUMNS = /^\|\s*:?-{3,}[-\s:]*\|\s*:?-{3,}[-\s:]*\|\s*$/m
  /** "2019-02-05", "2019-02" or "2019", as written in a timeline. */
  const when = (d: string) => {
    const m = d.match(/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?$/)
    return !m ? d : m[3] ? `${MONTHS[+m[2] - 1].slice(0, 3)} ${+m[3]}, ${m[1]}` : m[2] ? `${MONTHS[+m[2] - 1].slice(0, 3)} ${m[1]}` : m[1]
  }
  /** The rows of the "Key facts" table of a company page: [fact, detail]. */
  const keyFacts = (sections: { name: string; text: string }[]) =>
    (sections.find((x) => /^key facts$/i.test(x.name))?.text ?? "")
      .split("\n")
      .filter((l) => l.trim().startsWith("|"))
      .slice(2)
      .map((l) => l.replace(/\\\|/g, "\u0000").split("|").slice(1, -1).map((c) => c.replace(/\u0000/g, "|").trim()))
      .filter((c) => c.length >= 2)
  /**
   * A section of a company page. It can hold what the hardware pages can:
   * - "## Timeline" with one dated step per line ("- 2019-02-05: What happened") is drawn as dated rows;
   * - a chart or diagram written "![[file.png|wide]]" is shown across the whole page, where it is written;
   * - a table of two columns is drawn as a grid of numbers, with the text and picture of its "###" block beside it;
   * - the heading "### Every satellite" gets the roster of the Iridium constellation under its text.
   */
  function companySection(p: Page, s: { name: string; text: string }) {
    if (/^timeline$/i.test(s.name)) {
      const rows = s.text.replace(/^- (\d{4}(?:-\d\d){0,2}): /gm, (_, d: string) => `- <span class="when">${when(d)}</span> `)
      if (rows !== s.text) return `## ${s.name}\n\n<div class="m-timeline">\n\n${site.clean(p, rows.trim())}\n\n</div>\n`
    }
    const out: string[] = []
    let run: string[] = []
    const flush = () => {
      const text = run.join("\n").trim()
      run = []
      if (!text) return
      // the blocks ("###") of this run, each laid out by itself, so only the ones with numbers become a grid
      for (const block of text.split(/^(?=###\s)/m)) {
        if (!block.trim()) continue
        const roster = /^###\s+Every satellite\s*$/im.test(block) && site.fleet ? site.fleet() : ""
        if (!TWO_COLUMNS.test(block)) out.push(site.clean(p, block.trim()))
        else {
          // what is written under the table (a note on the numbers, their sources) stays under the grid
          const lines = block.split("\n")
          let end = lines.findIndex((l) => TWO_COLUMNS.test(l))
          while (lines[end + 1]?.trim().startsWith("|")) end++
          out.push(systems(p, lines.slice(0, end + 1).join("\n")))
          const under = lines.slice(end + 1).join("\n").trim()
          if (under) out.push(site.clean(p, under))
        }
        if (roster) out.push(roster)
      }
    }
    for (const l of s.text.split("\n"))
      if (WIDE.test(l)) flush(), out.push(`<div class="hw-wide">\n\n![[${l.match(WIDE)![1]}]]\n\n</div>`)
      else run.push(l)
    flush()
    return `## ${s.name}\n\n${out.filter((x) => x.trim()).join("\n\n")}\n`
  }
  const section = (p: Page, s: { name: string; text: string }) => {
    if (p.src.startsWith(COMPANIES) && !SYSTEMS.test(s.name)) return companySection(p, s)
    if ((p.src.startsWith(PARTNERS) || p.src.startsWith(COMPANIES)) && SYSTEMS.test(s.name)) {
      const body = systems(p, s.text)
      return body && `## ${s.name}\n\n${body}\n`
    }
    return `## ${s.name}\n\n${/^career$/i.test(s.name) ? timeline(s.text) : site.clean(p, s.text)}\n`
  }
  const header = (text: string) => `<div class="filed-by"><p>${text}</p></div>`
  const top = (image: string, lede: string, buttons: string[]) =>
    `<div class="o-top">${image}<div>${lede ? `<p class="lede">${rich(lede)}</p>` : ""}${buttons.some(Boolean) ? `<div class="doc-links">${buttons.join("")}</div>` : ""}</div></div>`
  const initials = (n: string) =>
    n
      .replace(/^Dr\. /, "")
      .split(" ")
      .map((w) => w[0])
      .filter((c) => /[A-Z]/.test(c))
      .join("")
      .slice(0, 2)

  // ---------- people ----------
  const role = (p: Page) => plain(p.data.role).replace(/\s+[-–]\s+/g, ", ")
  const joined = (p: Page) => ymd(p.data.joined)
  const left = (p: Page) => ymd(p.data.left)
  /** `left: Unknown` is for someone a source shows has left, when no source gives the date. */
  const gone = (p: Page) => !!left(p) || /^unknown$/i.test(plain(p.data.left))
  /** `group: Unconfirmed`: the role is the last one a source confirms. `confirmed` is the date of that source. */
  const unsure = (p: Page) => p.data.group === "Unconfirmed" && !gone(p)
  const onBoard = (p: Page) => list(p.data.tags).includes("board-member") && !gone(p)
  const founder = (p: Page) => /founder,/i.test(role(p))
  const face = (p: Page, cls = "face") => {
    const src = site.portrait(nameOf(p))
    return src
      ? `<img class="${cls}" src="${src}" alt="" loading="lazy">`
      : `<span class="${cls} none" aria-hidden="true">${initials(nameOf(p))}</span>`
  }

  /** A bar for the shares held after each filing. The wide and narrow versions share one look. */
  function chart(p: Page) {
    const from = ymd(p.data.shares_chart_from)
    const every = site.holdings(nameOf(p))
    const hs = every.filter((h) => h.form === "Form 4" && (!from || h.date >= from))
    // a later Schedule 13D can cover more funds than the Form 4s did, so the two cannot share a chart
    if (hs.at(-1)?.left !== every.at(-1)?.left) return ""
    if (hs.length < 3) return ""
    const most = Math.max(...hs.map((h) => h.left))
    const unit = 10 ** Math.floor(Math.log10(most))
    const gap = [0.2, 0.25, 0.5, 1, 2, 2.5, 5].map((x) => x * unit).find((x) => most / x <= 3)!
    const max = Math.ceil(most / gap) * gap
    const tick = (v: number) =>
      !v ? "0" : max >= 1e6 ? `${+(v / 1e6).toFixed(2)} M` : `${+(v / 1e3).toFixed(1)} K`
    const draw = (w: number, cls: string) => {
      const x0 = 46
      const slot = (w - x0 - 8) / hs.length
      const half = Math.min(12, slot * 0.36)
      const y = (v: number) => 172 - (v / max) * 144
      let svg = ""
      for (let v = 0; v <= max + gap / 2; v += gap)
        svg += `<line class="grid" x1="${x0}" x2="${w}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="tick" x="${x0 - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${tick(v)}</text>`
      let year = ""
      let lastLabel = -99
      hs.forEach((h, i) => {
        const x = x0 + 4 + slot * (i + 0.5)
        const t = Math.min(y(h.left), 171)
        const r = Math.min(3, half, 172 - t)
        const end = i === hs.length - 1
        svg += `<path class="${end ? "bar-now" : "bar-then"}" d="M${(x - half).toFixed(1)} 172V${(t + r).toFixed(1)}q0-${r} ${r}-${r}h${(2 * half - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}V172z"><title>${day(h.date)}: ${count(h.left)} shares</title></path>`
        if (i === 0 || end) {
          // the label sits above every bar it covers
          const under = hs.filter((_, k) => Math.abs(k - i) * slot < 58)
          const top = Math.min(...under.map((b) => y(b.left)))
          const anchor = end ? "end" : "start"
          svg += `<text class="value" x="${(end ? x + half : x - half).toFixed(1)}" y="${(top - 7).toFixed(1)}" text-anchor="${anchor}">${millions(h.left)}</text>`
        }
        if (h.date.slice(0, 4) !== year) {
          year = h.date.slice(0, 4)
          if (x - lastLabel > 32 && x < w - 18) {
            svg += `<text class="tick" x="${(x - half).toFixed(1)}" y="192">${year}</text>`
            lastLabel = x
          }
        }
      })
      return `<svg class="${cls}" viewBox="0 0 ${w} 198" role="img" aria-label="${esc(`Shares held after each filing, from ${count(hs[0].left)} on ${day(hs[0].date)} to ${count(hs.at(-1)!.left)} on ${day(hs.at(-1)!.date)}`)}">${svg}</svg>`
    }
    const note = p.data.shares_note ? ` ${rich(String(p.data.shares_note))}` : ""
    return `## Shares held\n\n<p class="small">One bar for each filing that changed the total, oldest first. The totals include stock awards that have not vested yet, and leave out stock options.${note}</p>\n\n<div class="charts o-chart">${draw(760, "wide-only")}${draw(358, "narrow")}</div>\n`
  }

  /** A count more than 18 months old is only the last one reported: people who leave the job stop filing. */
  const stale = (h: Holding) => Date.now() - Date.parse(h.date) > 548 * 864e5
  function sharesTile(p: Page) {
    const h = site.holdings(nameOf(p)).at(-1)
    if (!h) return ""
    return tile(
      gone(p) || stale(h) ? "Last reported shares" : "Shares held",
      count(h.left),
      a(h.url, `${h.form}, ${day(h.date)}`),
      "main",
    )
  }

  function person(p: Page, data: Record<string, any>) {
    const name = nameOf(p)
    const { start, sections } = read(p)
    const [line, about] = p.data.headline ? [String(p.data.headline), start] : opening(start)
    const talks: Item[] = site.interviews
      .filter((x) => links(x.data.insider).includes(name))
      .map((x) => {
        const from = plain(x.data.source)
        const title = nameOf(x)
        return {
          date: ymd(x.data.date),
          url: site.url(x.dest),
          text: title,
          note: title.toLowerCase().includes(from.toLowerCase()) ? "" : from,
        }
      })
    const filed = site.filed(name)
    const on = joined(p)
    const off = left(p)
    data.title = name
    if (line) data.description ??= plain(line)
    data.cssclasses = [...list(data.cssclasses), "org"]
    return (
      [
        header(
          unsure(p) && role(p)
            ? `Last confirmed role: ${esc(role(p))}${ymd(p.data.confirmed) ? `, ${ymd(p.data.confirmed).slice(0, 4)}` : ""}`
            : `${esc(role(p)) || "Role not recorded"}${off ? `, until ${loose(off) || off.slice(0, 4)}` : gone(p) ? ", no longer at Rocket Lab" : ""}`,
        ),
        top(face(p, "o-face"), line, [
          button("LinkedIn", p.data.linkedin),
          button("Official bio", p.data.bio),
        ]),
        tiles([
          sharesTile(p),
          on
            ? off
              ? tile(
                  "At Rocket Lab",
                  `${on.slice(0, 4)}–${off.slice(0, 4)}`,
                  `Left ${loose(off) || off.slice(0, 4)}`,
                )
              : tile(founder(p) ? "Founded Rocket Lab" : "Joined", on.slice(0, 4), gone(p) ? "Date of leaving not confirmed" : loose(on))
            : off
              ? tile("Left", off.slice(0, 4), loose(off))
              : "",
          talks.length
            ? tile("Interviews", count(talks.length), `Latest ${month(talks[0].date)}`)
            : "",
          filed.length
            ? tile("SEC filings", count(filed.length), `Latest ${month(filed[0].date)}`)
            : "",
        ]),
        p.data.role_note ? `<p class="small">${rich(String(p.data.role_note))}</p>` : "",
        about ? `## About\n\n${site.clean(p, about)}\n` : "",
        chart(p),
        items("Interviews", talks, "all % interviews"),
        items("SEC filings", filed, "all % filings"),
        ...sections.map((s) => section(p, s)),
        items("News", newsOf(name, "insider"), "all % releases"),
      ]
        .filter(Boolean)
        .join("\n\n") + "\n"
    )
  }

  // ---------- partners ----------
  const flights = (name: string) =>
    site.launches
      .filter((l) => links(l.p.data.customer).includes(name))
      .toSorted((x, y) => x.date.localeCompare(y.date) || x.no.localeCompare(y.no))
  const logo = (p: Page, cls: string) => {
    const src = site.logo(p)
    return src
      ? `<span class="${cls}"><img src="${src}" alt="" loading="lazy"></span>`
      : `<span class="${cls} none" aria-hidden="true">${esc(short(nameOf(p)))}</span>`
  }
  const patch = (l: Launch) =>
    `<li>${a(site.url(l.p.dest), `${l.patch ? `<img src="/assets/patches/${l.no}.webp" alt="" loading="lazy">` : `<span class="none">${+l.no}</span>`}<b>${esc(l.name)}</b>`)}<span>${l.date ? day(l.date) : ""}</span>${l.flown && !l.ok ? `<em>Launch failed</em>` : l.flown ? "" : "<span>Not flown yet</span>"}</li>`

  function partner(p: Page, data: Record<string, any>) {
    const name = nameOf(p)
    const { start, sections } = read(p)
    const [line, about] = p.data.headline ? [String(p.data.headline), start] : opening(start)
    const all = flights(name)
    const flown = all.filter((l) => l.flown)
    const won = flown.filter((l) => l.ok).length
    const rockets = [...new Set(flown.map((l) => l.vehicle).filter(Boolean))]
    const news = newsOf(name, "customer")
    // "iQPS (Institute for ...)" under the title "iQPS" only needs the part in brackets
    const named = plain(p.data.name)
    const full = named.startsWith(`${name} (`)
      ? named.slice(name.length + 2).replace(/\)$/, "")
      : named
    const newest = all.toReversed()
    data.title = short(name)
    if (line) data.description ??= plain(line)
    data.cssclasses = [...list(data.cssclasses), "org"]
    const kinds = kindsOf(p)
    // a company Rocket Lab owns: when it was bought or set up, and for how much
    const own = p.src.startsWith(COMPANIES)
    const bought = ymd(p.data.acquired)
    const founded = ymd(p.data.established)
    const told = ymd(p.data.announced)
    const since = bought || founded
    const owned = !own
      ? ""
      : bought
        ? `Part of Rocket Lab since ${loose(bought) || bought.slice(0, 4)}`
        : founded
          ? `Set up by Rocket Lab in ${loose(founded).replace(/ \d+,/, "") || founded.slice(0, 4)}`
          : "A Rocket Lab company"
    return (
      [
        header(
          esc(
            own
              ? [full && !name.toLowerCase().includes(full.toLowerCase()) ? full : "", owned].filter(Boolean).join(". ")
              : full && full !== name && full !== short(name)
                ? full
                : kinds.length
                  ? kinds.join(", ")
                  : "Partner",
          ),
        ),
        top(logo(p, "o-logo"), line, [button("Website", p.data.website ?? p.data[" website"])]),
        tiles([
          own && since ? tile(bought ? "Bought" : "Set up", since.slice(0, 4), loose(since), "main") : "",
          own && bought
            ? tile("Price", esc(plain(p.data.price) || "Not disclosed"), rich(plain(p.data.price_note)))
            : "",
          own && told ? tile("Announced", told.slice(0, 4), loose(told)) : "",
          flown.length
            ? tile(
                "Launches",
                count(flown.length),
                rockets.length ? `on ${esc(rockets.join(" and "))}` : "",
                "main",
              )
            : "",
          flown.length
            ? tile(
                "Success rate",
                `${Math.round((won / flown.length) * 100)}%`,
                `${won} of ${many(flown.length, "launch", "launches")}`,
              )
            : "",
          flown.length
            ? tile(
                flown.length === 1 ? "Launched" : "First launch",
                month(flown[0].date),
                esc(flown[0].name),
              )
            : "",
          flown.length > 1
            ? tile("Latest launch", month(flown.at(-1)!.date), esc(flown.at(-1)!.name))
            : "",
        ]),
        // up to four rows of "## Key facts", named in `key_facts`, as large numbers: "66 (plus spares)" is 66 with a line under it
        own
          ? tiles(
              list(p.data.key_facts)
                .map(String)
                .slice(0, 4)
                .map((k) => [k, keyFacts(sections).find(([n]) => plain(n).toLowerCase() === k.toLowerCase())?.[1]] as const)
                .filter((r): r is readonly [string, string] => !!r[1])
                .map(([k, v]) => {
                  const text = plain(v).replace(/\\\$/g, "$") // "\$" in the note is a plain dollar sign
                  const m = text.match(/^(.*?)\s*\((.*)\)\s*$/)
                  return tile(esc(k), esc(m ? m[1] : text), m ? rich(m[2]) : "")
                }),
            ).replace("o-tiles", "o-tiles o-facts")
          : "",
        about ? `## About\n\n${site.clean(p, about)}\n` : "",
        all.length
          ? `## Launches\n\n<ul class="o-patches">${newest.slice(0, PATCHES).map(patch).join("")}</ul>${all.length > PATCHES ? `<details class="o-more"><summary>Show all ${all.length} launches</summary><ul class="o-patches">${newest.slice(PATCHES).map(patch).join("")}</ul></details>` : ""}\n`
          : "",
        ...sections.map((s) => section(p, s)),
        own ? "" : items("News", news, "all % releases"),
        !line && !start && !sections.length && !all.length && !news.length
          ? `<p class="small">There is nothing here yet beyond the name. If you know more, it can be added in the vault.</p>`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n") + "\n"
    )
  }
  /** "Launch customer" comes from the launches. The others are set in the partner_type property. */
  const LAUNCH = "Launch customer"
  const KINDS: [string, string][] = [[LAUNCH, "Launch customers"], ["Spacecraft customer", "Spacecraft customers"], ["Government", "Government"], ["Supplier", "Suppliers"], ["Bought by Rocket Lab", "Bought by Rocket Lab"]] // prettier-ignore
  const kindsOf = (p: Page) => [
    ...(flights(nameOf(p)).length ? [LAUNCH] : []),
    ...list(p.data.partner_type).map(String),
  ]

  // ---------- lists ----------
  const chips = (all: number, xs: [string, string, number][]) =>
    `<div class="f-chips" role="group" aria-label="Show"><button type="button" data-kind="" aria-pressed="true">All <small>${all}</small></button>${xs
      .filter(([, , n]) => n)
      .map(
        ([id, text, n]) =>
          `<button type="button" data-kind="${esc(id)}" aria-pressed="false">${esc(text)} <small>${n}</small></button>`,
      )
      .join("")}</div>`
  const group = (title: string, cls: string, cards: string[], note = "") =>
    cards.length
      ? `<section class="o-group"><h2>${title} <small>${cards.length}</small></h2>${note ? `<p class="o-note">${note}</p>` : ""}<ul class="${cls}">${cards.join("")}</ul></section>`
      : ""
  const card = (p: Page, kinds: string) => {
    const on = joined(p)
    const off = left(p)
    const when = off
      ? on
        ? `${on.slice(0, 4)} to ${off.slice(0, 4)}`
        : `Until ${off.slice(0, 4)}`
      : on
        ? `${unsure(p) || gone(p) ? "Joined" : "Since"} ${on.slice(0, 4)}${gone(p) ? ", has left" : ""}`
        : gone(p)
          ? "Has left"
          : ""
    const last = site.holdings(nameOf(p)).at(-1)
    const h = gone(p) || !last || stale(last) ? undefined : last
    return `<li data-kinds="${esc(kinds)}">${a(site.url(p.dest), `${face(p)}<span><b>${esc(nameOf(p))}</b>${role(p) ? `<span>${esc(role(p))}</span>` : ""}<small>${[when, h ? `<i>${millions(h.left)} shares</i>` : ""].filter(Boolean).join(", ")}</small></span>`)}</li>`
  }
  const nameLink = (p: Page, kinds: string) =>
    `<li data-kinds="${esc(kinds)}">${a(site.url(p.dest), esc(short(nameOf(p))))}</li>`
  const wrap = (html: string) => `<div class="org-list">${html}</div>\n`
  const filings = () => byName.get("Insider Sales")!

  // Peter Beck leads the executives; the others follow in the order they joined
  const lead = (ps: Page[]) =>
    ps.toSorted((x, y) => +founder(y) - +founder(x) || joined(x).localeCompare(joined(y)))
  function peopleList() {
    const now = people.filter((p) => !gone(p))
    const executives = lead(now.filter((p) => p.data.group === "Executive"))
    const board = now.filter((p) => onBoard(p) && !executives.includes(p))
    const team = now.filter((p) => p.data.group === "Leadership")
    const earlier = now.filter(unsure)
    // people whose leaving date is not known come last
    const former = people.filter(gone).toSorted((x, y) => left(y).localeCompare(left(x)))
    const other = now.filter((p) => ![...executives, ...board, ...team, ...earlier].includes(p))
    return (
      `<p class="lede">The people who run Rocket Lab, sit on its board or helped build it.</p>\n\n<p class="what">Share counts come from each person’s newest SEC filing. They include stock awards that have not vested yet. ${a(site.url(filings().dest), "See every insider sale")}</p>\n\n` +
      wrap(
        chips(people.length, [
          ["Executives", "Executives", executives.length],
          ["Board", "Board", now.filter(onBoard).length],
          ["Leadership", "Leadership team", team.length],
          ["Former", "Former", former.length],
        ]) +
          group(
            "Executives",
            "o-people",
            executives.map((p) => card(p, `Executives${onBoard(p) ? "|Board" : ""}`)),
          ) +
          group(
            "Board of directors",
            "o-people",
            board.map((p) => card(p, "Board")),
          ) +
          group(
            "Leadership team",
            "o-people",
            team.map((p) => card(p, "Leadership")),
          ) +
          group(
            "Earlier roles",
            "o-people",
            earlier.map((p) => card(p, "")),
            "The last role a source confirms for each person. Rocket Lab’s team page names only its senior leaders, so these may have changed.",
          ) +
          group(
            "Former",
            "o-people gone",
            former.map((p) => card(p, "Former")),
          ) +
          group(
            "Also in the archive",
            "o-names",
            other.map((p) => nameLink(p, "")),
          ),
      )
    )
  }
  function boardList() {
    const now = lead(people.filter(onBoard))
    const former = people
      .filter((p) => gone(p) && /director|board/i.test(role(p)))
      .toSorted((x, y) => left(y).localeCompare(left(x)))
    return (
      `<p class="lede">The ${now.length} directors who oversee Rocket Lab on behalf of its shareholders.</p>\n\n<p class="what">Share counts come from each director’s newest SEC filing. They include stock awards that have not vested yet. ${a(site.url(filings().dest), "See every insider sale")}</p>\n\n` +
      wrap(
        group(
          "Current directors",
          "o-people",
          now.map((p) => card(p, "")),
        ) +
          group(
            "Former directors",
            "o-people gone",
            former.map((p) => card(p, "")),
          ),
      )
    )
  }
  function partnerList() {
    const of = new Map(partners.map((p) => [p, flights(nameOf(p)).filter((l) => l.flown)]))
    const kinds = (p: Page) => kindsOf(p).join("|")
    const most = partners
      .filter((p) => of.get(p)!.length > 1)
      .toSorted((x, y) => of.get(y)!.length - of.get(x)!.length)
    const once = partners.filter((p) => of.get(p)!.length === 1)
    const none = partners.filter((p) => !of.get(p)!.length)
    const tileOf = (p: Page) => {
      const ls = of.get(p)!
      return `<li data-kinds="${esc(kinds(p))}">${a(site.url(p.dest), `${logo(p, "o-logo")}<span><b>${esc(short(nameOf(p)))}</b><span>${ls.length} launches</span><small>Latest ${month(ls.at(-1)!.date)}</small></span>`)}</li>`
    }
    return (
      `<p class="lede">The companies and agencies Rocket Lab flies for, builds for and buys from.</p>\n\n` +
      wrap(
        chips(
          partners.length,
          KINDS.map(([id, text]) => [
            id,
            text,
            partners.filter((p) => kindsOf(p).includes(id)).length,
          ]),
        ) +
          group("Most flown", "o-partners", most.map(tileOf)) +
          group(
            "Flown once",
            "o-names",
            once.map((p) => nameLink(p, kinds(p))),
          ) +
          group(
            "Other partners",
            "o-names",
            none.map((p) => nameLink(p, kinds(p))),
          ),
      )
    )
  }

  const LISTS: Record<string, () => string> = {
    "People.md": peopleList,
    "Board of Directors.md": boardList,
    "Partners.md": partnerList,
  }
  const isPerson = (p: Page) => p.src.startsWith(PEOPLE)
  return {
    applies: (p: Page) => isPerson(p) || p.src.startsWith(PARTNERS) || p.src.startsWith(COMPANIES) || p.src in LISTS,
    build: (p: Page, data: Record<string, any>) =>
      p.src in LISTS ? LISTS[p.src]() : isPerson(p) ? person(p, data) : partner(p, data),
  }
}

/** Runs in the reader's browser: the filter buttons on the lists. Without it, everyone is shown. */
export const orgScript = `document.addEventListener("nav", () => {
  for (const box of document.querySelectorAll(".org-list")) {
    const chips = [...box.querySelectorAll(".f-chips button")]
    for (const chip of chips) chip.addEventListener("click", () => {
      const kind = chip.dataset.kind
      for (const c of chips) c.setAttribute("aria-pressed", String(c === chip))
      for (const group of box.querySelectorAll(".o-group")) {
        const rows = [...group.querySelectorAll("li")]
        for (const r of rows) r.hidden = Boolean(kind) && !r.dataset.kinds.split("|").includes(kind)
        const n = rows.filter((r) => !r.hidden).length
        group.hidden = !n
        group.querySelector("h2 small").textContent = n
      }
    })
  }
})`
