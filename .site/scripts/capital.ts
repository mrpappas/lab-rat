/**
 * Builds the Capital raises list, every page in Financial/Capital Raises that has a `kind`, and the charts on Acquisitions.
 *
 * Everything is worked out from the properties of the pages, so nothing is typed twice:
 * - a raise page: `kind`, `status`, `date`, `ended`, `limit`, `raised`, `costs`, `shares` and so on (money in $ millions).
 * - a company Rocket Lab bought (Organization/Subsidiaries): `acquired`, `announced`, `price`, and how it was paid
 *   (`paid_cash`, `paid_shares`, `paid_later`, `paid_debt` in $ millions, and `shares_issued`).
 * The two link to each other: a raise names the purchases it helped pay for in `acquisitions`.
 * The rules are in CLAUDE.md under "Capital raise pages" and "People and partner pages".
 */
import path from "node:path"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Site = { url: (dest: string) => string }

export const RAISES = "Financial/Capital Raises/"
export const RAISE_LIST = "Financial/Capital Raises.md"
/** kind -> [the group it is drawn in, its name in a sentence] */
export const RAISE_KINDS: Record<string, [Group, string]> = {
  "Share sale": ["share", "Share sale"],
  "Convertible notes": ["notes", "Convertible notes"],
  Loan: ["loan", "Loan"],
  "Public listing": ["listing", "Public listing"],
  Warrants: ["listing", "Warrants"],
}
export const RAISE_STATUS: Record<string, [string, string]> = {
  Complete: ["Complete", "finished"],
  Converted: ["Swapped for shares", "finished"],
  Repaid: ["Repaid", "finished"],
  Cancelled: ["Cancelled, never used", "unknown"],
  Conditional: ["Offered, not signed", "unknown"],
  Active: ["Still owed", "running"],
}
type Group = "share" | "notes" | "loan" | "listing"
const GROUPS: [Group, string, string][] = [
  ["share", "Share sales", "Programs that sell new shares on the stock market a little at a time, at the going price. Each bar is as long as the program’s limit, and the filled part is what was sold."],
  ["notes", "Convertible notes", "Loans that the lender can swap for shares instead of being paid back."],
  ["loan", "Loans", "Money borrowed, promised or taken on with a company Rocket Lab bought."],
  ["listing", "Going public", "How Rocket Lab’s shares came to trade on Nasdaq in August 2021, and the warrants that came with it."],
]
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const list = (v: unknown): string[] => (v == null || v === "" ? [] : Array.isArray(v) ? v.flat(3).map(String) : [String(v)])
const fileName = (p: Page) => path.basename(p.src, ".md")
const targets = (v: unknown) => list(v).flatMap((s) => [...s.matchAll(/\[\[([^\]|#]+)/g)].map((m) => m[1].trim()))
const plain = (s: string) => s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").trim()
const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "").trim())
const day = (v: unknown): string => {
  const m = iso(v).match(/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?/)
  if (!m) return iso(v)
  return m[3] ? `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}` : m[2] ? `${MONTHS[+m[2] - 1]} ${m[1]}` : m[1]
}
const monthOf = (v: unknown) => day(iso(v).slice(0, 7))
const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : null)
const n = (x: number) => Math.round(x).toLocaleString("en-US")
/** $ millions in words: 0.126 -> "$126,000", 396.647 -> "$396.6 million", 1944.37 -> "$1.94 billion" */
export const money = (x: number) => (x >= 1000 ? `$${(x / 1000).toFixed(2)} billion` : x >= 1 ? `$${x.toFixed(1)} million` : `$${n(x * 1e6)}`)
/** The same, short, for a chart: "$1.94 B", "$396.6 M", "$126 K" */
const short = (x: number) => (x >= 1000 ? `$${(x / 1000).toFixed(2)} B` : x >= 1 ? `$${x.toFixed(x >= 100 ? 0 : 1)} M` : `$${n(x * 1000)} K`)
const many = (k: number, one: string, more = one + "s") => `${n(k)} ${k === 1 ? one : more}`
const time = (v: unknown) => {
  const m = iso(v).match(/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?/)
  return m ? Date.UTC(+m[1], +(m[2] ?? 1) - 1, +(m[3] ?? 1)) : NaN
}
/** "$80 million" -> 80, "About $8.0 billion" -> 8000 */
const worth = (v: unknown) => {
  const m = String(v ?? "").match(/([\d.,]+)\s*(billion|million)/i)
  return m ? +m[1].replace(/,/g, "") * (/b/i.test(m[2]) ? 1000 : 1) : 0
}

export function createCapital(pages: Page[], site: Site) {
  const byName = new Map(pages.map((p) => [fileName(p).toLowerCase(), p]))
  const a = (p: Page, shown: string, more = "") => `<a href="${esc(site.url(p.dest))}"${more}>${shown}</a>`
  const link = (name: string, shown = name) => (byName.get(name.toLowerCase()) ? a(byName.get(name.toLowerCase())!, esc(shown)) : esc(shown))
  const nameOf = (p: Page) => String(p.data.title ?? fileName(p)).trim()
  /** "2025 March Share Sale Program" -> "March 2025 share sale program" is too long for a chart: "Mar 2025 program" */
  const brief = (p: Page) => {
    const f = fileName(p)
    const m = f.match(/^(\d{4}) (\w+) Share Sale Program$/)
    if (m) return `${m[2].slice(0, 3)} ${m[1]} program`
    const SHORT: Record<string, string> = { "Initial Public Offering": "Public listing", "Warrant Redemption": "Warrant redemption", "Hercules Capital Loan": "Hercules loan", "Trinity Capital Equipment Financing": "Trinity loan", "Convertible Senior Note": "Convertible notes", "Iridium Bridge Loan": "Bridge loan", "Office of Strategic Capital Loan": "Pentagon loan offer", "Iridium Term Loans": "Iridium’s loans" }
    const rest = f.replace(/^\d{4} /, "")
    return SHORT[rest] ?? rest
  }
  const raises = pages.filter((p) => p.src.startsWith(RAISES) && RAISE_KINDS[String(p.data.kind)]).sort((x, y) => iso(x.data.date).localeCompare(iso(y.data.date)))
  const rounds = pages.filter((p) => p.src.startsWith(RAISES) && !p.data.kind).sort((x, y) => fileName(y).localeCompare(fileName(x)))
  const groupOf = (p: Page) => RAISE_KINDS[String(p.data.kind)][0]
  const statusOf = (p: Page) => RAISE_STATUS[String(p.data.status)] ?? ["Not confirmed", "unknown"]
  const chip = (p: Page) => `<em class="c-st s-${statusOf(p)[1]}">${statusOf(p)[0]}</em>`
  const raised = (p: Page) => num(p.data.raised) ?? 0
  /** Since the listing: a loan taken before it is shown, but not added up. */
  const counted = raises.filter((p) => !p.data.before_listing)
  const byYear = (p: Page): [string, number][] =>
    p.data.raised_by_year && typeof p.data.raised_by_year === "object" ? Object.entries(p.data.raised_by_year).map(([y, v]) => [String(y), +(v as number)]) : [[iso(p.data.date).slice(0, 4), raised(p)]]
  const bought = pages
    .filter((p) => p.src.startsWith("Organization/Subsidiaries/") && p.data.acquired)
    .sort((x, y) => iso(y.data.acquired).localeCompare(iso(x.data.acquired)) || fileName(x).localeCompare(fileName(y)))
  /** The raises that name this company in `acquisitions`. */
  const paidWith = (company: Page) => raises.filter((r) => r.data.status !== "Cancelled" && !num(r.data.taken_on) && targets(r.data.acquisitions).some((t) => t.toLowerCase() === fileName(company).toLowerCase()))
  const companyName = (p: Page) => fileName(p).replace(/ \(PSC\)$/, "").replace(/ (Inc|Technologies|Corporation|Limited)$/, "")
  /** A purchase dated the 1st is only known to the month, as on people's pages. */
  const closed = (p: Page) => (/-01$/.test(iso(p.data.acquired)) ? monthOf(p.data.acquired) : day(p.data.acquired))
  const legend = (items: [string, string][]) => `<p class="k-legend">${items.map(([cls, name]) => `<span><i class="${cls}"></i>${esc(name)}</span>`).join("")}</p>`

  // ---------- a line of time, shared by both pages ----------
  /** `from` and `to` are the first and last year shown. Returns where a day falls, in percent. */
  const axis = (from: number, to: number) => {
    const start = Date.UTC(from, 0, 1)
    const end = Date.UTC(to + 1, 0, 1)
    const at = (v: unknown) => Math.max(0, Math.min(100, ((time(v) - start) / (end - start)) * 100))
    const years = Array.from({ length: to - from + 1 }, (_, i) => from + i)
    const head = `<div class="k-years" aria-hidden="true">${years.map((y) => `<span style="left:${at(`${y}-01-01`).toFixed(2)}%"><b class="wide-only">${y}</b><b class="narrow">’${String(y).slice(2)}</b></span>`).join("")}</div>`
    const lines = years.slice(1).map((y) => `<i class="k-line" style="left:${at(`${y}-01-01`).toFixed(2)}%"></i>`).join("")
    return { at, head, lines }
  }
  const span = (at: (v: unknown) => number, from: unknown, to: unknown) => {
    const l = at(from)
    return `left:${l.toFixed(2)}%;width:${Math.max(0, at(to) - l).toFixed(2)}%`
  }

  // ---------- the Capital raises list ----------
  function index() {
    const total = counted.reduce((s, p) => s + raised(p), 0)
    const shareSales = counted.filter((p) => groupOf(p) === "share")
    const sold = shareSales.reduce((s, p) => s + raised(p), 0)
    const soldShares = shareSales.reduce((s, p) => s + (num(p.data.shares) ?? 0), 0)
    const borrowed = counted.filter((p) => groupOf(p) === "notes" || groupOf(p) === "loan")
    const lent = borrowed.reduce((s, p) => s + raised(p), 0)
    const owed = raises.reduce((s, p) => s + (num(p.data.outstanding) ?? 0), 0)
    const takenOn = raises.reduce((s, p) => s + (num(p.data.taken_on) ?? 0), 0)
    const newest = counted.filter((p) => raised(p) > 0).at(-1)
    const numTile = (big: string, what: string, under: string, cls = "") => `<div class="tile-num${cls}"><div class="num">${esc(big)}</div><div class="was">${esc(what)}</div><div class="was">${under}</div></div>`
    const tiles = [
      numTile(money(total), "raised since going public", `Before costs, from ${iso(counted[0]?.data.date).slice(0, 4)} to ${monthOf(newest?.data.ended ?? newest?.data.date)}`, " lead"),
      numTile(money(sold), "from selling new shares", `${many(shareSales.length, "program")}, ${(soldShares / 1e6).toFixed(1)} million shares`),
      numTile(money(lent), "borrowed", owed ? `${money(owed)} of it is still owed` : "All of it repaid or swapped for shares"),
      ...(takenOn ? [numTile(money(takenOn), "of loans came with Iridium", "Not raised by Rocket Lab, and not counted on the left")] : []),
    ]

    // money raised each year, by kind
    const years = new Map<string, Record<Group, number>>()
    const first = +iso(counted[0]?.data.date).slice(0, 4)
    const last = Math.max(...raises.map((p) => +iso(p.data.ended ?? p.data.date).slice(0, 4)))
    for (let y = first; y <= last; y++) years.set(String(y), { share: 0, notes: 0, loan: 0, listing: 0 })
    for (const p of counted) for (const [y, v] of byYear(p)) if (years.has(y)) years.get(y)![groupOf(p)] += v
    const sums = [...years].map(([y, g]) => [y, g, Object.values(g).reduce((s, v) => s + v, 0)] as const)
    const most = Math.max(...sums.map(([, , s]) => s))
    const ORDER: Group[] = ["listing", "loan", "notes", "share"]
    const NAME: Record<Group, string> = { share: "Share sales", notes: "Convertible notes", loan: "Loans", listing: "Public listing" }
    const columns = sums
      .map(([y, g, s]) => {
        const parts = ORDER.filter((k) => g[k] > 0)
        const words = parts.length ? parts.map((k) => `${NAME[k]} ${short(g[k])}`).join(", ") : "nothing raised"
        return `<div class="k-col" title="${y}: ${esc(words)}"><span class="k-sum">${s >= 0.5 ? short(s) : s > 0 ? "under $1 M" : "–"}</span><div class="k-stack" style="height:${((s / most) * 100).toFixed(2)}%">${parts
          .toReversed()
          .map((k) => `<i class="k-${k}" style="flex:${g[k]}"></i>`)
          .join("")}</div><b>${y}</b><span class="k-sr">${esc(words)}</span></div>`
      })
      .join("")
    const yearChart = `<figure class="k-chart"><figcaption><b>Money raised each year</b><span>Before costs. ${last} runs to ${monthOf(newest?.data.ended ?? newest?.data.date)}, the end of the last program.</span></figcaption>${legend(ORDER.toReversed().map((k) => [`k-${k}`, NAME[k]]))}<div class="k-cols">${columns}</div></figure>`

    // every raise on one line of time, with the companies bought under it
    const from = Math.min(first, ...bought.map((p) => +iso(p.data.acquired).slice(0, 4)).filter((y) => y >= first))
    const t = axis(from, last)
    const shownBuys = bought.filter((p) => +iso(p.data.acquired).slice(0, 4) >= from).toReversed()
    const marks = shownBuys.map((p) => `<i class="k-buy" style="left:${t.at(p.data.acquired).toFixed(2)}%"></i>`).join("")
    const lane = (p: Page) => {
      const open = p.data.status === "Active"
      const point = !p.data.ended && !open && !p.data.outstanding_on
      const to = p.data.ended ?? p.data.outstanding_on ?? `${last + 1}-01-01`
      const none = p.data.status === "Cancelled" || p.data.status === "Conditional"
      const when = point ? day(p.data.date) : `${monthOf(p.data.date)} to ${open ? "now" : monthOf(to)}`
      const amount = raised(p) ? short(raised(p)) : num(p.data.taken_on) ? `${short(p.data.taken_on)} taken on` : num(p.data.limit) ? `${short(p.data.limit)} ${p.data.status === "Cancelled" ? "unused" : "offered"}` : ""
      return `<div class="k-lane"><div class="k-name">${a(p, esc(brief(p)))}<span>${esc(amount)}</span></div><div class="k-track" title="${esc(`${nameOf(p)}: ${when}`)}">${t.lines}${marks}<i class="k-bar k-${groupOf(p)}${none ? " none" : ""}${open ? " open" : ""}${point ? " point" : ""}" style="${point ? `left:${t.at(p.data.date).toFixed(2)}%` : span(t.at, p.data.date, to)}"></i></div></div>`
    }
    const buys = `<div class="k-lane k-buys"><div class="k-name"><a href="/acquisitions">Companies bought</a><span>${shownBuys.length} since ${from}</span></div><div class="k-track">${t.lines}${shownBuys
      .map((p) => `<a class="k-dot" href="${esc(site.url(p.dest))}" style="left:${t.at(p.data.acquired).toFixed(2)}%" title="${esc(`${companyName(p)}, ${closed(p)}`)}" aria-label="${esc(`${companyName(p)}, ${closed(p)}`)}"></a>`)
      .join("")}</div></div>`
    const timeline = `<figure class="k-chart k-gantt"><figcaption><b>When each one ran</b><span>Each bar runs from the day a raise started to the day it ended. The thin lines mark the days Rocket Lab finished buying a company.</span></figcaption>${legend([...ORDER.toReversed().map((k): [string, string] => [`k-${k}`, NAME[k]]), ["k-none", "Never borrowed"], ["k-buydot", "Company bought"]])}<div class="k-lanes"><div class="k-lane k-head"><div class="k-name"></div><div class="k-track">${t.head}</div></div>${raises.map(lane).join("")}${buys}</div><p class="k-under">${shownBuys.map((p) => `${a(p, esc(companyName(p)))} (${monthOf(p.data.acquired)})`).join(", ")}. More on ${link("Acquisitions", "the Acquisitions page")}.</p></figure>`

    // the rows, one group for each kind
    const widest = Math.max(...shareSales.map((p) => num(p.data.limit) ?? 0))
    const facts = (p: Page) => {
      const g = groupOf(p)
      const shares = num(p.data.shares)
      const when = p.data.ended ? `${day(p.data.date)} to ${day(p.data.ended)}` : day(p.data.date)
      const forWhat = targets(p.data.acquisitions).map((x) => link(x))
      const parts = [
        esc(when),
        g === "share" && shares && raised(p) ? `${n(shares)} shares at about $${(raised(p) * 1e6 / shares).toFixed(2)}` : "",
        g === "notes" && shares ? `${n(shares)} shares issued in swaps` : "",
        g === "listing" && shares ? `${n(shares)} shares issued` : "",
        g === "loan" && p.data.lender ? esc(String(p.data.lender)) : "",
        forWhat.length ? `for ${forWhat.join(", ")}` : "",
      ].filter(Boolean)
      return parts.join(" · ")
    }
    const right = (p: Page) => {
      const g = groupOf(p)
      const limit = num(p.data.limit) ?? 0
      if (g === "share" && limit) {
        const pct = Math.round((raised(p) / limit) * 100)
        return `<span class="k-meter" role="img" aria-label="${esc(`${money(raised(p))} sold of a limit of ${money(limit)}`)}" style="width:${((limit / widest) * 100).toFixed(1)}%"><i class="k-share" style="width:${Math.min(100, (raised(p) / limit) * 100).toFixed(1)}%"></i></span><span><b>${money(raised(p))}</b> of ${money(limit)} · ${pct >= 99.5 ? "all sold" : `${pct}% sold`}${num(p.data.more_possible) ? ` · up to ${money(p.data.more_possible)} more could follow` : ""}</span>`
      }
      if (g === "notes" && limit) {
        const left = num(p.data.outstanding) ?? 0
        return `<span class="k-meter full" role="img" aria-label="${esc(`${money(limit - left)} swapped for shares, ${money(left)} still owed`)}"><i class="k-notes" style="width:${(((limit - left) / limit) * 100).toFixed(1)}%"></i></span><span><b>${money(raised(p))}</b> borrowed · ${money(limit - left)} swapped for shares · ${money(left)} still owed${p.data.outstanding_on ? ` on ${day(p.data.outstanding_on)}` : ""}</span>`
      }
      if (num(p.data.taken_on)) return `<span><b>${money(p.data.taken_on)}</b> owed by Iridium, guaranteed by Rocket Lab</span>`
      if (p.data.status === "Cancelled") return `<span><b>Nothing borrowed</b> of ${money(limit)} promised${num(p.data.costs) ? ` · cost ${money(p.data.costs)} in fees` : ""}</span>`
      if (p.data.status === "Conditional") return `<span><b>${money(limit)}</b> offered · nothing borrowed yet</span>`
      return `<span><b>${money(raised(p))}</b> ${g === "loan" ? "borrowed" : "raised"}${num(p.data.net) ? ` · ${money(p.data.net)} after costs` : ""}${g === "loan" && limit && limit !== raised(p) ? ` · limit ${money(limit)}` : ""}</span>`
    }
    const row = (p: Page) =>
      `<li data-kind="${groupOf(p)}" data-year="${statusOf(p)[1]}" data-who="" data-words="${esc(`${nameOf(p)} ${p.data.kind} ${p.data.lender ?? ""} ${targets(p.data.acquisitions).join(" ")}`.toLowerCase())}"><div>${a(p, esc(nameOf(p)))}${chip(p)}<span>${facts(p)}</span></div><div>${right(p)}</div></li>`
    const sections = GROUPS.map(([g, name, about]) => {
      const xs = raises.filter((p) => groupOf(p) === g).toReversed()
      return xs.length ? `<section><h2 id="${g === "share" ? "share-sales" : g === "notes" ? "convertible-notes" : g === "loan" ? "loans" : "going-public"}">${esc(name)} <small>${many(xs.length, "entry", "entries")}</small></h2><p class="c-about">${esc(about)}</p><ul class="a-rows c-rows k-rows">${xs.map(row).join("")}</ul></section>` : ""
    }).join("")
    const chips = `<div class="f-chips" role="group" aria-label="Show"><button type="button" data-kind="" aria-pressed="true">Everything <small>${raises.length}</small></button>${GROUPS.map(([g, name]) => [g, name, raises.filter((p) => groupOf(p) === g).length] as const)
      .filter(([, , k]) => k)
      .map(([g, name, k]) => `<button type="button" data-kind="${g}" aria-pressed="false">${esc(name)} <small>${k}</small></button>`)
      .join("")}</div>`
    const picks =
      `<div class="f-pick"><label class="find">Find<input type="search" data-by="words" placeholder="A lender, a year or a company" autocomplete="off"></label>` +
      `<label>Status<select data-by="year"><option value="">Any status</option><option value="finished">Finished</option><option value="running">Still owed</option><option value="unknown">Never borrowed</option></select></label>` +
      `<p class="f-count" aria-live="polite"><span>${many(raises.length, "entry", "entries")}</span><button type="button" class="f-clear" hidden>Clear filters</button></p></div>`

    // shares handed over as payment for a company
    const inShares = bought.filter((p) => num(p.data.shares_issued) || p.data.shares_note)
    const sharesFor = inShares.length
      ? `## Shares issued to buy companies\n\n<p class="c-about">Rocket Lab has also paid for companies with new shares. These brought in no money, so they are not in the totals above.</p>\n\n<ul class="a-rows k-plain">${inShares
          .map((p) => `<li><span class="when">${closed(p)}</span><div>${a(p, esc(companyName(p)))}<span>${esc(String(p.data.price_note ?? p.data.price ?? ""))}</span></div><span class="note">${num(p.data.shares_issued) ? `${n(p.data.shares_issued)} shares` : esc(String(p.data.shares_note))}</span></li>`)
          .join("")}</ul>`
      : ""
    const grants = pages.filter((p) => p.src.startsWith("Contracts/") && p.data.kind === "Funding")
    const grantRows = grants.length
      ? `## Grants\n\n<p class="c-about">Money a government gives Rocket Lab to build something for itself. A grant is not a loan and is not paid for with shares.</p>\n\n<ul class="a-rows k-plain">${grants
          .map((p) => `<li><span class="when">${day(p.data.awarded)}</span><div>${a(p, esc(nameOf(p)))}<span>${esc(plain(String(p.data.headline ?? "")))}</span></div><span class="note">${esc(String(p.data.value ?? ""))}</span></li>`)
          .join("")}</ul>`
      : ""
    const dateOf = (p: Page) => iso(p.data.date)
    const card = (p: Page, name: string) => `<a data-no-popover="true" href="${esc(site.url(p.dest))}"><b>${esc(name)}</b></a>`
    const inDir = (d: string) => pages.filter((p) => p.src.startsWith(d + "/"))
    const before = [
      "## Before it went public",
      `<p class="c-about">The rounds of private funding that paid for Rocket Lab’s first fifteen years.</p>`,
      `<ul class="a-rows k-plain">${rounds.map((p) => `<li><span class="when">${day(dateOf(p)) || fileName(p).slice(0, 4)}</span><div>${a(p, esc(fileName(p).replace(/^\d{4} /, "")))}</div><span class="note">${esc(plain(String(p.data.net_proceeds ?? p.data.amount ?? "")))}</span></li>`).join("")}</ul>`,
      "### Investors before it went public",
      `<div class="cards">${inDir("Financial/Pre-IPO Investors").map((p) => card(p, fileName(p))).join("")}</div>`,
      "### Funds that have reported a stake",
      `<div class="cards">${inDir("Financial/Institutional Investors").map((p) => card(p, fileName(p).replace(/^Blackrock/, "BlackRock"))).join("")}</div>`,
    ].join("\n\n")
    const left = raises.filter((p) => p.data.before_listing)
    return [
      `<p class="lede">Every way Rocket Lab has raised money since its shares began trading in August 2021: share sales, convertible notes, loans and the listing itself.</p>`,
      `<div class="tiles o-tiles c-nums k-nums n${tiles.length}">${tiles.join("")}</div>`,
      yearChart,
      left.length ? `<p class="aside">${left.map((p) => `The ${a(p, esc(nameOf(p).replace(/^\d{4} /, "")))} of ${monthOf(p.data.date)} came before the listing, so its ${money(raised(p))} is not in these totals.`).join(" ")} Amounts are what Rocket Lab received before fees.</p>` : "",
      timeline,
      `<div class="a-list c-list k-list" data-shown="200" data-unit="entry|entries">${chips}${picks}${sections}<p class="a-none" hidden>Nothing matches. Try fewer words, or clear the filters.</p><button type="button" class="f-more" hidden>Show more</button></div>`,
      sharesFor,
      grantRows,
      before,
    ]
      .filter(Boolean)
      .join("\n\n")
  }

  // ---------- one raise ----------
  const tile = (name: string, value: string, under = "", cls = "") =>
    `<div class="tile-num spec${value.length > 14 ? " long" : ""}${cls}"><div class="top"><span>${esc(name)}</span></div><div class="num">${esc(value)}</div>${under ? `<div class="was">${under}</div>` : ""}</div>`
  function item(p: Page, body: string, data: Record<string, any>) {
    const g = groupOf(p)
    data.description ??= plain(String(p.data.headline ?? ""))
    data.cssclasses = [...list(data.cssclasses), "hardware", "org", "mission", "contract", "raise"]
    const limit = num(p.data.limit)
    const shares = num(p.data.shares)
    const got = raised(p)
    const none = p.data.status === "Cancelled" || p.data.status === "Conditional"
    const checked = p.data.last_checked ? `Checked ${day(p.data.last_checked)}` : ""
    const first =
      num(p.data.taken_on) ? tile("Owed", money(p.data.taken_on), "By Iridium, guaranteed by Rocket Lab", " lead")
      : none ? tile(p.data.status === "Cancelled" ? "Promised" : "Offered", limit ? money(limit) : "Not confirmed", "Nothing was borrowed", " lead")
      : tile(g === "loan" || g === "notes" ? "Borrowed" : "Raised", money(got), num(p.data.net) ? `${money(p.data.net)} after costs` : num(p.data.costs) ? `Costs: ${money(p.data.costs)}` : "Before costs", " lead") // prettier-ignore
    const second =
      g === "share" && limit ? tile("Limit", money(limit), `<span class="k-meter full" role="img" aria-label="${Math.round((got / limit) * 100)}% sold"><i class="k-share" style="width:${Math.min(100, (got / limit) * 100).toFixed(1)}%"></i></span><span>${got / limit >= 0.995 ? "All of it sold" : `${Math.round((got / limit) * 100)}% of it sold`}</span>`)
      : g === "notes" && num(p.data.outstanding) !== null ? tile("Still owed", money(p.data.outstanding), p.data.outstanding_on ? `On ${day(p.data.outstanding_on)}` : "")
      : g === "loan" && limit && !none && !num(p.data.taken_on) && limit !== got ? tile("Limit", money(limit), "The most that could be owed at one time")
      : "" // prettier-ignore
    const third = shares ? tile(g === "share" ? "Shares sold" : "Shares issued", n(shares), g === "share" && got ? `About $${((got * 1e6) / shares).toFixed(2)} each` : num(p.data.share_price) ? `At ${g === "notes" ? "about " : ""}$${Number(p.data.share_price).toFixed(2)} each` : "") : ""
    const dates = tile(p.data.ended ? "Ran" : "Date", p.data.ended ? `${monthOf(p.data.date)} to ${monthOf(p.data.ended)}` : day(p.data.date), "")
    const status = tile("Status", statusOf(p)[0], checked)
    const tiles = [first, second, third, status, dates].filter(Boolean).slice(0, 4)
    const forWhat = targets(p.data.acquisitions)
    const chain = [p.data.replaces ? `Before it: ${link(targets(p.data.replaces)[0], plain(String(p.data.replaces)).replace(/^\d{4} /, ""))}` : "", p.data.replaced_by ? `After it: ${link(targets(p.data.replaced_by)[0], plain(String(p.data.replaced_by)).replace(/^\d{4} /, ""))}` : ""].filter(Boolean)
    body = body.replace(/^## Timeline\n([\s\S]*?)(?=\n## |$(?![\s\S]))/m, (whole, text: string) => {
      const rows = text.replace(/^- (\d{4}(?:-\d\d){0,2}): /gm, (_, when: string) => `- <span class="when">${day(when)}</span> `)
      return rows === text ? whole : `## Timeline\n\n<div class="m-timeline">\n\n${rows.trim()}\n\n</div>\n`
    })
    return [
      `<div class="filed-by"><p>${esc(RAISE_KINDS[String(p.data.kind)][1])} · ${esc(statusOf(p)[0])}</p></div>`,
      `<div class="o-top hw-top"><div><p class="lede">${esc(plain(String(p.data.headline ?? "")))}</p>${forWhat.length ? `<p class="m-for">Helped pay for ${forWhat.map((x) => link(x)).join(", ")}</p>` : ""}${chain.length ? `<p class="m-for">${chain.join(" · ")}</p>` : ""}</div></div>`,
      `<div class="tiles o-tiles hw-tiles c-tiles k-tiles">${tiles.join("")}</div>`,
      body.trim(),
    ].join("\n\n")
  }

  // ---------- the charts on Acquisitions ----------
  function acquisitions(body: string) {
    if (!bought.length) return body
    const priced = bought.filter((p) => worth(p.data.price))
    const biggest = priced.toSorted((x, y) => worth(y.data.price) - worth(x.data.price))[0]
    const newest = bought[0]
    const withShares = bought.filter((p) => num(p.data.paid_shares) || num(p.data.shares_issued) || p.data.shares_note)
    const numTile = (big: string, what: string, under: string, cls = "") => `<div class="tile-num${cls}"><div class="num">${esc(big)}</div><div class="was">${esc(what)}</div><div class="was">${under}</div></div>`
    const tiles = [
      numTile(String(bought.length), "companies bought", `From ${iso(bought.at(-1)!.data.acquired).slice(0, 4)} to ${iso(newest.data.acquired).slice(0, 4)}`, " lead"),
      numTile(String(biggest.data.price).replace(/^About /, "").replace(" billion", " B").replace(" million", " M"), `largest: ${companyName(biggest)}`, esc(String(biggest.data.price_note ?? "").split(".")[0])),
      numTile(String(withShares.length), "paid for partly in new shares", `${bought.length - withShares.length - bought.filter((p) => !worth(p.data.price)).length} in cash alone, ${bought.filter((p) => !worth(p.data.price)).length} not disclosed`),
      numTile(closed(newest), `latest: ${companyName(newest)}`, a(newest, "Its page")),
    ]

    // from the announcement to the day it closed
    const from = +iso(bought.at(-1)!.data.announced ?? bought.at(-1)!.data.acquired).slice(0, 4)
    const to = +iso(newest.data.acquired).slice(0, 4)
    const t = axis(from, to)
    const lanes = bought
      .map((p) => {
        const start = p.data.announced && iso(p.data.announced) <= iso(p.data.acquired) ? p.data.announced : p.data.acquired
        const days = Math.round((time(p.data.acquired) - time(start)) / 864e5)
        const took = !p.data.announced ? "Announcement date not in the archive" : days <= 0 ? "Announced once it had closed" : days < 60 ? `${many(days, "day")} from announcement to closing` : `${many(Math.round(days / 30.44), "month")} from announcement to closing`
        return `<div class="k-lane"><div class="k-name">${a(p, esc(companyName(p)))}<span>${closed(p)}</span></div><div class="k-track" title="${esc(`${companyName(p)}: ${took}`)}">${t.lines}<i class="k-bar k-wait" style="${span(t.at, start, p.data.acquired)}"></i><i class="k-bar k-done point" style="left:${t.at(p.data.acquired).toFixed(2)}%"></i></div></div>`
      })
      .join("")
    const timeline = `<figure class="k-chart k-gantt"><figcaption><b>When each company was bought</b><span>The dot is the day the purchase closed. The line before it runs from the day it was announced.</span></figcaption>${legend([["k-done dot", "Purchase closed"], ["k-wait", "Announced, not yet closed"]])}<div class="k-lanes"><div class="k-lane k-head"><div class="k-name"></div><div class="k-track">${t.head}</div></div>${lanes}</div></figure>`

    // what each cost, and how it was paid
    const PARTS: [string, string, string][] = [["paid_cash", "k-share", "Cash"], ["paid_shares", "k-notes", "New shares"], ["paid_later", "k-loan", "Later payments"], ["paid_debt", "k-listing", "Loans kept"]]
    const partsOf = (p: Page) => PARTS.map(([key, cls, name]) => [cls, name, num(p.data[key]) ?? 0] as const).filter(([, , v]) => v > 0)
    const sumOf = (p: Page) => partsOf(p).reduce((s, [, , v]) => s + v, 0)
    const split = bought.filter((p) => sumOf(p) > 0)
    // one purchase can dwarf the rest: it gets a bar of its own, and the others share a scale
    const sorted = split.toSorted((x, y) => (worth(y.data.price) || sumOf(y)) - (worth(x.data.price) || sumOf(x)))
    const giant = sorted.length > 1 && (worth(sorted[0].data.price) || sumOf(sorted[0])) > 5 * sumOf(sorted[1]) ? sorted[0] : null
    const scale = Math.max(...split.filter((p) => p !== giant).map(sumOf))
    const costRow = (p: Page) => {
      const parts = partsOf(p)
      const total = sumOf(p)
      const whole = p === giant ? worth(p.data.price) || total : total
      const words = parts.map(([, name, v]) => `${name.toLowerCase()} ${short(v)}`).join(", ")
      const rest = whole - total
      const funded = paidWith(p)
      const bar =
        p === giant
          ? `<span class="k-stackbar giant" role="img" aria-label="${esc(words)}">${parts.map(([cls, , v]) => `<i class="${cls}" style="flex:${v}"></i>`).join("")}${rest > 0 ? `<i class="k-rest" style="flex:${rest}"></i>` : ""}</span>`
          : `<span class="k-stackbar" role="img" aria-label="${esc(words)}" style="width:${Math.max(1.5, (total / scale) * 100).toFixed(1)}%">${parts.map(([cls, , v]) => `<i class="${cls}" style="flex:${v}"></i>`).join("")}</span>`
      const under = p === giant ? `${esc(String(p.data.price))}, not to the scale of the bars below${rest > 0 ? ` · ${words} · the rest was cash and new shares, and the split is not filed yet` : ` · ${words}`}` : words.replace(/^./, (c) => c.toUpperCase())
      return `<li${p === giant ? ' class="giant"' : ""}><div class="k-name">${a(p, esc(companyName(p)))}<span>${iso(p.data.acquired).slice(0, 4)}</span></div><div class="k-cost">${bar}<b>${p === giant ? esc(String(p.data.price).replace(/^About /, "about ")) : short(total)}</b><span>${under}${funded.length ? ` · paid with ${funded.map((r) => a(r, esc(brief(r)))).join(", ")}` : ""}</span></div></li>`
    }
    const unknown = bought.filter((p) => !split.includes(p))
    const costs = `<figure class="k-chart k-costs"><figcaption><b>What each one cost, and how it was paid</b><span>In $ millions, as Rocket Lab recorded each purchase in its accounts on the day it closed. This can differ a little from the price announced, because shares and later payments are valued on that day.</span></figcaption>${legend(PARTS.filter(([key]) => split.some((p) => num(p.data[key]))).map(([, cls, name]) => [cls, name]))}<ul>${[...(giant ? [giant] : []), ...sorted.filter((p) => p !== giant)].map(costRow).join("")}</ul>${unknown.length ? `<p class="k-under">Price not disclosed: ${unknown.map((p) => a(p, esc(companyName(p)))).join(", ")}.</p>` : ""}</figure>`

    const charts = [`<div class="tiles o-tiles c-nums k-nums">${tiles.join("")}</div>`, timeline, costs].join("\n\n")
    // the charts go under the first paragraph, above the table
    return /^## Completed$/m.test(body) ? body.replace(/^## Completed$/m, `${charts}\n\n## Completed`) : `${charts}\n\n${body}`
  }

  return {
    /** The list, and every raise page that has a headline and a kind. */
    applies: (p: Page) => p.src === RAISE_LIST || (p.src.startsWith(RAISES) && Boolean(p.data.headline && RAISE_KINDS[String(p.data.kind)])),
    isList: (p: Page) => p.src === RAISE_LIST,
    build: (p: Page, body: string, data: Record<string, any>) => (p.src === RAISE_LIST ? index() + "\n" : item(p, body, data) + "\n"),
    index,
    acquisitions,
  }
}
