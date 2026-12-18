/**
 * Builds the Missions list and every page in Missions/.
 *
 * A mission is anything Rocket Lab works on that is more than a launch contract: spacecraft it builds,
 * programs it supplies parts or software for, its own test spacecraft, and studies and proposals.
 * A page stays as it was written in the vault. The website reads it like this:
 * - the first picture under "Summary" goes beside the headline at the top
 * - the customers, and the first three links under "Links" as buttons, go under the headline
 * - four tiles follow: status, Rocket Lab's part, launch and contract
 * - the list under "Timeline" (`- 2025-11-13: What happened`) is drawn as dated rows
 * A page gets this design once it has a `headline` and a `status`. Without them it keeps the plain look.
 * The rules are in CLAUDE.md under "Mission pages".
 */
import path from "node:path"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Site = { url: (dest: string) => string }

const LIST = "Missions.md"
/** The order of the groups on the list, and what each is called there. */
const STATUS: [string, string][] = [
  ["In orbit", "In orbit now"],
  ["Awaiting launch", "Waiting to launch"],
  ["In development", "Being built"],
  ["Completed", "Completed"],
  ["Ended", "Ended"],
  ["Proposed", "Proposed, not under contract"],
  ["Unknown", "Status not confirmed"],
]
const KINDS: [string, string][] = [
  ["spacecraft", "Spacecraft Rocket Lab built"],
  ["parts", "Parts and software"],
  ["launch", "Launch only"],
  ["proposal", "Studies and proposals"],
]
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const list = (v: unknown): string[] => (v == null || v === "" ? [] : Array.isArray(v) ? v.flat(3).map(String) : [String(v)])
const fileName = (p: Page) => path.basename(p.src, ".md")
/** "[[Page#Part|Shown]]" -> ["Page", "Shown"]; plain text -> ["", text] */
const link = (s: string): [string, string] => {
  const m = s.match(/^\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]$/)
  return m ? [m[1].trim(), (m[2] ?? m[1]).trim()] : ["", s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").trim()]
}
const plain = (s: string) => s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").trim()
/** "2025-11-13" -> "Nov 13, 2025", "2025-11" -> "Nov 2025", "2025" -> "2025". Anything else is left as written. */
const day = (v: unknown): string => {
  const s = v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "").trim()
  const m = s.match(/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?$/)
  if (!m) return s
  return m[3] ? `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}` : m[2] ? `${MONTHS[+m[2] - 1]} ${m[1]}` : m[1]
}
const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "").trim())

export function createMissions(pages: Page[], site: Site) {
  const all = pages.filter((p) => p.src.startsWith("Missions/")).sort((x, y) => nameOf(x).localeCompare(nameOf(y)))
  const byName = new Map(pages.map((p) => [fileName(p).toLowerCase(), p]))
  function nameOf(p: Page) {
    return String(p.data.title ?? fileName(p)).trim()
  }
  const designed = (p: Page) => Boolean(p.data.headline && p.data.status)
  const statusOf = (p: Page) => {
    const s = String(p.data.status ?? "").trim()
    return STATUS.some(([id]) => id === s) ? s : "Unknown"
  }
  /** Which button of the list a mission is under. */
  const kindOf = (p: Page) => {
    const role = list(p.data.role)
    if (!role.length) return ""
    if (statusOf(p) === "Proposed" || role.every((r) => r === "Study")) return "proposal"
    if (role.includes("Spacecraft")) return "spacecraft"
    if (role.every((r) => r === "Launch")) return "launch"
    return "parts"
  }
  const anchor = (s: string) => {
    const [to, shown] = link(s)
    const page = byName.get(to.toLowerCase())
    return page ? `<a href="${esc(site.url(page.dest))}">${esc(shown)}</a>` : esc(shown)
  }
  const tile = (name: string, value: string, under = "") =>
    `<div class="tile-num spec${value.length > 14 ? " long" : ""}"><div class="top"><span>${esc(name)}</span></div><div class="num">${esc(value)}</div>${under ? `<div class="was">${esc(under)}</div>` : ""}</div>`
  /** When it launched, or what has been announced. */
  const launch = (p: Page): [string, string, string] => {
    const rocket = plain(String(p.data.launch_vehicle ?? ""))
    if (p.data.launched) return ["Launched", day(p.data.launched), rocket ? `on ${rocket}` : ""]
    return ["Launch", String(p.data.launch_window ?? "Not announced"), rocket ? `on ${rocket}` : ""]
  }

  // ---------- one page ----------
  function item(p: Page, body: string, data: Record<string, any>) {
    data.description ??= plain(String(p.data.headline))
    data.cssclasses = [...list(data.cssclasses), "hardware", "org", "mission"]
    // the first picture of the summary moves to the top
    const end = body.search(/^## (?!Summary)/m)
    const summary = end < 0 ? body : body.slice(0, end)
    const pic = summary.match(/^[ \t]*!\[\[([^\]|]+\.(?:png|jpe?g|webp|avif|gif))(?:\|[^\]]*)?\]\][ \t]*$/im)
    if (pic) body = body.replace(pic[0], "")
    // the first three links under "Links" are also buttons at the top
    const links = [...(body.match(/^## Links\n([\s\S]*?)(?=\n## |$(?![\s\S]))/m)?.[1] ?? "").matchAll(/^\[([^\]]+)\]\((https?:[^)\s]+)\)\s*$/gm)].slice(0, 3)
    const buttons = links.length ? `<div class="doc-links">${links.map(([, name, to]) => `<a data-no-popover="true" href="${esc(to)}">${esc(name.replace(/\\\$/g, "$"))}</a>`).join("")}</div>` : ""
    const customers = list(p.data.customer)
    const status = statusOf(p)
    const [what, when, how] = launch(p)
    const tiles = [
      tile("Status", status === "Unknown" ? "Not confirmed" : status, p.data.last_checked ? `Checked ${day(p.data.last_checked)}` : ""),
      tile("Rocket Lab’s part", list(p.data.role).join(", ") || "Not confirmed", "What Rocket Lab does on this mission"),
      tile(what, when, how),
      tile("Contract", String(p.data.contract_value ?? "Not disclosed"), plain(String(p.data.contract ?? ""))),
    ]
    // "- 2025-11-13: Launched" -> a dated row
    body = body.replace(/^## Timeline\n([\s\S]*?)(?=\n## |$(?![\s\S]))/m, (whole, text: string) => {
      const rows = text.replace(/^- (\d{4}(?:-\d\d){0,2}): /gm, (_, d: string) => `- <span class="when">${day(d)}</span> `)
      return rows === text ? whole : `## Timeline\n\n<div class="m-timeline">\n\n${rows.trim()}\n\n</div>\n`
    })
    return [
      `<div class="filed-by"><p>Mission · ${esc(status === "Unknown" ? "status not confirmed" : status)}</p></div>`,
      `<div class="o-top hw-top">${pic ? `<div class="hw-pic">\n\n![[${pic[1]}]]\n\n</div>` : ""}<div><p class="lede">${esc(plain(String(p.data.headline)))}</p>${customers.length ? `<p class="m-for">For ${customers.map(anchor).join(", ")}</p>` : ""}${buttons}</div></div>`,
      `<div class="tiles o-tiles hw-tiles">${tiles.join("")}</div>`,
      body.trim(),
    ].join("\n\n")
  }

  // ---------- the list ----------
  function index() {
    const rows = all.map((p) => {
      const customers = list(p.data.customer)
      const when = p.data.launched ? `Launched ${day(p.data.launched)}` : p.data.launch_window ? String(p.data.launch_window) : p.data.announced ? `Announced ${day(p.data.announced)}` : ""
      const meta = [list(p.data.role).join(", "), customers.length ? `for ${customers.map(anchor).join(", ")}` : ""].filter(Boolean).join(" · ")
      return {
        p,
        status: statusOf(p),
        kind: kindOf(p),
        who: customers.map((c) => link(c)[1]),
        sort: iso(p.data.launched ?? p.data.announced),
        html: `<div><a href="${esc(site.url(p.dest))}">${esc(nameOf(p))}</a>${p.data.headline ? `<span>${esc(plain(String(p.data.headline)))}</span>` : ""}${meta ? `<span class="m-meta">${meta}</span>` : ""}</div><span class="note">${esc(when)}</span>`,
      }
    })
    const count = (n: number) => `${n} ${n === 1 ? "mission" : "missions"}`
    const tally = (xs: string[]) => [...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
    const chips = `<div class="f-chips" role="group" aria-label="Show"><button type="button" data-kind="" aria-pressed="true">Everything <small>${rows.length}</small></button>${KINDS.map(([id, name]) => [id, name, rows.filter((r) => r.kind === id).length] as const)
      .filter(([, , n]) => n)
      .map(([id, name, n]) => `<button type="button" data-kind="${id}" aria-pressed="false">${name} <small>${n}</small></button>`)
      .join("")}</div>`
    const groups = STATUS.map(([id, name]) => [id, name, rows.filter((r) => r.status === id).sort((x, y) => y.sort.localeCompare(x.sort) || nameOf(x.p).localeCompare(nameOf(y.p)))] as const).filter(([, , xs]) => xs.length)
    const picks =
      `<div class="f-pick"><label class="find">Find<input type="search" data-by="words" placeholder="A name, or what it does" autocomplete="off"></label>` +
      `<label>Customer<select data-by="who"><option value="">Everyone</option>${tally(rows.flatMap((r) => r.who)).map(([c, n]) => `<option value="${esc(c)}">${esc(c)} (${n})</option>`).join("")}</select></label>` +
      `<label>Status<select data-by="year"><option value="">Any status</option>${groups.map(([id, name, xs]) => `<option value="${esc(id)}">${esc(name)} (${xs.length})</option>`).join("")}</select></label>` +
      `<p class="f-count" aria-live="polite"><span>${count(rows.length)}</span><button type="button" class="f-clear" hidden>Clear filters</button></p></div>`
    const sections = groups
      .map(
        ([id, name, xs]) =>
          `<section><h2>${esc(name)} <small>${count(xs.length)}</small></h2><ul class="a-rows m-rows">${xs
            .map((r) => `<li data-year="${esc(id)}" data-words="${esc(`${nameOf(r.p)} ${plain(String(r.p.data.headline ?? ""))} ${r.who.join(" ")}`.toLowerCase())}"${r.kind ? ` data-kind="${r.kind}"` : ""} data-who="${esc(r.who.join("|"))}">${r.html}</li>`)
            .join("")}</ul></section>`,
      )
      .join("")
    return [
      `<p class="lede">Programs that Rocket Lab builds spacecraft, parts or software for, flies itself, or has proposed. Some of them flew on other companies’ rockets.</p>`,
      `<div class="a-list" data-shown="200" data-unit="mission|missions">${chips}${picks}${sections}<p class="a-none" hidden>Nothing matches. Try fewer words, or clear the filters.</p><button type="button" class="f-more" hidden>Show more</button></div>`,
    ].join("\n\n")
  }

  /** For the home page: how many missions of each kind (as the list's buttons count them), and the ones in orbit now. */
  function summary() {
    const kinds = KINDS.map(([id, name]) => [id, name, all.filter((p) => kindOf(p) === id).length] as const).filter(([, , n]) => n)
    const flying = all.filter((p) => statusOf(p) === "In orbit").sort((x, y) => iso(y.data.launched).localeCompare(iso(x.data.launched)))
    return { total: all.length, kinds, flying: flying.map((p) => ({ name: nameOf(p), url: site.url(p.dest), launched: day(p.data.launched) })) }
  }

  return {
    summary,
    /** The list, and every mission page that has a headline and a status. */
    applies: (p: Page) => p.src === LIST || (p.src.startsWith("Missions/") && designed(p)),
    build: (p: Page, body: string, data: Record<string, any>) => (p.src === LIST ? index() + "\n" : item(p, body, data) + "\n"),
  }
}
