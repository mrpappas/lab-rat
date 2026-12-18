/**
 * Builds the SEC filing pages and the three list pages (SEC Filings (All), SEC Filings (2025), Insider Sales).
 *
 * Everything comes from the pages themselves: the properties, the "Filing Overview" lines, the notes and the PDF.
 * The plain-English line for each type is the "In short" line in Filings/Filing Definitions.md.
 * The optional properties are listed in CLAUDE.md. A fact that is missing is left out or shown as "Not confirmed".
 */
import { createHash } from "node:crypto"
import path from "node:path"
import type { Card, CardTile } from "./share-card"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Site = {
  /** Address of a page or file, from the root of the site. */
  url: (dest: string) => string
  /** Address of a person's photo, or "" if there is none. */
  portrait: (name: string) => string
  /** Every file in the vault that is not a page. */
  files: string[]
  size: (file: string) => number
}

const FOLDER = "Filings/"
const DEFINITIONS = "Filings/Filing Definitions.md"
const QUARTERS = "Financial/Quarterly Reports/"
/** Before this date the filings were made by the company Rocket Lab merged with. */
const MERGED = "2021-08-25"
/** From this date the filings are made by the new parent company. */
const NEW_PARENT = "2025-05-23"
const SHOWN = 40

// ---------- small helpers ----------
const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  )
const nameOf = (p: Page) => path.posix.basename(p.src, ".md")
const list = (v: unknown): any[] => (Array.isArray(v) ? v : v === null || v === undefined || v === "" ? [] : [v])
/** "[[Page#x|Label]]" -> "Label" */
const plain = (v: unknown) =>
  String(v ?? "")
    .replace(/\[\[([^\]]+)\]\]/g, (_, l: string) => l.split("|").pop()!.split("#")[0])
    .replace(/\*\*|<[^>]+>/g, "")
    .trim()
const linked = (v: unknown) => String(v ?? "").match(/\[\[([^\]|#]+)/)?.[1].trim() ?? plain(v)
const count = (n: number) => n.toLocaleString("en-US")
const big = (n: number) => (n >= 999_500 ? `${(n / 1e6).toFixed(2)} M` : count(n))
const money = (n: number) =>
  n >= 999_500_000 ? `$${(n / 1e9).toFixed(2)} B` : n >= 999_500 ? `$${(n / 1e6).toFixed(2)} M` : `$${count(Math.round(n))}`
const first = (s: string | undefined) => {
  const m = plain(s).match(/^\$?\s*([\d,]+(?:\.\d+)?)/)
  return m ? Number(m[1].replace(/,/g, "")) : null
}
const MONTHS =
  "January February March April May June July August September October November December".split(" ")
/** Reads 2025-03-14, 03-14-2025, 03/14/2025 and March 14, 2025. */
function days(v: unknown): string[] {
  const s = v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "")
  const two = (x: string | number) => String(x).padStart(2, "0")
  const found: string[] = []
  for (const m of s.matchAll(
    /(\d{4})-(\d\d)-(\d\d)|(\d{1,2})[-/](\d{1,2})[-/](\d{4})|([A-Z][a-z]+) (\d{1,2}),? (\d{4})/g,
  )) {
    if (m[1]) found.push(`${m[1]}-${m[2]}-${m[3]}`)
    else if (m[4]) found.push(`${m[6]}-${two(m[4])}-${two(m[5])}`)
    else if (MONTHS.includes(m[7])) found.push(`${m[9]}-${two(MONTHS.indexOf(m[7]) + 1)}-${two(m[8])}`)
  }
  return found
}
const longDay = (d: string) => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}`
const shortDay = (d: string, year = true) =>
  `${MONTHS[+d.slice(5, 7) - 1].slice(0, 3)} ${+d.slice(8)}${year ? `, ${d.slice(0, 4)}` : ""}`
/** "March 14 and 17, 2025" */
function dayList(ds: string[]) {
  if (ds.length < 2) return ds[0] ? longDay(ds[0]) : ""
  const last = ds.at(-1)!
  const same = ds.every((d) => d.slice(0, 7) === last.slice(0, 7))
  return same
    ? `${MONTHS[+last.slice(5, 7) - 1]} ${ds.slice(0, -1).map((d) => +d.slice(8)).join(", ")} and ${+last.slice(8)}, ${last.slice(0, 4)}`
    : ds.map(longDay).join(" and ")
}
const gap = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5)
const arrow = (up: boolean) =>
  `<svg width="11" height="11" viewBox="0 0 11 11" aria-hidden="true"><path d="${up ? "M5.5 1 10 9H1z" : "M5.5 10 1 2h9z"}" fill="currentColor"/></svg>`

// ---------- what each type of filing is called ----------
/** code: the large letters in the header. name: used in sentences. heading: in Filing Definitions. group: the list filter. */
type Kind = { key: string; code: string; pre?: string; name: string; heading: string; group: string }
const kind = (key: string, name: string, heading: string, group: string, code = key, pre = ""): Kind => ({ key, code, pre, name, heading, group })
const INSIDER = "Insiders and large investors"
const REPORT = "Financial reports"
const OFFER = "Share sales and registrations"
const OTHER = "Other"
const KINDS: Record<string, Kind> = {
  f3: kind("f3", "Form 3", "Form 3", INSIDER, "3", "Form"),
  f4: kind("f4", "Form 4", "Form 4", INSIDER, "4", "Form"),
  f144: kind("f144", "Form 144", "Form 144", INSIDER, "144", "Form"),
  d13: kind("d13", "Schedule 13D", "Schedule 13D", INSIDER, "13D"),
  g13: kind("g13", "Schedule 13G", "Schedule 13G", INSIDER, "13G"),
  k8: kind("k8", "8-K", "8-K", "Announcements", "8-K"),
  k10: kind("k10", "10-K", "10-K", REPORT, "10-K"),
  q10: kind("q10", "10-Q", "10-Q", REPORT, "10-Q"),
  late: kind("late", "Form 12b-25", "Form 12b-25", REPORT, "12b-25"),
  ars: kind("ars", "Annual report to shareholders", "Annual Report to Security Holders", REPORT, "ARS"),
  b3: kind("b3", "424B3", "424B3", OFFER, "424B3"),
  b5: kind("b5", "424B5", "424B5", OFFER, "424B5"),
  b7: kind("b7", "424B7", "424B7", OFFER, "424B7"),
  s1: kind("s1", "Form S-1", "Form S-1", OFFER, "S-1"),
  s3: kind("s3", "Form S-3", "Form S-3", OFFER, "S-3"),
  s4: kind("s4", "Form S-4", "Form S-4", OFFER, "S-4"),
  s8: kind("s8", "Form S-8", "Form S-8", OFFER, "S-8"),
  effect: kind("effect", "Notice of Effectiveness", "Notice of Effectiveness", OFFER, "Effect"),
  c425: kind("c425", "Form 425", "Form 425", "Merger news", "425", "Form"),
  a14: kind("a14", "Schedule 14A", "Schedule 14A", OTHER, "14A"),
  sd: kind("sd", "Form SD", "Form SD", OTHER, "SD"),
  a8: kind("a8", "Form 8-A", "Form 8-A", OTHER, "8-A"),
  f15: kind("f15", "Form 15", "Form 15", OTHER, "15", "Form"),
  f25: kind("f25", "Form 25", "Form 25", OTHER, "25", "Form"),
}
const BY_LABEL: [RegExp, string][] = [
  [/12b-25/, "late"], [/13D/, "d13"], [/13G/, "g13"], [/424B5/, "b5"], [/424B3/, "b3"], [/424B7/, "b7"], [/S-1/, "s1"], [/S-3/, "s3"],
  [/S-4/, "s4"], [/S-8/, "s8"], [/14A/, "a14"], [/SD/, "sd"], [/8-A/, "a8"], [/8-K/, "k8"], [/10-K/, "k10"], [/10-Q/, "q10"],
  [/144/, "f144"], [/425/, "c425"], [/Form 3/, "f3"], [/Form 4/, "f4"], [/Form 15/, "f15"], [/25/, "f25"],
] // prettier-ignore
function kindOf(p: Page): Kind {
  if (p.src.includes("/EFFECT/")) return KINDS.effect
  if (/Annual Report to Security Holders/.test(nameOf(p))) return KINDS.ars
  const label = String(p.data.Filing_Type ?? "")
  return KINDS[BY_LABEL.find(([r]) => r.test(label))?.[1] ?? "a14"]
}

/** The numbered sections of an 8-K, in plain words. */
const ITEMS: Record<string, string> = {
  "1.01": "New major agreement",
  "1.02": "Agreement ended",
  "2.01": "Purchase completed",
  "2.02": "Financial results",
  "2.03": "New debt",
  "3.01": "Stock exchange listing",
  "3.02": "Private share sale",
  "3.03": "Shareholder rights",
  "4.01": "Change of auditor",
  "4.02": "Past accounts withdrawn",
  "5.01": "Change of control",
  "5.02": "Officers and directors",
  "5.03": "Company rules",
  "5.05": "Code of ethics",
  "5.06": "No longer a shell company",
  "5.07": "Shareholder votes",
  "7.01": "Public disclosure",
  "8.01": "Other events",
}

/** What happened on a Form 4, from its "Transaction Type" line. */
type Deal = { id: string; chip: string; did: string; title: (who: string, n: string) => string; lede: string; way: -1 | 0 | 1 }
const DEALS: [RegExp, Deal][] = [
  [/^sale/i, { id: "sold", chip: "sold", did: "Sold", title: (w, n) => `${w} sold ${n} shares`, lede: "Sold on the open market.", way: -1 }],
  [/no longer an insider/i, { id: "other", chip: "other", did: "No longer an insider", title: (w) => `${w} is no longer an insider`, lede: "Filed to say that these reports will stop.", way: 0 }],
  [/distribution to fund/i, { id: "dist", chip: "dist", did: "Passed to fund investors", title: (w, n) => `${w} passed on ${n} shares`, lede: "The fund handed shares to its own investors. It was not a sale, and no money changed hands.", way: -1 }],
  [/received from fund/i, { id: "received", chip: "award", did: "Received from a fund", title: (w, n) => `${w} received ${n} shares`, lede: "These shares came from a fund that was passing its holding on to its partners.", way: 1 }],
  [/transfer to family trust/i, { id: "trust", chip: "other", did: "Moved to a family trust", title: (w, n) => `${w} moved ${n} shares to a trust`, lede: "The shares moved to a family trust. It was not a sale.", way: 0 }],
  [/exchange fund/i, { id: "fund", chip: "other", did: "Put into a fund", title: (w, n) => `${w} put ${n} shares into a fund`, lede: "The shares were swapped for a stake in an exchange fund.", way: -1 }],
  [/transfer to own company|^transfer/i, { id: "moved", chip: "other", did: "Moved to own company", title: (w, n) => `${w} moved ${n} shares`, lede: "The shares moved to a company the insider controls. It was not a sale.", way: 0 }],
  [/exchange/i, { id: "swap", chip: "other", did: "Exchanged", title: (w, n) => `${w} exchanged ${n} shares`, lede: "One kind of share was swapped for another. It was not a sale.", way: 0 }],
  [/gift/i, { id: "gift", chip: "other", did: "Gave away", title: (w, n) => `${w} gave away ${n} shares`, lede: "The shares were a gift. It was not a sale.", way: -1 }],
  [/forfeit/i, { id: "forfeit", chip: "other", did: "Gave up", title: (w, n) => `${w} gave up ${n} shares`, lede: "The shares were given up for no payment. It was not a sale.", way: -1 }],
  [/award shares/i, { id: "report", chip: "award", did: "Award shares reported", title: (w, n) => `${w} reported ${n} award shares`, lede: "Shares from an earlier stock award. Some were issued, and the rest still had to vest.", way: 1 }],
  [/award/i, { id: "award", chip: "award", did: "Awarded", title: (w, n) => `${w} was awarded ${n} shares`, lede: "A stock award, given as pay.", way: 1 }],
] // prettier-ignore
const UNKNOWN: Deal = { id: "other", chip: "other", did: "Not confirmed", title: (w) => `${w}: change in holdings`, lede: "", way: 0 }

// ---------- reading a page ----------
/** Splits a page into its facts, any other text in the overview, its notes and its PDFs. */
function read(body: string) {
  const pdfs = [...body.matchAll(/!\[\[([^\]|#]+\.pdf)[^\]]*\]\]/gi)].map((m) => m[1].trim())
  const text = body.replace(/!\[\[[^\]]+\.pdf[^\]]*\]\]/gi, "").replace(/^\s*#SECFiling.*$/gm, "")
  const parts = new Map<string, string>()
  let at = "start"
  for (const line of text.split("\n")) {
    const h = line.match(/^#{1,4}\s+(Filing Overview|Notes|Filing)\s*:?\s*$/i)
    if (h) at = h[1].toLowerCase()
    else parts.set(at, (parts.get(at) ?? "") + line + "\n")
  }
  const facts = new Map<string, string>()
  const rest: string[] = []
  for (const line of `${parts.get("start") ?? ""}\n${parts.get("filing overview") ?? ""}`.split("\n")) {
    const m = line.match(/^\s*\*\*([^*]+?):?\*\*\s*:?\s*(.*?)\s*$/) ?? line.match(/^(Linked Documents?)\s*:\s*(.*?)\s*$/)
    if (m && m[2]) facts.set(m[1].trim(), m[2])
    else if (m) rest.push(`### ${m[1].trim()}`, "")
    else rest.push(line)
  }
  return { facts, rest: tidy(rest.join("\n")), notes: tidy(parts.get("notes") ?? ""), pdfs }
}
/** Notes read the same on every page: no rules, small headings, no stray colons. */
const tidy = (s: string) =>
  s
    .replace(/^\s*-{3,}\s*$/gm, "")
    .replace(/^>\s?\[!summary\].*\n/gim, "")
    .replace(/^#{1,6}\s+(?:Summary|Notes):?\s*$/gim, "")
    .replace(/^#{1,6}\s+(.*?)\s*:?\s*$/gm, "\n### $1\n")
    .replace(/(\$[\d.,]+) ([MB])\b/g, "$1\u00a0$2")
    .replace(/\b(Inc|L\.P)\.(\*\*)?\./g, "$1.$2") // "Inc.." at the end of a sentence
    .replace(/^\s*(?:Insider|Filing Party):.*$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()

type Filing = {
  p: Page
  kind: Kind
  date: string
  year: string
  /** The person or fund a filing is about, or "" for the company's own filings. */
  who: string
  by: string
  title: string
  facts: Map<string, string>
  rest: string
  notes: string
  pdfs: string[]
  deal?: Deal
  shares: number | null
  left: number | null
  price: number | null
  value: number | null
  stake: number | null
  when: string[]
  amended: boolean
}

// ---------- the pages ----------
export function createFilings(pages: Page[], site: Site) {
  const people = new Map(pages.filter((p) => /^(Organization|Financial)\//.test(p.src)).map((p) => [nameOf(p), p]))
  const byName = new Map(pages.map((p) => [nameOf(p), p]))
  const pdfs = new Map(site.files.filter((f) => /\.pdf$/i.test(f)).map((f) => [path.posix.basename(f).toLowerCase(), f]))
  const a = (to: string, text: string, extra = "") => `<a class="internal" href="${esc(to)}"${extra}>${text}</a>`
  const person = (name: string, text = esc(name)) => {
    const p = people.get(name)
    return p ? a(site.url(p.dest), text) : text
  }
  /** A line of Markdown inside a tile: links and bold only. */
  const rich = (s: string) =>
    esc(s.replace(/<[^>]+>/g, ""))
      .replace(/\[\[([^\]]+)\]\]/g, (_, l: string) => {
        const [to, label] = l.split("|")
        const p = byName.get(to.split("#")[0].trim())
        return p ? a(site.url(p.dest), label ?? to) : (label ?? to)
      })
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "$1")

  // "In short" lines from Filing Definitions
  const short = new Map<string, string>()
  for (const s of (pages.find((p) => p.src === DEFINITIONS)?.body ?? "").split(/^## +/m).slice(1)) {
    const line = s.match(/\*\*In short:\*\*\s*(.+)/)
    if (line) short.set(s.slice(0, s.indexOf("\n")).trim(), line[1].trim())
  }

  const isFiling = (p: Page) => p.src.startsWith(FOLDER) && p.src.split("/").length > 3 && Boolean(p.data.Filing_Type)

  function whoOf(p: Page, k: Kind): string {
    if (k.group !== INSIDER) return ""
    const party = list(p.data.Filing_Party)[0]
    const insider = list(p.data.Insider).flat()[0]
    const inName = (x: unknown) => nameOf(p).toLowerCase().includes(plain(x).split(/[\s,]/)[0].toLowerCase())
    if (party && (!insider || inName(party))) return linked(party)
    // a fund's filing lists the person behind it, but the file is named after the fund
    if (insider) {
      const fund = nameOf(p).split(" - ").pop()!.trim()
      return people.get(fund)?.src.startsWith("Financial/")
        ? fund
        : linked(insider)
    }
    return party ? plain(party) : ""
  }
  const tidyWho = (w: string) => w.replace(/^Blackrock Inc$/, "BlackRock").replace(/, L\.P\.$|, LLC$/, "")

  function open(p: Page): Filing {
    const k = kindOf(p)
    const { facts, rest, notes, pdfs } = read(p.body)
    const date = days(p.data.Filing_Date)[0] ?? ""
    const fact = (...names: string[]) => names.map((n) => facts.get(n)).find(Boolean)
    const who = whoOf(p, k)
    const shares = k === KINDS.d13 || k === KINDS.g13 ? (p.data.Shares_Owned ?? null) : first(fact("Number of Shares", "Number of Shares Sold", "Number of Shares to Be Sold", "Number of Shares Beneficially Owned"))
    const type = plain(fact("Transaction Type"))
    const deal = k === KINDS.f4 ? (type ? (DEALS.find(([r]) => r.test(type))?.[1] ?? UNKNOWN) : UNKNOWN) : undefined
    const price = first(fact("Transaction Price"))
    const value = k === KINDS.f144 ? first(fact("Aggregate Market Value")) : deal?.id === "sold" ? (first(fact("Total Value")) ?? (shares !== null && price !== null ? shares * price : null)) : null
    const file = nameOf(p)
    const f: Filing = {
      p, kind: k, date, year: date.slice(0, 4), who, facts, rest, notes, pdfs, deal, price, value,
      by: "", title: "",
      shares: typeof shares === "number" ? shares : null,
      left: first(fact("Remaining Holdings")),
      stake: p.data.Percent_Owned ?? null,
      when: days(p.data.Event_Date ?? fact("Transaction Date", "Approximate Date of Sale", "Approximate Sale Date", "Event Date", "Date of Event Which Requires Filing")),
      amended: /\b(?:Form [34]A|SC 13[DG]A|8-KA|10-KA|S-[14]A|DEFA14A)\b|\bPOS\b|Post-Effective|10-K Amendment/.test(file) && !/DEFA14A/.test(file),
    } // prettier-ignore
    f.by =
      who ? tidyWho(who)
      : k === KINDS.effect ? "the SEC"
      : k === KINDS.f25 || /\bCERT\b/.test(file) ? "Nasdaq"
      : plain(p.data.Filer) || (date < MERGED ? "Vector Acquisition Corporation" : date < NEW_PARENT ? "Rocket Lab USA, Inc." : "Rocket Lab Corporation") // prettier-ignore
    f.title = titleOf(f)
    return f
  }

  const periodEnd = (f: Filing) =>
    days(f.facts.get("Fiscal Year End") ?? (f.facts.get("Reporting Period") ?? "").replace(/(\d)(?:st|nd|rd|th)\b/g, "$1"))[0]
  /** The quarterly report page that matches a 10-Q or 10-K. Filings from before the merger have none. */
  const quarterName = (f: Filing) => {
    const end = periodEnd(f)
    return end && end > MERGED ? `${end.slice(0, 4)} Q${Math.ceil(+end.slice(5, 7) / 3)}` : ""
  }
  const quarters = new Map(pages.filter((p) => p.src.startsWith(QUARTERS) && /^\d{4} Q\d$/.test(nameOf(p))).map((p) => [nameOf(p), p]))

  function titleOf(f: Filing): string {
    const { kind: k, p } = f
    if (p.data.title) return String(p.data.title)
    const who = tidyWho(f.who)
    const n = f.shares === null ? "" : count(f.shares)
    if (f.deal) return f.deal.title(who, n)
    if (k === KINDS.f144) return `${who} plans to sell ${n} shares`
    if (k === KINDS.f3) return `${who}: first report of holdings`
    if (k === KINDS.d13 || k === KINDS.g13)
      return f.stake === null ? `${who}: ownership report` : f.stake ? `${who} reports a ${f.stake}% stake` : `${who} reports no remaining stake`
    const end = periodEnd(f)
    if ((k === KINDS.q10 || k === KINDS.k10) && end) {
      const q = quarterName(f)
      const own = k === KINDS.k10 ? `${end.slice(0, 4)} annual report` : q ? `${q} quarterly report` : `${end.slice(0, 4)} Q${Math.ceil(+end.slice(5, 7) / 3)} quarterly report`
      return `${q ? "" : "Vector Acquisition: "}${own}${f.amended ? ", amended" : ""}`
    }
    if (k === KINDS.late) return /10-Q/.test(nameOf(p)) ? "Notice of a late 10-Q" : "Notice of a late 10-K"
    if (k === KINDS.b3) {
      // a prospectus update wraps another filing, so it is named after it
      const text = `${f.facts.get("Linked Documents") ?? f.facts.get("Linked Document") ?? ""}\n${f.rest}`
      const target = [...text.matchAll(/\[\[([^\]|#]+)/g)]
        .map((m) => byName.get(m[1].trim()))
        .find((x) => x && isFiling(x) && [KINDS.k8, KINDS.q10, KINDS.k10].includes(kindOf(x)))
      const no = nameOf(p).match(/(?:Supplement(?: No\.)? ?\(?)(\d)/)
      if (target) return `Prospectus update${no ? ` ${no[1]}` : ""}: ${open(target).title}`
    }
    const number = nameOf(p).match(/333-\d+(?:-\d+)?/)
    if (k === KINDS.effect) return `Registration ${number?.[0] ?? ""} takes effect`
    const rest = nameOf(p)
      .replace(/^[\d-]+\s*-?\s*/, "")
      .replace(/^(?:(?:POS AM|DEF|DEFA14A|NT|SC|S-\d\w? POS|8-A12B|25-NSE|S3ASR|S-\d+A?|8-?KA?|10-[KQ]A?|424B\d|425|14A|SD|CERT)\b\s*)+/, "")
      .replace(/^\s*-\s*/, "")
      .trim()
    return rest || short.get(k.heading)?.replace(/\.$/, "") || k.name
  }

  const all = pages
    .filter(isFiling)
    .map(open)
    .sort((x, y) => x.date.localeCompare(y.date) || x.p.src.localeCompare(y.p.src))
  const of = new Map(all.map((f) => [f.p, f]))
  const url = (f: Filing) => site.url(f.p.dest)
  const listUrl = (name: string) => site.url(`${name}.md`)

  // ---------- parts of a page ----------
  type Tile = { html: string; cls?: string; lead?: boolean; tall?: boolean }
  const tile = (name: string, value: string, under = "", cls = ""): Tile => ({
    cls,
    html: `<div class="top"><span>${name}</span></div>${value}${under ? `<div class="was">${under}</div>` : ""}`,
  })
  const num = (v: string) => `<div class="num">${v}</div>`
  const unknown = `<div class="unknown">Not confirmed</div>`
  const words = (v: string) => `<div class="words">${v}</div>`
  /** Lays tiles out in threes (twos on phones) and widens the last one so no row has a hole. */
  function grid(tiles: (Tile | null)[]) {
    const ts = tiles.filter((t) => t !== null)
    if (!ts.length) return ""
    const wide = ts.reduce((s, t) => s + (t.lead ? 2 : 1), 0) % 3
    const small = ts.filter((t) => !t.lead && !t.tall).length % 2
    return `<div class="tiles f-tiles">${ts
      .map((t, i) => {
        const last = i === ts.length - 1 && !t.lead
        const cls = ["tile-num", t.lead ? "lead" : "", t.tall ? "m2" : "", t.cls, last && wide ? `w${4 - wide}` : "", last && small ? "m2" : ""]
        const open = t.cls === "report" ? "a" : "div"
        return open === "a" ? t.html.replace("<a ", `<a class="${cls.filter(Boolean).join(" ")}" `) : `<div class="${cls.filter(Boolean).join(" ")}">${t.html}</div>`
      })
      .join("")}</div>`
  }
  function whoTile(name: string, label: string): Tile {
    const face = site.portrait(name)
    const role = people.get(name)?.data.role
    return {
      cls: "who",
      tall: true,
      html: `${face ? `<img src="${face}" alt="" width="84" height="84">` : ""}<div><div class="was">${label}</div><b>${person(name, esc(tidyWho(name)))}</b>${role ? `<div>${esc(plain(role))}</div>` : ""}</div>`,
    }
  }
  const later = (from: string | undefined, to: string) => {
    const n = from ? gap(from, to) : NaN
    return isNaN(n) || n < 0 ? "" : n === 0 ? "Filed the same day" : `Filed ${n} ${n === 1 ? "day" : "days"} later`
  }
  /** "(average of $18.1814 on 2025-03-14 and ...)" -> "Average of $18.1814 on March 14, 2025 and ..." */
  const bracket = (s: string | undefined) => {
    const t = plain(s).match(/\(([^)]*)\)/)?.[1] ?? ""
    const u = t.replace(/\d{4}-\d\d-\d\d/g, (d) => shortDay(d))
    return u ? u[0].toUpperCase() + u.slice(1) : ""
  }

  /**
   * The numbers of a Form 4's key facts, for the page and for its share picture alike.
   * Each fact is [name, value, line under it] in plain text; the page escapes and styles them.
   */
  function form4Facts(f: Filing) {
    const d = f.deal!
    const on = dayList(f.when)
    // "Holdings Before" is only needed when a sale and another change are in the same filing
    const given = first(f.facts.get("Holdings Before"))
    const before = given ?? (f.left !== null && f.shares !== null ? f.left - d.way * f.shares : null)
    const share = before && f.shares !== null ? (f.shares / before) * 100 : null
    const pct = share === null ? "" : share >= 1000 ? count(Math.round(share)) : share.toFixed(1)
    const down = d.way < 0
    const bar =
      d.way && given === null && before !== null && f.left !== null && f.shares !== null && before >= 0
        ? { part: Math.max(1, Math.min(100, (f.shares / Math.max(before, f.left)) * 100)), other: Math.min(before, f.left), shares: f.shares }
        : null
    const change = d.way && pct ? { text: down ? `${pct}% of the reported holding` : `${pct}% more than before`, good: !down } : d.way > 0 && before === 0 ? { text: "First holding reported", good: true } : null
    const sold = d.id === "sold"
    const unsure = "Not confirmed"
    const rest: ([string, string, string] | null)[] = [
      sold ? ["Total value", f.value === null ? unsure : money(f.value), "Shares × average price"] : null,
      f.shares === null
        ? null
        : sold
          ? ["Price per share", f.price === null ? unsure : `$${f.price.toFixed(2)}`, bracket(f.facts.get("Transaction Price"))]
          : d.id === "fund" && f.price
            ? ["Value per share", `$${f.price.toFixed(2)}`, "Used for the swap"]
            : ["Price paid", "$0", "No money changed hands"],
      f.left === null
        ? f.shares === null ? null : ["Holdings left", unsure, ""]
        : [down ? "Holdings left" : "Holdings now", big(f.left), `${f.left >= 999_500 ? `${count(f.left)} shares. ` : ""}${bracket(f.facts.get("Remaining Holdings")).replace(/^Direct( ownership)?$/i, "Held directly").replace(/^Indirect( ownership)?$/i, "Held indirectly")}`.replace(/\. $/, "")],
      sold || !f.when[0] ? null : ["Reported", longDay(f.date), later(f.when.at(-1), f.date)],
    ]
    return {
      d,
      down,
      label: `${d.did}${on ? ` on ${on}` : ""}`,
      say: f.shares === null ? (d.id === "other" && d !== UNKNOWN ? "No shares changed hands" : "Not confirmed") : "",
      change,
      bar,
      rest: rest.filter((x) => x !== null),
    }
  }

  function form4Tiles(f: Filing) {
    const x = form4Facts(f)
    const { d, down } = x
    const bar = x.bar
      ? `<div class="split-bar ${down ? "down" : "up"}" aria-hidden="true">${x.bar.other ? `<i style="width:${(100 - +x.bar.part.toFixed(1)).toFixed(1)}%"></i>` : ""}<i class="part" style="width:${x.bar.other ? x.bar.part.toFixed(1) : 100}%"></i></div>` +
        `<div class="split-key ${down ? "down" : "up"}"><span>${down ? "Kept" : "Already held"} <b>${count(x.bar.other)}</b></span><span class="part">${esc(d.did)} <b>${count(x.bar.shares)}</b></span></div>`
      : ""
    const lead: Tile = {
      lead: true,
      html:
        `<div class="top"><span>${esc(x.label)}</span></div>` +
        (x.say ? `<div class="say">${x.say}</div>` : `<div class="num">${count(f.shares!)} <small>shares</small></div>`) +
        (x.change ? `<span class="change ${x.change.good ? "good" : "bad"}">${x.change.good && x.change.text.startsWith("First") ? "" : `${arrow(x.change.good)} `}${x.change.text}</span>` : "") +
        bar,
    }
    return grid([
      lead,
      f.who ? whoTile(f.who, people.get(f.who)?.src.startsWith("Financial/") ? "Investor" : "Insider") : null,
      ...x.rest.map(([name, value, under]) => tile(name, value === "Not confirmed" ? unknown : name === "Reported" ? words(value) : num(value), esc(under))),
    ])
  }

  /** The share picture of a Form 4 or Form 144, or null for other filings. */
  function cardOf(f: Filing, lede: string): Card | null {
    const role = (name: string) => plain(people.get(name)?.data.role ?? "")
    const who = f.who ? { name: tidyWho(f.who), label: people.get(f.who)?.src.startsWith("Financial/") ? "Investor" : "Insider", role: role(f.who), photo: f.who } : undefined
    const base = { file: path.posix.basename(f.p.dest, ".md"), kind: `${f.amended ? "Amended " : ""}${f.kind.name}`, title: f.title, lede, filed: `filed ${longDay(f.date)}`, who }
    if (f.kind === KINDS.f4 && f.deal) {
      const x = form4Facts(f)
      return {
        ...base,
        lead: {
          label: x.label,
          value: x.say || count(f.shares!),
          unit: x.say ? undefined : "shares",
          change: x.change ?? undefined,
          bar: x.bar ? { kept: x.bar.other, part: f.shares!, keptLabel: `${x.down ? "Kept" : "Already held"} ${count(x.bar.other)}`, partLabel: `${x.d.did} ${count(f.shares!)}`, down: x.down } : undefined,
        },
        tiles: x.rest.map(([label, value, under]): CardTile => ({ label, value, under, words: label === "Reported" || value === "Not confirmed" })),
      }
    }
    if (f.kind === KINDS.f144) {
      const fact = (k: string) => plain(f.facts.get(k) ?? "")
      const tiles: CardTile[] = [{ label: "Market value", value: f.value === null ? "Not confirmed" : money(f.value), under: "When the notice was filed", words: f.value === null }]
      if (fact("Nature of Acquisition Transaction")) tiles.push({ label: "How they got the shares", value: fact("Nature of Acquisition Transaction"), words: true })
      const got = f.facts.get("Date Shares Acquired")
      if (got) tiles.push({ label: "Date acquired", value: dayList(days(got)) || plain(got), words: true })
      if (fact("Name of Broker")) tiles.push({ label: "Broker", value: fact("Name of Broker"), words: true })
      return {
        ...base,
        lead: {
          label: `Planned to sell${f.when[0] ? ` around ${longDay(f.when[0])}` : ""}`,
          value: f.shares === null ? "Not confirmed" : count(f.shares),
          unit: f.shares === null ? undefined : "shares",
          note: "A plan, not proof of a sale. The Form 4 that follows shows what happened.",
        },
        tiles: tiles.slice(0, 3),
      }
    }
    return null
  }
  const cards: Card[] = []

  /**
   * Short links for sharing, such as rklb.wiki/s/k7m2xq9, on the site's own domain (no outside shortener).
   * The code is worked out from the filing's SEC number, so it never changes, even if the page is renamed or moved,
   * and nothing needs to be stored. Only letters and digits that can't be mistaken for each other are used.
   * The redirect helper forwards each one to the page (scripts/prepare.ts adds them to its list).
   */
  const SHORT_ABC = "23456789abcdefghjkmnpqrstuvwxyz"
  const shortCode = (key: string, length: number) => {
    let n = BigInt("0x" + createHash("sha256").update(key).digest("hex"))
    let code = ""
    for (let i = 0; i < length; i++) {
      code += SHORT_ABC[Number(n % 31n)]
      n /= 31n
    }
    return code
  }
  const shortKey = (f: Filing) => f.pdfs.map((x) => path.posix.basename(x).match(/^\d{10}-\d\d-\d{6}/)?.[0]).find(Boolean) ?? f.p.src
  const shorts = new Map<Filing, string>()
  {
    const shareable = all.filter((f) => f.kind === KINDS.f4 || f.kind === KINDS.f144).sort((x, y) => x.date.localeCompare(y.date) || x.p.src.localeCompare(y.p.src))
    const taken = new Map<string, Filing>()
    for (const f of shareable) {
      // 7 characters make a clash very unlikely (about 1 in 10,000 with 2,000 filings). If two ever clash,
      // the later one gets a longer code and the build log says so.
      let length = 7
      let code = shortCode(shortKey(f), length)
      while (taken.has(code)) {
        console.warn(`short link ${code} is used by ${taken.get(code)!.p.src}, so ${f.p.src} gets a longer one`)
        code = shortCode(shortKey(f), ++length)
      }
      taken.set(code, f)
      shorts.set(f, code)
    }
  }

  function form144Tiles(f: Filing) {
    return grid([
      {
        lead: true,
        html: `<div class="top"><span>Planned to sell${f.when[0] ? ` around ${longDay(f.when[0])}` : ""}</span></div>${f.shares === null ? unknown : `<div class="num">${count(f.shares)} <small>shares</small></div>`}<div class="was">A plan, not proof of a sale. The Form 4 that follows shows what happened.</div>`,
      },
      whoTile(f.who, "Insider"),
      tile("Market value", f.value === null ? unknown : num(money(f.value)), "When the notice was filed"),
      f.facts.get("Nature of Acquisition Transaction") ? tile("How they got the shares", words(rich(f.facts.get("Nature of Acquisition Transaction")!))) : null,
      f.facts.get("Date Shares Acquired") ? tile("Date acquired", words(dayList(days(f.facts.get("Date Shares Acquired"))) || rich(f.facts.get("Date Shares Acquired")!))) : null,
      f.facts.get("Name of Broker") ? tile("Broker", words(rich(f.facts.get("Name of Broker")!))) : null,
    ])
  }

  function stakeTiles(f: Filing) {
    const last = all.filter((x) => x.who === f.who && x.stake !== null && x !== f && (x.date < f.date || (x.date === f.date && all.indexOf(x) < all.indexOf(f)))).at(-1)
    const moved = last && f.stake !== null ? Math.round((f.stake - last.stake!) * 100) / 100 : 0
    return grid([
      {
        lead: true,
        html:
          `<div class="top"><span>Share of the company</span></div>${f.stake === null ? unknown : `<div class="num">${f.stake}%</div>`}` +
          (moved ? `<span class="change ${moved > 0 ? "good" : "bad"}">${arrow(moved > 0)} ${Math.abs(moved)} ${Math.abs(moved) === 1 ? "point" : "points"}</span>` : "") +
          (last ? `<div class="was">${last.stake}% in ${a(url(last), `the last report, ${shortDay(last.date)}`)}</div>` : `<div class="was">The first report here from this investor</div>`),
      },
      f.who ? whoTile(f.who, "Investor") : null,
      tile("Shares owned", f.shares === null ? unknown : num(big(f.shares)), f.shares !== null && f.shares >= 999_500 ? `${count(f.shares)} shares` : ""),
      f.when[0] ? tile("As of", words(longDay(f.when[0]))) : null,
    ])
  }

  function quarterTile(q: string): Tile | null {
    const p = quarters.get(q)
    return p
      ? { cls: "report", tall: true, html: `<a href="${site.url(p.dest)}"><span class="top"><span>Quarterly report page</span></span><span class="num">${q}</span><u>See charts, guidance and the call transcript</u></a>` }
      : null
  }

  function eventTiles(f: Filing) {
    const items = list(f.p.data.Items).map(String)
    const about = list(f.p.data.Insider).flat()[0]
    const results = items.includes("2.02") && f.date >= MERGED ? [...quarters].find(([, p]) => Math.abs(gap(days(p.data.date)[0] ?? "1970-01-01", f.date)) <= 3)?.[0] : undefined
    const partners = list(f.p.data.partner).flat().map(String)
    const attached = list(f.p.data.Attached).map(String)
    const bullets = (xs: [string, string][], more = 0) =>
      `<ul class="plain">${xs.map(([n, t]) => `<li><b>${esc(n)}</b> ${esc(t)}</li>`).join("")}${more ? `<li>and ${more} more</li>` : ""}</ul>`
    return grid([
      { lead: true, html: `<div class="top"><span>What was announced</span></div><div class="say">${esc(f.title)}</div>${partners.length ? `<div>With ${partners.map((x) => rich(x)).join(", ")}</div>` : ""}` },
      about ? whoTile(linked(about), "About") : results ? quarterTile(results) : null,
      f.when[0] ? tile("Event date", words(longDay(f.when[0])), later(f.when[0], f.date)) : null,
      items.length ? tile("Reported under", bullets(items.slice(0, 5).map((i) => [i, ITEMS[i] ?? ""]), Math.max(0, items.length - 5))) : null,
      attached.length ? tile("Attached", bullets(attached.map((x) => { const m = x.match(/^([\d.]+(?: to [\d.]+)?)\s+(.*)$/); return m ? [m[1], m[2]] : ["", x] }))) : null,
    ]) // prettier-ignore
  }

  const millions = (v: number) => (Math.abs(v) >= 999.95 ? `$${(Math.abs(v) / 1000).toFixed(2)} B` : `$${Math.abs(v).toFixed(1)} M`)
  function reportTiles(f: Filing) {
    const q = quarterName(f)
    const end = periodEnd(f)
    const yearly = f.kind === KINDS.k10
    const back = `${+q.slice(0, 4) - 1}${q.slice(4)}`
    const names = (x: string) => (yearly ? [1, 2, 3, 4].map((n) => `${x.slice(0, 4)} Q${n}`) : [x])
    /** A year is the sum of its four quarters, or nothing if one is missing. */
    const flow = (x: string, key: string) => {
      const vs = names(x).map((n) => quarters.get(n)?.data[key])
      return vs.every((v) => typeof v === "number") ? (vs as number[]).reduce((s, v) => s + v, 0) : null
    }
    const point = (x: string, key: string) => { const v = quarters.get(x)?.data[key]; return typeof v === "number" ? v : null } // prettier-ignore
    const then = yearly ? "the year before" : "a year ago"
    const made = (name: string, now: number | null, was: number | null, loss = false, lead = false): Tile | null => {
      if (now === null) return null
      const pct = was ? Math.round((now / was - 1) * 100) : 0
      const good = loss ? pct < 0 : pct > 0
      const html = `<div class="top"><span>${loss && now < 0 ? "Net profit" : name}</span></div>${num(millions(now))}${
        pct && now > 0 && was! > 0 ? `<span class="change ${good ? "good" : "bad"}">${arrow(pct > 0)} ${count(Math.abs(pct))}%${loss ? (pct > 0 ? " bigger loss" : " smaller loss") : ""}</span>` : ""
      }${was === null ? "" : `<div class="was">${millions(was)} ${then}</div>`}`
      return { html, lead }
    }
    const revenue = q ? made("Revenue", flow(q, "revenue_gaap"), flow(back, "revenue_gaap"), false, true) : null
    const tiles = [
      revenue ?? (end ? { lead: true, html: `<div class="top"><span>${yearly ? "Year" : "Quarter"} ended</span></div><div class="say">${longDay(end)}</div>${q ? "" : `<div>From before Rocket Lab’s merger, so the figures are Vector Acquisition’s.</div>`}` } : null),
      q ? quarterTile(q) : null,
      q ? made("Net loss", flow(q, "net_loss_gaap"), flow(back, "net_loss_gaap"), true) : null,
      q ? made("Backlog", point(q, "backlog"), point(back, "backlog")) : null,
      q ? made("Cash and securities", point(q, "cash_and_securities"), point(back, "cash_and_securities")) : null,
    ]
    return grid(tiles) + (revenue ? `<p class="small">Figures come from the quarterly report ${yearly ? "pages" : "page"} and are GAAP where that applies.</p>` : "")
  }

  /** Every other type: whatever facts the page lists. */
  const STANDARD = /^(Type of Filing|Filing Type|Filing Date|Insider Name|Insider|Filing Party|Issuer Name and Ticker|Linked Documents?|CIK|Registrant( Name)?|Company Names?|Issuer|Issuer Name|Commission File Number|Change in Holdings)$/
  function otherTiles(f: Filing) {
    const facts = [...f.facts].filter(([k, v]) => !STANDARD.test(k) && !(f.kind === KINDS.f3 && k === "Transaction Type") && !/^(n\/?a|none)$/i.test(plain(v)))
    const ts = facts.slice(0, 8).map(([k, v]): Tile => {
      const ds = days(v)
      const n = first(v)
      const only = /^[$\d,.]+(\s*\([^)]*\))?$/.test(plain(v))
      return ds.length === 1 && plain(v).length < 20 ? tile(esc(k), words(longDay(ds[0]))) : n !== null && only && n >= 1000 ? tile(esc(k), num(plain(v).startsWith("$") ? money(n) : big(n)), [n >= 999_500 ? `${count(n)}` : "", esc(bracket(v))].filter(Boolean).join(". ")) : tile(esc(k), words(rich(v)))
    })
    return grid(f.who ? [whoTile(f.who, people.get(f.who)?.src.startsWith("Organization/People") ? "Insider" : "Investor"), ...ts] : ts)
  }
  const tilesOf = (f: Filing) =>
    f.kind === KINDS.f4 ? form4Tiles(f)
    : f.kind === KINDS.f144 ? form144Tiles(f)
    : f.kind === KINDS.d13 || f.kind === KINDS.g13 ? stakeTiles(f)
    : f.kind === KINDS.k8 && f.p.data.Headline ? eventTiles(f)
    : f.kind === KINDS.k10 || f.kind === KINDS.q10 ? reportTiles(f)
    : otherTiles(f) // prettier-ignore

  function ledeOf(f: Filing) {
    if (f.p.data.Headline) return String(f.p.data.Headline)
    if (f.deal) return f.deal.id === "sold" && /sell-to-cover|tax withholding/i.test(f.notes + (f.facts.get("Transaction Type") ?? "")) ? "Sold automatically to cover the tax due when stock awards vested." : f.deal.lede
    if (f.kind === KINDS.k10 || f.kind === KINDS.q10) {
      const end = periodEnd(f)
      return end ? `Results for the ${f.kind === KINDS.k10 ? "year" : "three months"} to ${longDay(end)}.` : ""
    }
    return ""
  }

  /** What a row in a list says about a filing. */
  function did(f: Filing): { text: string; chip: string; tone: string } {
    if (f.deal) return { text: f.deal.did, chip: f.deal.chip, tone: f.deal.chip === "sold" ? "bad" : f.deal.chip === "award" ? "good" : "" }
    if (f.kind === KINDS.f144) return { text: "Planned to sell", chip: "plan", tone: "" }
    if (f.kind === KINDS.f3) return { text: "First report of holdings", chip: "first", tone: "" }
    return { text: f.stake === null ? "Reported a stake" : f.stake ? `Reported a ${f.stake}% stake` : "Reported no stake", chip: "stake", tone: "" }
  }
  const dash = `<span aria-label="None">–</span>`
  const moneyRow = (f: Filing, label?: string) => {
    const d = did(f)
    return `<tr><td class="nw">${shortDay(f.date)}</td><td>${a(url(f), esc(label ?? d.text))}, ${f.kind.name}</td><td class="r">${f.shares === null ? dash : count(f.shares)}</td><td class="r">${f.value === null ? dash : money(f.value)}</td></tr>`
  }
  const filingTable = (rows: string) =>
    `<table class="f-table"><thead><tr><th scope="col">Filed</th><th scope="col">Filing</th><th scope="col" class="r">Shares</th><th scope="col" class="r">Value</th></tr></thead><tbody>${rows}</tbody></table>`

  function related(f: Filing) {
    const about = f.who || (f.kind === KINDS.k8 ? linked(list(f.p.data.Insider).flat()[0] ?? "") : "")
    if (about) {
      const theirs = all.filter((x) => x.who === about || (!x.who && list(x.p.data.Insider).flat().some((i) => linked(i) === about)))
      const others = theirs.filter((x) => x !== f && x.who).toReversed()
      if (!others.length) return ""
      /** A Form 144 and the Form 4 filed up to a week later describe the same sale. */
      const pair = (notice: Filing, sale: Filing) => notice.kind === KINDS.f144 && sale.deal?.id === "sold" && gap(notice.date, sale.date) >= 0 && gap(notice.date, sale.date) <= 7
      const match = others.find((x) => pair(x, f) || pair(f, x))
      const near = others.filter((x) => x !== match).sort((x, y) => Math.abs(gap(x.date, f.date)) - Math.abs(gap(y.date, f.date)) || y.date.localeCompare(x.date)).slice(0, match ? 4 : 5).sort((x, y) => y.date.localeCompare(x.date)) // prettier-ignore
      const rows = [match ? moneyRow(match, match.kind === KINDS.f144 ? "Notice of this sale" : "The sale itself") : "", ...near.map((x) => moneyRow(x))].join("")
      return `## ${f.who ? "More from" : "Filings about"} ${tidyWho(about)}\n\n${filingTable(rows)}<p class="small">${a(listUrl("SEC Filings (All)"), `All filings from ${esc(tidyWho(about))}`, ` data-who="${esc(tidyWho(about))}"`)}</p>\n`
    }
    const isResults = (x: Filing) => x.kind === KINDS.k8 && list(x.p.data.Items).map(String).includes("2.02")
    const isReport = (x: Filing) => x.kind === KINDS.q10 || x.kind === KINDS.k10
    if (isResults(f) || isReport(f)) {
      const same = all.filter((x) => x !== f && Math.abs(gap(x.date, f.date)) <= 30 && (isReport(f) ? isResults(x) : isReport(x) && !x.amended))
      if (!same.length) return ""
      return `## Same results\n\n<table class="f-table two"><thead><tr><th scope="col">Filed</th><th scope="col">Filing</th></tr></thead><tbody>${same.map((x) => `<tr><td class="nw">${shortDay(x.date)}</td><td>${a(url(x), esc(x.title))}, ${x.kind.name}</td></tr>`).join("")}</tbody></table>\n`
    }
    return ""
  }

  function document(f: Filing) {
    if (!f.pdfs.length) return `## The filing\n\n<p class="small">No PDF has been added for this filing yet.</p>\n`
    const parts = f.pdfs.map((name, i) => {
      const file = pdfs.get(path.posix.basename(name).toLowerCase())
      const to = file ? site.url(file) : ""
      const size = file ? site.size(file) : 0
      const label = size >= 2 ** 20 ? `${(size / 2 ** 20).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} KB`
      const save = `${nameOf(f.p)}${i ? ` (${i + 1})` : ""}.pdf`
      const buttons = to
        ? `<div class="doc-links"><a data-no-popover="true" data-router-ignore href="${esc(to)}" target="_blank" rel="noopener">Open PDF</a><a data-no-popover="true" data-router-ignore href="${esc(to)}" download="${esc(save)}">Download</a></div>`
        : ""
      return `${buttons}<p class="pdf-note">PDF, ${label}. Opens in your phone’s own reader.</p>\n\n<div class="f-pdf">\n\n![[${name}]]\n\n</div>`
    })
    return `<div class="f-doc">\n\n## The filing\n\n${parts.join("\n\n")}\n\n</div>\n`
  }

  // ---------- one filing ----------
  const GROUP = (k: Kind) => (k === KINDS.g13 ? "d13" : k.group === OTHER || (k.group === OFFER && k !== KINDS.b3 && k !== KINDS.effect) || k === KINDS.late || k === KINDS.ars ? "misc" : k.key)
  function build(p: Page, data: Record<string, any>) {
    const f = of.get(p)!
    data.title = f.title
    data.date = f.date
    data.cssclasses = [...list(data.cssclasses), "filing", `is-${f.kind.key}`]
    const row = all.filter((x) => GROUP(x.kind) === GROUP(f.kind))
    const i = row.indexOf(f)
    const named = (x: Filing) => (x.who ? tidyWho(x.who) : x.title)
    const step = (x: Filing | undefined, text: (s: string) => string) => (x ? a(url(x), text(esc(named(x)))) : "")
    const same = GROUP(f.kind) === "misc" ? "filing" : f.kind.name
    const lede = ledeOf(f)
    const what = short.get(f.kind.heading)
    const tiles = tilesOf(f)
    // Form 4 and Form 144 pages get a share picture of their key facts. It is also the picture in a link preview.
    const card = tiles ? cardOf(f, lede) : null
    if (card) {
      card.file = url(f).split("/").pop()!.replace(/\./g, "")
      cards.push(card)
      data.socialImage = `assets/share/${card.file}.png`
      if (lede) data.socialDescription = lede
    }
    const share = card
      ? `<div class="f-share"><button type="button" class="share-btn" data-share-link="/s/${shorts.get(f) ?? ""}" data-share-img="/${esc(data.socialImage)}" data-share-name="${esc(card.file)}.png" data-share-text="${esc(lede ? `${f.title}. ${lede}` : f.title)}" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>Share</button></div>`
      : ""
    // a link to another filing shows that filing's title instead of its file name
    const notes = [f.notes, f.rest].filter(Boolean).join("\n\n").replace(/\[\[([^\]|#]+)\]\]/g, (link, to: string) => {
      const other = byName.get(to.trim())
      return other && of.has(other) ? `[[${to}|${of.get(other)!.title}]]` : link
    })
    return (
      [
        `<div class="filed-by"><p>${f.amended ? "Amended " : ""}${f.kind.name}, filed ${longDay(f.date)} by ${f.who ? person(f.who, esc(f.by)) : esc(f.by)}</p></div>`,
        `<div class="quarter-nav"><p>${step(row[i - 1], (s) => `← ${s}, ${shortDay(row[i - 1].date, row[i - 1].year !== f.year)}`) || "<span>This is the first one</span>"}</p><p>${step(row[i + 1], (s) => `${s}, ${shortDay(row[i + 1].date, row[i + 1].year !== f.year)} →`) || "<span>This is the latest one</span>"}</p></div>`,
        lede ? `<p class="lede">${esc(lede)}</p>` : "",
        what ? `<p class="what"><b>${esc(f.kind.name)}:</b> ${esc(what)} ${a(site.url(DEFINITIONS), "All filing types")}</p>` : "",
        tiles ? `## Key facts\n\n${share}${tiles}\n` : "",
        notes ? `## Notes\n\n<div class="f-notes">\n\n${notes}\n\n</div>\n` : "",
        document(f),
        related(f),
      ]
        .filter(Boolean)
        .join("\n\n") + "\n"
    )
  }

  // ---------- lists ----------
  /** The buttons at the top of a list. The first one stands out. */
  type Go = [page: string, name: string, about: string]
  const links = (...gos: Go[]) =>
    `<div class="f-go">${gos.map(([page, name, about]) => a(listUrl(page), `<b>${esc(name)}</b><span>${esc(about)}</span>`)).join("")}</div>`
  const MORE = `<a href="https://investors.rocketlabcorp.com/financial-information/sec-filings">Rocket Lab’s investor page</a>`
  const newest = all.at(-1)
  /** Says how far the archive goes. It sits just above the table, beside the count. */
  const fresh = newest ? `<p class="f-fresh">Filings up to ${longDay(newest.date)}. Newer ones are on ${MORE}.</p>` : ""
  const options = (xs: string[], every: string) => `<option value="">${every}</option>${xs.map((x) => `<option>${esc(x)}</option>`).join("")}`
  const tallies = (fs: Filing[], key: (f: Filing) => string) => {
    const m = new Map<string, number>()
    for (const f of fs) m.set(key(f), (m.get(key(f)) ?? 0) + 1)
    return m
  }
  const chips = (xs: [string, string, number][], total: number) =>
    `<div class="f-chips" role="group" aria-label="Show"><button type="button" data-type="" aria-pressed="true">Everything <small>${total}</small></button>${xs
      .filter(([, , n]) => n)
      .map(([id, label, n]) => `<button type="button" data-type="${esc(id)}" aria-pressed="false">${esc(label)} <small>${n}</small></button>`)
      .join("")}</div>`
  const controls = (fs: Filing[], who: string, years: boolean) =>
    `<div class="f-pick">${years ? `<label>Year<select data-by="year">${options([...new Set(fs.map((f) => f.year))].sort().reverse(), "All years")}</select></label>` : ""}<label>Person or fund<select data-by="who">${options([...new Set(fs.map((f) => tidyWho(f.who)).filter(Boolean))].sort((x, y) => x.localeCompare(y)), who)}</select></label><p class="f-count" aria-live="polite"><span>${fs.length} filings</span><button type="button" class="f-clear" hidden>Clear filters</button></p></div>`
  /** One bar a year. With a second amount, the bar is stacked and a key explains the two parts. */
  const bars = (title: string, note: string, years: [string, number, string, number?][], keys?: [string, string]) => {
    const most = Math.max(...years.map(([, v, , extra]) => v + (extra ?? 0)), 1)
    const tall = (v: number) => Math.round((v / most) * 118)
    const key = keys ? `<p class="f-key"><span>${keys[0]}</span><span class="swap">${keys[1]}</span></p>` : ""
    return `<div class="f-years"><p class="chart-name">${title}</p>${note ? `<p>${note}</p>` : ""}${key}<div>${years
      .map(([y, v, label, extra]) => {
        const also = extra ? `, plus ${money(extra)} swapped` : ""
        return `<button type="button" data-year="${y}" aria-pressed="false" aria-label="${y}: ${label}${also}"${also ? ` title="${y}: ${label} sold${also}"` : ""}><span>${label}</span>${extra ? `<i class="swap" style="height:${Math.max(4, tall(extra))}px"></i>` : ""}<i style="height:${tall(v)}px"></i><b>${y}</b></button>`
      })
      .join("")}</div></div>`
  }
  const row = (f: Filing, type: string, cells: string) => `<tr data-type="${esc(type)}" data-year="${f.year}" data-who="${esc(tidyWho(f.who))}">${cells}</tr>`
  const wrap = (html: string) => `<div class="filing-list" data-shown="${SHOWN}">${html}<button type="button" class="f-more" hidden>Show more</button></div>`
  const yearsOf = (fs: Filing[]) => {
    const ys = fs.map((f) => +f.year)
    const from = Math.min(...ys)
    return Array.from({ length: Math.max(...ys) - from + 1 }, (_, i) => String(from + i))
  }

  const yearList = (src: string) => src.match(/^SEC Filings \((\d{4})\)\.md$/)?.[1]

  function everything(year?: string) {
    const fs = all.filter((f) => !year || f.year === year).toReversed()
    const groups = tallies(fs, (f) => f.kind.group)
    const order = ["Announcements", REPORT, INSIDER, OFFER, "Merger news", OTHER]
    const years = tallies(fs, (f) => f.year)
    const body = fs
      .map((f) =>
        row(f, f.kind.group, `<td class="nw wide-only">${shortDay(f.date)}</td><td>${a(url(f), esc(f.title))}<span class="narrow">${shortDay(f.date)}, ${f.kind.name}</span></td><td class="wide-only">${f.kind.name}</td><td class="wide-only">${f.who ? person(f.who, esc(tidyWho(f.who))) : esc(f.by.replace(/ USA, Inc\.$| Corporation$/, ""))}</td>`),
      )
      .join("")
    return (
      `<p class="lede">The documents Rocket Lab and its insiders ${year ? `filed with the SEC in ${year}` : "have filed with the SEC since 2020"}, readable on the page.</p>\n\n${links(["Insider Sales", "Insider sales", "Who sold, how much and when"], ...(year ? [["SEC Filings (All)", "All SEC filings", "Every year in one list"] as Go] : []), ["Filings/Filing Definitions", "Filing types", "What each one means"])}\n\n` +
      wrap(
        (year ? "" : bars("Filings by year", "Select a year to see only its filings.", yearsOf(fs).map((y) => [y, years.get(y) ?? 0, String(years.get(y) ?? 0)]))) +
          chips(order.map((g) => [g, g, groups.get(g) ?? 0]), fs.length) +
          controls(fs, "Everyone", !year) +
          fresh +
          `<table class="f-list"><thead><tr><th scope="col" class="wide-only">Filed</th><th scope="col">Filing</th><th scope="col" class="wide-only">Type</th><th scope="col" class="wide-only">Filed by</th></tr></thead><tbody>${body}</tbody></table>`,
      ) +
      "\n"
    )
  }

  /** Every open-market sale, newest first. A corrected filing repeats a sale that is already counted, so it is left out. */
  const openSales = (() => {
    const sold = all.filter((f) => f.deal?.id === "sold" && f.value !== null).toReversed()
    const key = (f: Filing) => `${f.who}|${f.when.join()}|${f.shares}`
    return sold.filter((f) => !(f.amended && sold.some((x) => x !== f && !x.amended && key(x) === key(f))))
  })()
  const soldIn = (y: string) => openSales.filter((f) => f.year === y).reduce((s, f) => s + f.value!, 0)
  const inMillions = (v: number) => (v ? `$${(v / 1e6).toFixed(1)} M` : "$0")

  /** The insider sales half of the SEC filings panel on the home page: a bar for each year. */
  function homeSales() {
    const ys = yearsOf(openSales)
    const most = Math.max(...ys.map(soldIn), 1)
    const page = `.${listUrl("Insider Sales")}`
    const short = (v: number) => (v >= 10e6 ? `$${Math.round(v / 1e6)} M` : inMillions(v))
    return (
      `<h3><a href="${page}">Insider sales</a></h3><p class="by">Sold on the open market, by year filed</p>` +
      `<div class="sales-years">${ys.map((y) => `<a href="${page}" data-no-popover="true" data-list-year="${y}" aria-label="${y}: ${inMillions(soldIn(y))}"><span>${short(soldIn(y))}</span><i style="--h:${(soldIn(y) / most).toFixed(3)}"></i><b>${y}</b></a>`).join("")}</div>`
    )
  }

  function insiders() {
    const fs = all.filter((f) => f.kind.group === INSIDER && f.kind !== KINDS.f3).toReversed()
    const names: [string, string][] = [["sold", "Sold"], ["plan", "Planned to sell"], ["award", "Received"], ["dist", "Passed to fund investors"], ["other", "Other changes"], ["stake", "Stake reports"]] // prettier-ignore
    const n = tallies(fs, (f) => did(f).chip)
    // shares put into an exchange fund: the forms use the sale code, but nothing was sold for cash
    const swaps = fs.filter((f) => f.facts.has("Swapped Into a Fund")).toReversed()
    const swapped = (xs: Filing[]) => xs.reduce((s, f) => s + (first(f.facts.get("Swapped Into a Fund")) ?? 0), 0)
    const years = yearsOf(fs).map((y): [string, number, string, number] => {
      const v = soldIn(y)
      return [y, v, inMillions(v), swapped(swaps.filter((f) => f.year === y))]
    })
    const swapYears = years.filter(([, , , s]) => s).map(([y, , , s]) => `$${(s / 1e6).toFixed(1)}\u00a0M in ${y}`).join(", ")
    const top = years.reduce((x, y) => (y[1] > x[1] ? y : x))
    const largest = openSales.filter((f) => f.year === top[0]).sort((x, y) => y.value! - x.value!)[0]
    const note = largest && largest.value! > top[1] / 2 ? `$${(largest.value! / 1e6).toFixed(1)} M of ${top[0]}’s sales is ${a(url(largest), `one sale by ${esc(tidyWho(largest.who))}`)}.` : ""
    const body = fs
      .map((f) => {
        const d = did(f)
        const tone = d.tone ? ` class="${d.tone}"` : ""
        const form = f.kind.name
        const fixed = f.deal?.id === "sold" && f.amended ? " (corrected)" : ""
        return row(f, d.chip, `<td class="nw wide-only">${shortDay(f.date)}</td><td>${a(url(f), esc(tidyWho(f.who)))}<span class="narrow"><b${tone}>${d.text}${fixed}</b><br>${shortDay(f.date)}, ${form}</span></td><td class="wide-only"><b${tone}>${d.text}${fixed}</b>, ${form}</td><td class="r">${f.shares === null ? dash : count(f.shares)}</td><td class="r">${f.value === null ? dash : money(f.value)}</td>`)
      })
      .join("")
    // the forms use the sale code for these, so the page says why they are not in the totals
    const swapNote = swaps.length
      ? ` Some insiders swapped shares for a stake in an exchange fund, which pools shares from many owners. The SEC forms use the sale code for these swaps, so other trackers may count them as sales. The dollar amounts on the chart leave them out: ${swaps.map((f) => a(url(f), `${esc(tidyWho(f.who))}, ${shortDay(f.when[0] ?? f.date)}`)).join(" and ")}.`
      : ""
    return (
      `<p class="lede">Who sold or received Rocket Lab shares, from the forms that directors, executives and large investors must file.</p>\n\n${links(["SEC Filings (All)", "All SEC filings", "Announcements, reports and more"], ["Filings/Filing Definitions", "Filing types", "What each one means"])}\n\n` +
      wrap(
        bars(swaps.length ? "Shares sold or swapped, by year filed" : "Sold on the open market, by year filed", note, years, swaps.length ? ["Sold on the open market (the amount above each bar)", `Swapped into an exchange fund: ${swapYears}`] : undefined) +
          chips(names.map(([id, label]) => [id, label, n.get(id) ?? 0]), fs.length) +
          controls(fs, "Everyone", true) +
          fresh +
          `<table class="f-list"><thead><tr><th scope="col" class="wide-only">Filed</th><th scope="col">Who</th><th scope="col" class="wide-only">What happened</th><th scope="col" class="r">Shares</th><th scope="col" class="r">Value</th></tr></thead><tbody>${body}</tbody></table>`,
      ) +
      `<p class="small">Only “Sold” is an open-market sale. Its value is shares × average price. Shares that were awarded, given away or passed to a fund’s investors have no price. The shares in a stake report are everything that investor owned.${swapNote}</p>\n`
    )
  }

  const LISTS: Record<string, () => string> = { "SEC Filings (All).md": () => everything(), "Insider Sales.md": insiders }
  /** Every filing about a person, newest first, for their own page. */
  const about = (name: string) => all.filter((f) => f.who === name || list(f.p.data.Insider).flat().some((i) => linked(i) === name)).toReversed()
  const filed = (name: string) =>
    about(name).map((f) => {
      const own = f.kind.group === INSIDER
      const d = did(f)
      const text = own && f.shares !== null && (f.deal || f.kind === KINDS.f144) ? `${d.text}: ${count(f.shares)} shares` : own ? d.text : f.title
      return { date: f.date, url: url(f), text, note: [f.value === null ? "" : money(f.value), f.kind.name].filter(Boolean).join(", ") }
    })
  /** What a person held after each filing that gives a total, oldest first. A filing without a total is skipped. */
  const holdings = (name: string) =>
    about(name)
      .toReversed()
      .flatMap((f) => {
        const stake = f.kind === KINDS.d13 || f.kind === KINDS.g13
        const left = stake ? f.shares : f.kind === KINDS.f4 ? f.left : null
        return left === null ? [] : [{ date: f.date, url: url(f), form: f.kind.name, left, detail: esc(bracket(f.facts.get("Remaining Holdings"))) }]
      })
  return {
    homeSales,
    filed,
    /** The newest filings and open-market sales, for the home page and the Investors page. */
    latest: (n: number) => all.toReversed().slice(0, n).map((f) => ({ date: f.date, url: url(f), title: f.title, note: f.kind.name })),
    sales: (n: number) => openSales.slice(0, n).map((f) => ({ date: f.date, url: url(f), who: tidyWho(f.who), shares: f.shares === null ? "" : count(f.shares), value: money(f.value!) })),
    titleOf: (p: Page) => of.get(p)?.title ?? nameOf(p),
    holdings,
    applies: (p: Page) => of.has(p) || p.src in LISTS || Boolean(yearList(p.src)),
    /** The short links: [code, address of the page]. */
    shortLinks: () => [...shorts].map(([f, code]) => [code, url(f)] as [string, string]),
    /** The share pictures to draw, once every page is built (scripts/share-card.ts). */
    cards: () => cards,
    build(p: Page, data: Record<string, any>) {
      if (of.has(p)) return build(p, data)
      const year = yearList(p.src)
      if (p.src !== "Insider Sales.md") data.title = year ? `SEC filings in ${year}` : "SEC filings"
      return year ? everything(year) : LISTS[p.src]()
    },
  }
}

/** Runs in the reader's browser: the filters on the list pages. Without it, the whole list is shown. */
export const filterScript = `document.addEventListener("nav", () => {
  // "All filings from ..." opens the list with that person already chosen
  for (const a of document.querySelectorAll("a[data-who]")) {
    const to = new URL(a.href)
    to.searchParams.set("who", a.dataset.who)
    a.href = to.href
  }
  // a year on the home page opens the list with that year already chosen
  for (const a of document.querySelectorAll("a[data-list-year]")) {
    const to = new URL(a.href)
    to.searchParams.set("year", a.dataset.listYear)
    a.href = to.href
  }
  // the Share button above a filing's key facts. On a phone it opens the phone's own share menu with the picture;
  // elsewhere a small menu: post on X, copy the link, or save the picture.
  // X's post link can't carry a picture, so "Post on X" copies the picture first and the reader pastes it into the post.
  // The post holds only the link, whose preview is the same picture, so it shows even if nothing is pasted.
  for (const btn of document.querySelectorAll(".share-btn")) {
    if (btn.dataset.ready) continue
    btn.dataset.ready = "1"
    const box = btn.parentElement
    // the short link on this site's own domain (rklb.wiki/s/...), which forwards to this page
    const page = btn.dataset.shareLink && btn.dataset.shareLink !== "/s/" ? location.origin + btn.dataset.shareLink : location.origin + location.pathname
    const text = btn.dataset.shareText
    const img = btn.dataset.shareImg
    const name = btn.dataset.shareName
    const menu = document.createElement("div")
    menu.className = "share-menu"
    menu.hidden = true
    menu.setAttribute("role", "menu")
    const canCopy = Boolean(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write)
    const keys = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘V" : "Ctrl+V"
    const x = "https://x.com/intent/post?url=" + encodeURIComponent(page)
    menu.innerHTML =
      '<a role="menuitem" data-x data-no-popover="true" data-router-ignore target="_blank" rel="noopener noreferrer" href="' + x + '">Post on X' +
      (canCopy ? "<small>The picture is copied for you. Paste it into the post with " + keys + ".</small>" : "") + "</a>" +
      '<button type="button" role="menuitem" data-copy>Copy link</button>' +
      '<a role="menuitem" data-no-popover="true" data-router-ignore download="' + name + '" href="' + img + '">Save picture</a>' +
      (navigator.canShare ? '<button type="button" role="menuitem" data-more>More ways to share</button>' : "")
    box.append(menu)
    // the picture, fetched once when the menu first opens, so copying it is quick
    let picture = null
    const load = () => (picture = picture || fetch(img).then((r) => (r.ok ? r.blob() : Promise.reject(new Error("no picture")))))
    const show = (open) => {
      menu.hidden = !open
      btn.setAttribute("aria-expanded", String(open))
      if (open && canCopy) load().catch(() => {})
    }
    const native = async () => {
      try {
        const blob = await (await fetch(img)).blob()
        const file = new File([blob], name, { type: "image/png" })
        const data = navigator.canShare({ files: [file] }) ? { files: [file], text: text + " " + page } : { text: text, url: page }
        await navigator.share(data)
        return true
      } catch (e) {
        return e && e.name === "AbortError"
      }
    }
    btn.addEventListener("click", async () => {
      if (menu.hidden && navigator.canShare && matchMedia("(pointer: coarse)").matches && (await native())) return
      show(menu.hidden)
    })
    menu.addEventListener("click", async (e) => {
      const t = e.target.closest("a, button")
      if (!t) return
      if (t.hasAttribute("data-x")) {
        e.preventDefault()
        // the copy starts straight away, inside the click, as Safari requires; the picture is handed over when it has arrived
        if (canCopy) {
          try { await navigator.clipboard.write([new ClipboardItem({ "image/png": load() })]) } catch {}
        }
        const w = window.open(t.href, "_blank")
        if (w) w.opener = null
        else location.href = t.href
        show(false)
        return
      }
      if (t.hasAttribute("data-copy")) {
        e.preventDefault()
        try { await navigator.clipboard.writeText(page); t.textContent = "Link copied" } catch { t.textContent = page }
        setTimeout(() => { t.textContent = "Copy link"; show(false) }, 1400)
        return
      }
      if (t.hasAttribute("data-more")) { e.preventDefault(); await native() }
      show(false)
    })
    const away = (e) => { if (!box.contains(e.target)) show(false) }
    const esc = (e) => { if (e.key === "Escape" && !menu.hidden) { show(false); btn.focus() } }
    document.addEventListener("click", away)
    document.addEventListener("keydown", esc)
    window.addCleanup?.(() => { document.removeEventListener("click", away); document.removeEventListener("keydown", esc) })
  }
  // a kind of mission on the home page opens the Missions list with that button pressed
  for (const a of document.querySelectorAll("a[data-list-kind]")) {
    const to = new URL(a.href)
    to.searchParams.set("kind", a.dataset.listKind)
    a.href = to.href
  }
  for (const box of document.querySelectorAll(".filing-list")) {
    const rows = [...box.querySelectorAll("tbody tr")]
    const chips = [...box.querySelectorAll(".f-chips button")]
    const bars = [...box.querySelectorAll(".f-years button")]
    const picks = [...box.querySelectorAll("select")]
    const more = box.querySelector(".f-more")
    const clear = box.querySelector(".f-clear")
    const step = +box.dataset.shown
    const on = { type: "", year: "", who: "" }
    let shown = step
    const fits = (r, skip) => Object.keys(on).every((k) => k === skip || !on[k] || r.dataset[k] === on[k])
    const draw = () => {
      const hits = rows.filter((r) => fits(r))
      const open = new Set(hits.slice(0, shown))
      for (const r of rows) r.hidden = !open.has(r)
      for (const c of chips) {
        c.setAttribute("aria-pressed", String(c.dataset.type === on.type))
        c.querySelector("small").textContent = rows.filter((r) => fits(r, "type") && (!c.dataset.type || r.dataset.type === c.dataset.type)).length
      }
      for (const b of bars) b.setAttribute("aria-pressed", String(b.dataset.year === on.year))
      for (const s of picks) s.value = on[s.dataset.by]
      const left = hits.length - open.size
      more.hidden = left <= 0
      more.textContent = "Show " + Math.min(step, left) + " more"
      clear.hidden = !(on.type || on.year || on.who)
      box.querySelector(".f-count span").textContent = hits.length ? hits.length + (hits.length === 1 ? " filing" : " filings") : "No filings match"
    }
    const set = (change) => { Object.assign(on, change); shown = step; draw() }
    for (const c of chips) c.addEventListener("click", () => set({ type: c.dataset.type }))
    for (const b of bars) b.addEventListener("click", () => set({ year: on.year === b.dataset.year ? "" : b.dataset.year }))
    for (const s of picks) s.addEventListener("change", () => set({ [s.dataset.by]: s.value }))
    clear.addEventListener("click", () => set({ type: "", year: "", who: "" }))
    more.addEventListener("click", () => { shown += step; draw() })
    for (const by of ["who", "year"]) {
      const want = new URLSearchParams(location.search).get(by)
      if (want && picks.some((s) => s.dataset.by === by && [...s.options].some((o) => o.value === want))) on[by] = want
    }
    draw()
  }
})`
