/**
 * Builds the lists and landing pages that have no table of their own in the vault, or only a plain one:
 * Interviews, News, the Mynaric archive, Quarterly reports, Investors, Explainers and "What is Rocket Lab?".
 * It also adds "In the archive" to pages such as Neutron or Launch Complex 3: everything that links to them, sorted by kind.
 * Everything comes from the notes, so nothing here needs updating by hand. The rules are in CLAUDE.md under "Navigation and colors".
 */
import { KINDS, hasTranscript, kindOf as kindOfTalk, lengthOf } from "./interviews"
import { readUpcoming, missionName, UPCOMING } from "./upcoming"
import { TITLES, addressOf, listTitle, placeOf } from "./sections"

export type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Latest = { date: string; url: string; title: string; note: string }
type Site = {
  pages: Page[]
  url: (dest: string) => string
  slug: (dest: string) => string
  interviews: Page[]
  news: Page[]
  portrait: (name: string) => string
  launches: { p: Page; no: string; name: string; date: string; flown: boolean; vehicle: string }[]
  filings: { latest: (n: number) => Latest[]; sales: (n: number) => { date: string; url: string; who: string; shares: string; value: string }[]; titleOf: (p: Page) => string }
}

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const list = (v: unknown): string[] => (Array.isArray(v) ? v.flat() : v ? [v] : []).map(String)
const fileName = (p: Page) => p.src.split("/").pop()!.replace(/\.md$/, "")
/** "[[Page#x|Label]]" -> "Label" */
const plain = (v: unknown) => String(v ?? "").replace(/\[\[([^\]]+)\]\]/g, (_, l: string) => l.split("|").pop()!.split("#")[0]).trim()
const target = (v: string) => v.match(/\[\[([^\]|#]+)/)?.[1].trim() ?? ""
const day = (d: unknown) => {
  const t = new Date(String(d ?? "").slice(0, 10) + "T00:00:00Z")
  return isNaN(+t) ? "" : t.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
}
const many = (n: number, one: string, more = one + "s") => `${n} ${n === 1 ? one : more}`
const tidy = (s: string) => s.replace(/^[^\p{L}\p{N}]+/u, "") // an emoji in front of a name
const M = (x: number) => `$${x.toFixed(1)} M`
const quarter = (p: Page) => fileName(p).replace(/^(\d{4}) (Q\d)$/, "$2 $1")

type Row = { date: string; html: string; words: string; kind?: string; who?: string[] }
const SHOWN = 60
/** What a page with no text of its own says at the top. The Hardware list uses it too. */
export const INTRO: Record<string, string> = {
  "Hardware/Launch Vehicles/Neutron.md": "Rocket Lab’s reusable medium-lift launch vehicle, in development.",
  "Hardware/Propulsion/Archimedes.md": "The LOX/methane engine Rocket Lab is developing for Neutron, its medium-lift launch vehicle.",
}

export function createLists(site: Site) {
  const { pages, url } = site
  const a = (p: Page, text: string) => `<a href="${esc(url(p.dest))}">${esc(text)}</a>`
  const at = (src: string) => pages.find((p) => p.src === src)
  const go = (address: string, text: string) => `<a href="/${encodeURI(address)}">${esc(text)}</a>`
  const card = (href: string, name: string, about = "") => `<a data-no-popover="true" href="${esc(href)}"><b>${esc(name)}</b>${about ? `<span>${esc(about)}</span>` : ""}</a>`
  const cards = (xs: string[]) => `<div class="cards">${xs.join("")}</div>`
  const lede = (s: string) => `<p class="lede">${s}</p>`
  const place = (p: Page) => placeOf(site.slug(p.dest))
  const inDir = (d: string) => pages.filter((p) => p.src.startsWith(d + "/"))
  const quarters = inDir("Financial/Quarterly Reports").filter((p) => /^\d{4} Q\d$/.test(fileName(p))).sort((x, y) => fileName(y).localeCompare(fileName(x)))
  const revenue = (p?: Page) => (typeof p?.data.revenue_gaap === "number" ? p.data.revenue_gaap : null)
  const hasCall = (p: Page) => (p.body.split(/^## Transcript/m)[1] ?? "").split(/\s+/).length > 500

  // ---------- one list, with filters ----------
  const options = (counts: Map<string, number>) => [...counts].map(([v, n]) => `<option value="${esc(v)}">${esc(v)} (${n})</option>`).join("")
  const tally = (xs: string[]) => {
    const m = new Map<string, number>()
    for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1)
    return m
  }
  /** `soonest`: the rows are in the future, so the years go up, with the ones without a date last. */
  function filtered(rows: Row[], unit: [string, string], more: { kinds?: [string, string][]; people?: boolean; faces?: boolean; soonest?: boolean } = {}) {
    const NONE = more.soonest ? "No date yet" : "No date"
    const year = (r: Row) => r.date.slice(0, 4) || NONE
    const years = [...tally(rows.map(year))].sort((x, y) => (more.soonest ? +(x[0] === NONE) - +(y[0] === NONE) || x[0].localeCompare(y[0]) : y[0].localeCompare(x[0])))
    const who = [...tally(rows.flatMap((r) => r.who ?? []))].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
    const chips = more.kinds
      ? `<div class="f-chips" role="group" aria-label="Show"><button type="button" data-kind="" aria-pressed="true">Everything <small>${rows.length}</small></button>${more.kinds
          .map(([id, name]) => [id, name, rows.filter((r) => r.kind === id).length] as const)
          .filter(([, , n]) => n)
          .map(([id, name, n]) => `<button type="button" data-kind="${id}" aria-pressed="false">${name} <small>${n}</small></button>`)
          .join("")}</div>`
      : ""
    const picks =
      `<div class="f-pick"><label class="find">Find<input type="search" data-by="words" placeholder="Words in the title" autocomplete="off"></label>` +
      (more.people ? `<label>Person<select data-by="who"><option value="">Everyone</option>${options(new Map(who))}</select></label>` : "") +
      `<label>Year<select data-by="year"><option value="">All years</option>${options(new Map(years))}</select></label>` +
      `<p class="f-count" aria-live="polite"><span>${many(rows.length, ...unit)}</span><button type="button" class="f-clear" hidden>Clear filters</button></p></div>`
    const sections = years
      .map(
        ([y, n]) =>
          `<section><h2>${y} <small>${many(n, ...unit)}</small></h2><ul class="a-rows${more.faces ? " faces" : ""}">${rows
            .filter((r) => year(r) === y)
            .map((r) => `<li data-year="${y}" data-words="${esc(r.words.toLowerCase())}"${r.kind ? ` data-kind="${r.kind}"` : ""}${r.who ? ` data-who="${esc(r.who.join("|"))}"` : ""}>${r.html}</li>`)
            .join("")}</ul></section>`,
      )
      .join("")
    return `<div class="a-list" data-shown="${SHOWN}" data-unit="${unit.join("|")}">${chips}${picks}${sections}<p class="a-none" hidden>Nothing matches. Try fewer words, or clear the filters.</p><button type="button" class="f-more" hidden>Show more</button></div>`
  }
  const rowsOf = (xs: [string, string, string][]) => `<ul class="a-rows">${xs.map(([when, what, note]) => `<li><span class="when">${when}</span><div>${what}</div><span class="note">${note}</span></li>`).join("")}</ul>`

  const interviews = (note: Page) =>
    lede("Talks by the people of Rocket Lab: interviews, conferences and the company's own updates, most of them with a full transcript.") +
    `\n\n<p class="aside">To find something that was said, use the search at the top of the page. Earnings calls are with the ${go("earnings-calls", "quarterly reports")}.</p>\n\n` +
    filtered(
      site.interviews.map((p) => {
        const who = list(p.data.insider).map(plain)
        const source = plain(p.data.source)
        const face = who[0] ? site.portrait(who[0]) : ""
        const title = fileName(p)
        return {
          date: String(p.data.date).slice(0, 10),
          who,
          kind: kindOfTalk(p),
          words: `${title} ${who.join(" ")} ${source}`,
          html: `${face ? `<img class="face" loading="lazy" alt="" src="${face}">` : `<i class="face none" aria-hidden="true">${esc((who[0] ?? source ?? title).slice(0, 1))}</i>`}<div>${a(p, title)}<span>${esc([who.join(", "), title.includes(source) ? "" : source, lengthOf(p), hasTranscript(p) ? "" : "no transcript yet"].filter(Boolean).join(" · "))}</span></div><span class="when">${day(p.data.date)}</span>`,
        }
      }),
      ["recording", "recordings"],
      { kinds: KINDS, people: true, faces: true },
    ) +
    // what the note says under its table, such as "Recordings we're looking for"
    "\n\n" + (note.body.match(/^## [\s\S]*/m)?.[0] ?? "")

  const kindOf = (p: Page) => {
    const tags = list(p.data.tags).map((t) => t.toLowerCase().replace(/^#/, ""))
    const has = (...xs: string[]) => xs.some((x) => tags.includes(x))
    return list(p.data.mission).length || has("launch") ? "launch"
      : has("earnings") || /Financial Results/.test(p.src) ? "results"
      : has("contract", "award") ? "contract"
      : has("space-systems", "solar", "space-software", "photon") ? "spacecraft"
      : "company" // prettier-ignore
  }
  const byName = new Map(pages.map((p) => [fileName(p), p]))
  const titleOf = (p: Page) => {
    const own = TITLES[addressOf(site.slug(p.dest))]
    if (own) return own
    const kind = place(p).kind
    if (kind === "Filing") return site.filings.titleOf(p)
    if (kind === "Launch") return fileName(p).replace(/^0*(\d+) - /, "$1. ")
    if (kind === "Quarterly report") return quarter(p)
    return tidy(String(kind === "News" ? listTitle(String(p.data.title ?? fileName(p))) : fileName(p)).trim().replace(/[[\]]/g, ""))
  }
  const newsRow = (p: Page): Row => {
    const named = list(p.data.mission).map((m) => [plain(m).replace(/^0*(\d+) - /, "$1. "), byName.get(target(m))] as const)
    // a launch and its mission page often share a name ("90. VICTUS HAZE" and "VICTUS HAZE"): show it once, as the launch
    const bare = (n: string) => n.replace(/^\d+\. /, "").toLowerCase()
    const numbered = (n: string) => /^\d+\. /.test(n)
    const about = named.filter(([n], i) => numbered(n) || !named.some(([o], j) => bare(o) === bare(n) && (numbered(o) || j < i)))
    const title = titleOf(p)
    return {
      date: String(p.data.published).slice(0, 10),
      kind: kindOf(p),
      words: `${title} ${about.map(([n]) => n).join(" ")}`,
      html: `<span class="when">${day(p.data.published)}</span><div>${a(p, title)}${about.length ? `<span>${about.map(([n, q]) => (q ? a(q, n) : esc(n))).join(", ")}</span>` : ""}</div>`,
    }
  }
  const news = () =>
    lede(`Rocket Lab’s press releases since ${String(site.news.at(-1)?.data.published ?? "").slice(0, 4)}, linked to the launches and missions they are about.`) +
    "\n\n" +
    filtered(site.news.map(newsRow), ["release", "releases"], { kinds: [["launch", "Launches"], ["contract", "Contracts"], ["spacecraft", "Space systems"], ["results", "Results"], ["company", "Company"]] })

  const mynaric = () => {
    const rows = inDir("Misc/Mynaric News Archive")
      .map((p): Row => ({ date: String(p.data.published ?? p.data.date ?? "").slice(0, 10), words: fileName(p), html: `<span class="when">${day(p.data.published ?? p.data.date)}</span><div>${a(p, fileName(p))}</div>` }))
      .sort((x, y) => y.date.localeCompare(x.date))
    return lede("Press releases from Mynaric, the maker of laser links for satellites that Rocket Lab bought in April 2026.") + "\n\n" + filtered(rows, ["release", "releases"])
  }

  // ---------- money ----------
  const yearAgo = (p: Page) => quarters.find((q) => fileName(q) === `${+fileName(p).slice(0, 4) - 1} ${fileName(p).slice(5)}`)
  const change = (p: Page) => {
    const now = revenue(p)
    const then = revenue(yearAgo(p)) ?? (typeof p.data.year_ago_revenue_gaap === "number" ? p.data.year_ago_revenue_gaap : null)
    return now === null || !then ? "" : `${now >= then ? "+" : ""}${Math.round((now / then - 1) * 100)}%`
  }
  const earnings = () => {
    const old = quarters.filter((p) => revenue(p) !== null).toReversed()
    const most = Math.max(...old.map((p) => revenue(p)!))
    const chart = `<div class="f-years q-bars"><p class="chart-name">Revenue by quarter, $ millions</p><div>${old
      .map((p, i) => {
        const [y, q] = fileName(p).split(" ")
        const near = old.length - i
        return `<a href="${url(p.dest)}" aria-label="${quarter(p)}: ${M(revenue(p)!)}">${near <= 4 ? `<span${near > 1 ? ' class="wide-only"' : ""}>${Math.round(revenue(p)!)}</span>` : ""}<i style="height:${Math.round((revenue(p)! / most) * 130)}px"></i><b>${q === "Q1" || !i ? `<span class="wide-only">${y}</span><span class="narrow">${y.slice(2)}</span>` : "&nbsp;"}</b></a>`
      })
      .join("")}</div></div>`
    const years = [...new Set(quarters.map((p) => fileName(p).slice(0, 4)))]
    return [
      lede("Results for every quarter since Rocket Lab went public, with charts, guidance and the earnings call."),
      chart,
      ...years.map(
        (y) =>
          `## ${y}\n\n<table class="q-list"><thead><tr><th scope="col">Quarter</th><th scope="col" class="r">Revenue</th><th scope="col" class="r">In a year</th><th scope="col" class="wide-only">In short</th><th scope="col">The call</th></tr></thead><tbody>${quarters
            .filter((p) => fileName(p).startsWith(y))
            .map((p) => `<tr><td class="nw">${a(p, quarter(p))}</td><td class="r">${revenue(p) === null ? "–" : M(revenue(p)!)}</td><td class="r">${change(p)}</td><td class="wide-only">${esc(p.data.headline ?? "")}</td><td class="nw">${hasCall(p) ? `<a href="${url(p.dest)}#transcript">Transcript</a>` : "Not added yet"}</td></tr>`)
            .join("")}</tbody></table>`,
      ),
    ].join("\n\n")
  }
  const investors = () => {
    const [q] = quarters
    const filed = site.filings.latest(6)
    const sold = site.filings.sales(5)
    return [
      lede("Results, filings and insider sales, newest first."),
      cards([
        `<a data-no-popover="true" href="${url(q.dest)}"><b>Latest quarter: ${quarter(q)}</b><span class="big">${M(revenue(q)!)}</span><span>revenue, reported ${day(q.data.date)}</span></a>`,
        `<a data-no-popover="true" href="${filed[0].url}"><b>Latest filing</b><span class="say">${esc(filed[0].title)}</span><span>${filed[0].note}, ${day(filed[0].date)}</span></a>`,
        `<a data-no-popover="true" href="${sold[0].url}"><b>Latest insider sale</b><span class="say">${esc(sold[0].who)}</span><span>${sold[0].shares} shares for ${sold[0].value}, ${day(sold[0].date)}</span></a>`,
      ]),
      "## Last four quarters",
      rowsOf(quarters.slice(0, 4).map((p) => [day(p.data.date), `${a(p, quarter(p))}<span>${esc(p.data.headline ?? "")}</span>`, M(revenue(p)!)])),
      `<p>${go("earnings-calls", "All quarterly reports")}</p>`,
      "## Newest SEC filings",
      rowsOf(filed.map((f) => [day(f.date), `<a href="${f.url}">${esc(f.title)}</a>`, f.note])),
      `<p>${go("sec-filings-(all)", "All SEC filings")}</p>`,
      "## Newest insider sales",
      rowsOf(sold.map((f) => [day(f.date), `<a href="${f.url}">${esc(f.who)} sold ${f.shares} shares</a>`, f.value])),
      `<p>${go("insider-sales", "All insider sales")}</p>`,
    ].join("\n\n")
  }
  const dateText = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? "")).slice(0, 10)
  const dateOf = (p: Page) => dateText(p.data.date)
  /** The tables of links in the note, with readable dates and a heading for each year. */
  /**
   * Presentations: the results slides as a grid of quarters, and the other decks as a dated list.
   * A results deck comes from its quarterly report page (the "Earnings Presentation" link under Links), so a new quarter appears by itself.
   * The note's first table only fills in a quarter whose page has no such link. Its second table is the list of other decks.
   */
  const presentations = (p: Page) => {
    const isoOf = (date: string) => {
      const [, d, m, y] = date.trim().match(/^(\d+)-(\w{3})-(\d\d)$/) ?? []
      const t = d ? new Date(`${d} ${m} 20${y} UTC`) : new Date(NaN)
      return isNaN(+t) ? "" : t.toISOString().slice(0, 10)
    }
    type Row = { name: string; to: string; inside?: Page; date: string; about: string }
    const tables = p.body.split(/^## +/m).slice(1).map((sec) =>
      sec.split("\n").filter((l) => /^\|\s*\[/.test(l)).map((l): Row | null => {
        const cells = l.replace(/\\\|/g, "\u0000").split("|").slice(1, -1).map((c) => c.replace(/\u0000/g, "|").trim())
        const out = cells[0].match(/^\[(.+?)\]\((\S+?)\)$/)
        const within = cells[0].match(/^\[\[([^\]|]+)\|(.+?)\]\]$/)
        if (!out && !within) return null
        const inside = within ? byName.get(within[1].trim()) : undefined
        return { name: out ? out[1] : within![2], to: out ? out[2] : inside ? url(inside.dest) : "", inside, date: isoOf(cells[1] ?? ""), about: cells[2] ?? "" }
      }).filter((r): r is Row => Boolean(r && r.to)),
    ) // prettier-ignore
    const [typed = [], others = []] = tables
    const NTH: Record<string, number> = { First: 1, Second: 2, Third: 3, Fourth: 4 }
    const quarterOf = (name: string) => {
      const m = name.match(/^(First|Second|Third|Fourth) Quarter (\d{4})/)
      return m ? `${m[2]} Q${NTH[m[1]]}` : /^First Half (\d{4})/.test(name) ? `${name.match(/(\d{4})/)![1]} Q2` : ""
    }
    const fallback = new Map(typed.map((r) => [quarterOf(r.name), r]))
    const decks = quarters
      .map((q) => {
        const own = q.body.match(/\[[^\]]*Presentation[^\]]*\]\((https?:[^)\s]+)\)/)?.[1]
        const to = own ?? fallback.get(fileName(q))?.to ?? ""
        return { q, to, date: dateOf(q) || fallback.get(fileName(q))?.date || "" }
      })
      .filter((d) => d.to)
    const out = (to: string, text: string) => `<a data-no-popover="true" href="${esc(to)}">${esc(text)}</a>`
    const [latest] = decks
    const hero = latest
      ? `<div class="p-latest"><div><small>Latest results slides</small><b>${quarter(latest.q)}</b><span>${[revenue(latest.q) !== null ? `${M(revenue(latest.q)!)} revenue` : "", change(latest.q) ? `${change(latest.q)} in a year` : "", `shown ${day(latest.date)}`].filter(Boolean).join(" · ")}</span>${latest.q.data.headline ? `<p>${esc(latest.q.data.headline)}</p>` : ""}</div><div class="doc-links">${out(latest.to, "Open the slides")}${a(latest.q, "Quarterly report")}</div></div>`
      : ""
    const years = [...new Set(decks.map((d) => fileName(d.q).slice(0, 4)))]
    const grid = years
      .map((y) => {
        const cells = [1, 2, 3, 4].map((k) => {
          const d = decks.find((x) => fileName(x.q) === `${y} Q${k}`)
          if (!d) return `<div class="p-q none" aria-hidden="true"><b>Q${k}</b></div>`
          const half = /^First Half/.test(fallback.get(fileName(d.q))?.name ?? "")
          return `<div class="p-q"><b>Q${k}</b><span class="p-rev">${revenue(d.q) !== null ? M(revenue(d.q)!) : "–"}</span><span class="p-date">${half ? "First half · " : ""}${day(d.date)}</span><span class="p-links">${out(d.to, "Slides").replace("<a ", `<a aria-label="${esc(`Slides for ${quarter(d.q)}`)}" `)}<a href="${esc(url(d.q.dest))}" aria-label="${esc(`Quarterly report for ${quarter(d.q)}`)}">Report</a></span></div>`
        })
        return `<div class="p-year"><h3>${y}</h3><div class="p-quarters">${cells.join("")}</div></div>`
      })
      .join("")
    const kindOfDeck = (name: string) => (/acquisition/i.test(name) ? "Acquisition" : /investor day|^investor presentation/i.test(name) ? "Investor day" : "Conference")
    const other = others
      .sort((x, y) => y.date.localeCompare(x.date))
      .map((r) => {
        const about = [...r.about.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)].map((m) => (byName.get(m[1].trim()) ? a(byName.get(m[1].trim())!, m[2] ?? m[1]) : esc(m[2] ?? m[1])))
        return `<li><span class="when">${day(r.date)}</span><div>${r.inside ? a(r.inside, r.name) : out(r.to, r.name)}<span>${[esc(kindOfDeck(r.name)), r.inside ? "inside the SEC filing" : "", about.length ? `about ${about.join(", ")}` : ""].filter(Boolean).join(" · ")}</span></div></li>`
      })
    return [
      lede("The slides Rocket Lab shows with its results, at investor conferences and when it buys a company."),
      hero,
      `## Results slides, quarter by quarter`,
      `<p class="aside">${many(decks.length, "deck")} since Rocket Lab went public. The amount is that quarter’s revenue. “Slides” opens Rocket Lab’s own file, and “Report” opens the quarter’s page here, with the numbers and the call.</p>`,
      `<div class="p-grid">${grid}</div>`,
      other.length ? `## Other presentations\n\n<p class="aside">Investor days, conferences and the decks that explained a purchase.</p>\n\n<ul class="a-rows p-other">${other.join("")}</ul>` : "",
    ]
      .filter(Boolean)
      .join("\n\n")
  }

  // ---------- company ----------
  const explainers = () => {
    const xs = pages.filter((p) => place(p).kind === "Explainer")
    return [lede("Short pages that explain the terms used across the archive."), cards(xs.map((p) => card(url(p.dest), titleOf(p))))].join("\n\n")
  }
  /** The launches Rocket Lab has announced but not flown yet, from the table in the note. */
  const upcoming = () => {
    const xs = readUpcoming(pages)
    const checked = xs.map((u) => u.checked).filter((d) => /^\d{4}-\d{2}-\d{2}/.test(d)).sort().at(-1)
    const named = (x: { name: string; page?: Page }) => (x.page ? a(x.page, x.name) : esc(x.name))
    return [
      lede(`Launches Rocket Lab has announced but not flown yet, soonest first. “NET” means no earlier than, so “NET June 2027” is listed from June 1, 2027.`),
      `<p class="aside">From Rocket Lab’s own list of upcoming missions${checked ? `, last checked on ${day(checked)}` : ""}. Once a launch flies, it moves to ${go("launches", "all launches")}.</p>`,
      filtered(
        xs.map((u) => ({
          date: u.earliest.slice(0, 10),
          kind: u.rocket.toLowerCase(),
          words: `${missionName(u)} ${u.customers.map((c) => c.name).join(" ")} ${u.rocket} ${u.site.name}`,
          html: `<span class="when">${esc(u.when)}</span><div>${u.missionPage ? a(u.missionPage, missionName(u)) : `<b>${esc(missionName(u))}</b>`}<span>${[u.customers.map(named).join(" and "), esc(u.rocket), u.site.name && !/^undisclosed$/i.test(u.site.name) ? named(u.site) : "Launch site not disclosed"].filter(Boolean).join(" · ")}</span></div><span class="note">${u.source ? `<a href="${esc(u.source)}">Rocket Lab’s page</a>` : ""}</span>`,
        })),
        ["launch", "launches"],
        { kinds: [["electron", "Electron"], ["haste", "HASTE"], ["neutron", "Neutron"]], soonest: true },
      ).replace('class="a-list"', 'class="a-list upcoming"'),
    ].join("\n\n")
  }
  /** What the quarterly reports say happened with something, newest first. */
  const events = (name: string) =>
    quarters.flatMap((p) =>
      (p.body.match(/^## Key events\n([\s\S]*?)(?=\n## |$(?![\s\S]))/m)?.[1] ?? "")
        .split("\n")
        .filter((l) => /^\s*[-*] /.test(l) && plain(l).includes(name))
        .map((l) => ({ date: dateOf(p), text: plain(l.replace(/^\s*[-*] /, "")).replace(/\\\$/g, "$"), p })),
    )
  const start = (p: Page) => {
    const [q] = quarters
    const flown = site.launches.filter((l) => l.flown)
    const share = q.data.space_systems_revenue && revenue(q) ? Math.round((q.data.space_systems_revenue / revenue(q)!) * 100) : null
    const neutron = flown.filter((l) => l.vehicle.includes("Neutron")).length
    const haste = flown.filter((l) => l.vehicle.includes("HASTE")).length
    return [
      lede(esc(p.data.headline ?? "Rocket Lab launches small satellites on its Electron rocket, and builds spacecraft and parts for other people’s missions. It is also developing a larger rocket, Neutron. Peter Beck founded the company in New Zealand in 2006, and its shares trade as RKLB.")),
      cards([
        `<a data-no-popover="true" href="/launches"><b>Launches so far</b><span class="big">${flown.length}</span><span>since the first test in ${flown[0].date.slice(0, 4)}</span></a>`,
        `<a data-no-popover="true" href="${url(q.dest)}"><b>Revenue, ${quarter(q)}</b><span class="big">${M(revenue(q)!)}</span>${share ? `<span>${share}% from spacecraft and parts, ${100 - share}% from launches</span>` : ""}</a>`,
        card("/hardware/launch-vehicles/neutron", "Neutron", neutron ? `The medium-lift launch vehicle. ${many(neutron, "launch", "launches")} so far` : "The medium-lift launch vehicle, in development. What it is, how it works and where it stands"),
      ]),
      "## What it does",
      cards([
        card("/hardware/launch-vehicles/electron", "Electron", `The small rocket behind ${flown.length - haste} launches so far`),
        card("/hardware/launch-vehicles/haste", "HASTE", `Electron, changed to test hypersonic technology. ${many(haste, "flight")}`),
        card("/hardware/#spacecraft", "Spacecraft", "Satellites built for space agencies, the U.S. military and companies"),
        card("/partners", "Who it works with", `${inDir("Organization/Partners").length} customers, agencies and suppliers`),
        card("/people", "Who runs it", "Executives, board and leadership"),
        card("/acquisitions", "What it has bought", "The Iridium satellite network, and makers of solar panels, star trackers, sensors and more"),
      ]),
      "## Where to go next",
      rowsOf([
        ["", `<a href="/launches">See every launch</a>`, ""],
        ["", `<a href="/financial/">Follow the business: results, filings and insider sales</a>`, ""],
        ...site.interviews.slice(0, 1).map((i): [string, string, string] => ["", `${a(i, `Read the latest interview: ${fileName(i)}`)}`, ""]),
        ["", `<a href="/resources">Look up a term</a>`, ""],
      ]).replace('class="a-rows"', 'class="a-rows plain"'),
    ].join("\n\n")
  }

  // ---------- "In the archive": what links to a page, sorted by kind ----------
  const SORTED: [string, string][] = [["Launch", "Launches"], ["Mission", "Missions"], ["Hardware", "Hardware"], ["Software", "Software"], ["Contract", "Contracts"], ["Partner", "Partners"], ["Person", "People"], ["Location", "Locations"], ["Funding", "Funding"], ["Subsidiary", "Subsidiaries"], ["News", "News"], ["Filing", "SEC filings"], ["Quarterly report", "Quarterly reports"], ["Interview", "Interviews"]]
  const HUBS = new Set(["Hardware", "Software", "Mission", "Location", "Contract", "Subsidiary", "Other company", "Funding", "Explainer"])
  const links = new Map<string, Set<Page>>() // page name, in lower case -> the pages that link to it
  for (const p of pages)
    for (const m of (p.body + JSON.stringify(p.data)).matchAll(/\[\[([^\]|#\\]+)/g)) {
      const to = m[1].trim().toLowerCase()
      if (!links.has(to)) links.set(to, new Set())
      links.get(to)!.add(p)
    }
  const when = (p: Page) => {
    const kind = place(p).kind
    if (kind === "Filing") return String(p.data.Filing_Date instanceof Date ? p.data.Filing_Date.toISOString() : (p.data.Filing_Date ?? "")).slice(0, 10)
    return String(p.data.launch_date ?? p.data.published ?? dateOf(p) ?? "").slice(0, 10).replace(/^(?!\d{4}-).*/, "")
  }
  const some = (rows: [string, string, string][], n: number) =>
    rowsOf(rows.slice(0, n)) + (rows.length > n ? `<details class="o-more"><summary>Show ${rows.length - n} more</summary>${rowsOf(rows.slice(n))}</details>` : "")
  /** `drawn`: the page was designed by the website, so the lists it had in the vault are not on it. */
  function archive(p: Page, drawn = false) {
    const name = fileName(p)
    const found = [...(links.get(name.toLowerCase()) ?? [])].filter((x) => x !== p && !["List", "Home", "Page"].includes(place(x).kind))
    const of = (kind: string) => found.filter((x) => place(x).kind === kind).sort((x, y) => when(y).localeCompare(when(x)) || fileName(x).localeCompare(fileName(y)))
    const has = new Set(drawn ? [] : (p.body.match(/^## .*$/gm)?.map((h) => tidy(h.slice(3)).toLowerCase()) ?? []))
    return SORTED.map(([kind, title]): [string, Page[]] => [title, of(kind)])
      .filter(([title, xs]) => xs.length && !has.has(title.toLowerCase()) && !(title === "Launches" && [...has].some((h) => h.startsWith("launches"))))
      .map(([title, xs]) => {
        const dated = xs.some(when)
        return `### ${title}\n\n${dated ? some(xs.map((x) => [day(when(x)), a(x, titleOf(x)), ""]), 6) : cards(xs.map((x) => card(url(x.dest), titleOf(x))))}`
      })
  }
  /** For a rocket in development: the news, filings and quarterly reports about it in one line of time. */
  function story(name: string) {
    const about = (s: string) => new RegExp(`\\b${name}\\b`, "i").test(s)
    const rows = [
      ...site.news.filter((p) => about(titleOf(p)) || list(p.data.tags).some((t) => t.toLowerCase() === name.toLowerCase())).map((p) => ({ date: when(p), text: a(p, titleOf(p)), note: "News" })),
      ...pages.filter((p) => place(p).kind === "Filing" && about(site.filings.titleOf(p)) && !/^Prospectus update/.test(site.filings.titleOf(p))).map((p) => ({ date: when(p), text: a(p, titleOf(p)), note: "SEC filing" })),
      ...events(name).map((e) => ({ date: e.date, text: a(e.p, e.text), note: quarter(e.p) })),
    ].sort((x, y) => y.date.localeCompare(x.date))
    const talks = site.interviews
      .map((p) => [p, (p.body.match(new RegExp(`\\b${name}\\b`, "gi")) ?? []).length] as const)
      .filter(([, n]) => n > 4)
      .sort((x, y) => y[1] - x[1])
    return [
      rows.length ? `## What has happened\n\n${some(rows.map((r) => [day(r.date), r.text, r.note]), 10)}` : "",
      talks.length ? `## Interviews that say the most about it\n\n${some(talks.map(([p, n]) => [day(p.data.date), a(p, fileName(p)), many(n, "mention")]), 8)}` : "",
    ].filter(Boolean)
  }

  const LISTS: Record<string, (p: Page) => string> = {
    "Interviews.md": interviews,
    "News.md": news,
    "Misc/Mynaric News Archive.md": mynaric,
    "Earnings Calls.md": earnings,
    "Financial/Quarterly Reports/Investor Presentations.md": presentations,
    [UPCOMING]: upcoming,
    "Resources.md": explainers,
    "Rocket Lab.md": start,
  }
  return {
    applies: (p: Page) => p.src in LISTS,
    build: (p: Page) => LISTS[p.src](p) + "\n",
    /** Landing pages that have no note in the vault: [file, title, text]. */
    extra: (): [string, string, string][] => [
      ["Financial/index.md", "Investors", investors()],
    ],
    /** Adds what the archive already holds about this page, under what its note says. */
    grow(p: Page, body: string, drawn = false, skip: string[] = []) {
      const { kind } = place(p)
      if (!HUBS.has(kind) || addressOf(site.slug(p.dest)).endsWith("/")) return body
      const text = body.replace(/^.*🏠.*\n/, "").replace(/^>?\s*\[!warning\].*Coming Soon.*\n?/gim, "").replace(/^```dataview[\s\S]*?^```/gm, "").trim()
      const empty = text.replace(/<[^>]+>|[^\p{L}]+/gu, " ").trim().split(/\s+/).filter(Boolean).length < 12
      const tale = empty && kind === "Hardware" ? story(fileName(p)) : []
      const rest = archive(p, drawn).filter((s) => (!tale.length || !/^### (News|SEC filings|Quarterly reports|Interviews)\n/.test(s)) && !skip.some((t) => s.startsWith(`### ${t}\n`)))
      const intro = empty ? (INTRO[p.src] ? lede(INTRO[p.src]) : tale.length || rest.length ? `<p class="lede">There is no text here yet. This is what the archive holds about it.</p>` : `<p class="lede">There is no text here yet.</p>`) : ""
      return [intro, empty ? "" : body, ...tale, rest.length ? `<div class="in-archive">\n\n## ${empty ? "Related pages" : "In the archive"}\n\n${rest.join("\n\n")}\n\n</div>` : ""].filter(Boolean).join("\n\n") + "\n"
    },
    /** Subsidiaries has no page of its own on the website: its list is the end of Acquisitions. */
    acquisitions(body: string) {
      const own = inDir("Organization/Subsidiaries").sort((x, y) => fileName(x).localeCompare(fileName(y)))
      const since = (p: Page) => (p.data.established ? `Set up by Rocket Lab, ${day(dateText(p.data.established))}` : p.data.acquired ? `Bought ${day(dateText(p.data.acquired)) || plain(p.data.acquired).replace(/^(\d{4}) (\w+)$/, "$2 $1")}` : "")
      return `${body.trimEnd()}\n\n## Pages about Rocket Lab’s own companies\n\n${cards(own.map((p) => card(url(p.dest), fileName(p), since(p))))}\n`
    },
    /** The four newest things, at the top of the home page. */
    now() {
      const l = site.launches.filter((x) => x.flown).at(-1)!
      const [q] = quarters
      const [f] = site.filings.latest(1)
      const [s] = site.filings.sales(1)
      const who = list(l.p.data.customer).map(plain).join(", ")
      const one = (section: string, href: string, top: string, main: string, under: string) => `<a class="now-${section}" data-no-popover="true" href="${esc(href)}"><small>${esc(top)}</small><b>${esc(main)}</b><span>${esc(under)}</span></a>`
      return `<div class="now">${[
        one("launches", url(l.p.dest), `Latest launch, ${day(l.date)}`, l.name, `${plain(l.vehicle)}, ${/confidential|unknown/i.test(who) || !who ? "customer not disclosed" : `for ${who}`}`),
        one("investors", url(q.dest), `Latest quarter, ${quarter(q)}`, `${M(revenue(q)!)} revenue`, change(q) ? `${change(q).replace("+", "Up ").replace("-", "Down ")} in a year` : ""),
        one("investors", f.url, `Latest filing, ${day(f.date)}`, f.title, f.note),
        one("investors", s.url, `Latest insider sale, ${day(s.date)}`, s.who, `${s.shares} shares for ${s.value}`),
      ].join("")}</div>`
    },
  }
}

/** Runs in the reader's browser: filters and search on the lists above. Without it, everything is shown. */
export const listScript = `document.addEventListener("nav", () => {
  const plain = (s) => s.normalize("NFD").replace(/[\\u0300-\\u036f’']/g, "").toLowerCase().trim()
  for (const box of document.querySelectorAll(".a-list")) {
    const rows = [...box.querySelectorAll("li")]
    for (const r of rows) r.words = plain(r.dataset.words)
    const chips = [...box.querySelectorAll(".f-chips button")]
    const picks = [...box.querySelectorAll("[data-by]")]
    const stats = [...box.querySelectorAll("button[data-status]")] // the Missions list: a button for each status
    const more = box.querySelector(".f-more")
    const clear = box.querySelector(".f-clear")
    const unit = box.dataset.unit.split("|")
    const step = +box.dataset.shown
    const on = { kind: "", words: "", who: "", year: "" }
    const asked = new URLSearchParams(location.search)
    for (const k in on) if (asked.has(k)) on[k] = asked.get(k)
    let shown = step
    const count = (n) => n + " " + unit[n === 1 ? 0 : 1]
    const fits = (r, skip) => Object.entries(on).every(([k, v]) => !v || k === skip || (k === "words" ? plain(v).split(/\\s+/).every((w) => r.words.includes(w)) : k === "who" ? r.dataset.who.split("|").includes(v) : r.dataset[k] === v))
    const draw = () => {
      const hits = rows.filter((r) => fits(r))
      const open = new Set(hits.slice(0, shown))
      for (const r of rows) r.hidden = !open.has(r)
      for (const s of box.querySelectorAll("section")) {
        const all = [...s.querySelectorAll("li")]
        s.hidden = !all.some((r) => open.has(r))
        s.querySelector("small").textContent = count(all.filter((r) => fits(r)).length)
      }
      for (const c of chips) {
        c.setAttribute("aria-pressed", String(c.dataset.kind === on.kind))
        c.querySelector("small").textContent = rows.filter((r) => fits(r, "kind") && (!c.dataset.kind || r.dataset.kind === c.dataset.kind)).length
      }
      for (const p of picks) if (p.value !== on[p.dataset.by]) p.value = on[p.dataset.by]
      for (const b of stats) b.setAttribute("aria-pressed", String(b.dataset.status === on.year))
      const left = hits.length - open.size
      more.hidden = left <= 0
      more.textContent = "Show " + Math.min(step, left) + " more"
      clear.hidden = !Object.values(on).some(Boolean)
      box.querySelector(".f-count span").textContent = count(hits.length)
      box.querySelector(".a-none").hidden = hits.length > 0
      // the address remembers the filters, so a filtered list can be shared
      const to = new URL(location.href)
      for (const k in on) on[k] ? to.searchParams.set(k, on[k]) : to.searchParams.delete(k)
      if (to.href !== location.href) history.replaceState(history.state, "", to)
    }
    const set = (change) => { Object.assign(on, change); shown = step; draw() }
    for (const c of chips) c.addEventListener("click", () => set({ kind: c.dataset.kind }))
    for (const b of stats) b.addEventListener("click", () => set({ year: on.year === b.dataset.status ? "" : b.dataset.status }))
    for (const p of picks) p.addEventListener("input", () => set({ [p.dataset.by]: p.value }))
    clear.addEventListener("click", () => set({ kind: "", words: "", who: "", year: "" }))
    more.addEventListener("click", () => { shown += step; draw() })
    draw()
  }
})`
