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
 * On the list, each mission has a small picture (`picture`, or the first picture on its page, or the patch of its
 * launch, or a drawn sign), its status in a color, and its contract value if one was disclosed.
 * A page gets this design once it has a `headline` and a `status`. Without them it keeps the plain look.
 * The rules are in CLAUDE.md under "Mission pages".
 */
import path from "node:path"
import { fileOf, type Shares } from "./share"
import type { Card } from "./share-card"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Site = {
  url: (dest: string) => string
  /** The address of the small picture of a mission for the list, made from a picture in the vault. "" if the file is missing. */
  thumb: (p: Page, picture: string) => string
  shares: Shares
  /** What a page's short link is worked out from: its first path in the vault, which a rename does not change. */
  key: (p: Page) => string
}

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
/** The color and shape of each status (`--m-...` in palette.scss). The status is always written in words beside it. */
const MARK: Record<string, string> = {
  "In orbit": "orbit",
  "Awaiting launch": "waiting",
  "In development": "building",
  Completed: "done",
  Ended: "ended",
  Proposed: "proposed",
  Unknown: "unknown",
}
/** Drawn in place of a picture when a mission page has none: one simple sign for each kind of mission. */
const SIGN: Record<string, string> = {
  spacecraft: '<rect x="19" y="14" width="10" height="20" rx="2"/><path d="M4 18h11v12H4zM33 18h11v12H33zM15 24h4M29 24h4M9.5 18v12M38.5 18v12M24 14V8M21 8h6"/>',
  parts: '<rect x="8" y="12" width="32" height="24" rx="2"/><path d="M8 20h32M8 28h32M16 12v24M24 12v24M32 12v24"/>',
  launch: '<path d="M24 5c6 5 8 12 8 19v8H16v-8c0-7 2-14 8-19zM16 26l-6 6v6l6-3M32 26l6 6v6l-6-3M21 37v5M27 37v5"/><circle cx="24" cy="19" r="3"/>',
  proposal: '<path d="M12 6h17l8 8v28H12zM29 6v8h8M18 22h13M18 28h13M18 34h8"/>',
  "": '<circle cx="24" cy="24" r="6"/><ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(-25 24 24)"/>',
}
const PICTURE = /!\[\[([^\]|]+\.(?:png|jpe?g|webp|avif|gif))(?:\|[^\]]*)?\]\]/i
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

  // ---------- the share picture (scripts/share-card.ts): the same facts as the tiles, as plain words ----------
  const patchOf = (p: Page) => link(String(p.data.launch ?? ""))[0].match(/^(\d+) - /)?.[1]
  const pictureOf = (p: Page) => (String(p.data.picture ?? "").match(/[^[\]|]+\.\w+/)?.[0] ?? p.body.match(PICTURE)?.[1])?.trim()
  function cardOf(p: Page): Card {
    const status = statusOf(p)
    const [what, when, how] = launch(p)
    const customers = list(p.data.customer).map((c) => link(c)[1])
    const role = list(p.data.role)
    // "$9.95 million (launch)" -> the amount, with the note in brackets under it
    const [, amount, noted] = String(p.data.contract_value ?? "").trim().match(/^(.*?)\s*(?:\(([^)]*)\))?$/) ?? []
    // as many customers as fit on two lines, and a count of the rest
    let named = customers.length
    while (named > 1 && customers.slice(0, named).join(", ").length > 34) named--
    const who = { label: customers.length > 1 ? "Customers" : "Customer", value: customers.length > named ? `${customers.slice(0, named).join(", ")} and ${customers.length - named} more` : customers.join(", ") || "Not disclosed" }
    return {
      file: `mission-${fileOf(nameOf(p))}`,
      kind: "Mission",
      title: nameOf(p),
      lede: "",
      filed: p.data.last_checked ? `checked ${day(p.data.last_checked)}` : "",
      emblem: patchOf(p),
      accent: "missions",
      lead: { label: "Status", value: status === "Unknown" ? "Not confirmed" : status, note: plain(String(p.data.headline)).replace(/'/g, "’") },
      picture: pictureOf(p),
      who: { label: who.label, name: who.value, role: "" },
      tiles: [
        { label: "Rocket Lab’s part", value: role.join(", ") || "Not confirmed", words: true },
        { label: what, value: when, under: how || undefined, words: true },
        { label: "Contract", value: amount || "Not disclosed", under: noted ? noted[0].toUpperCase() + noted.slice(1) : undefined, words: true },
      ],
    }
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
    const headline = plain(String(p.data.headline)).replace(/'/g, "’")
    const share = site.shares.add(p, data, { card: cardOf(p), key: site.key(p), text: `${nameOf(p)}. ${headline}`, description: headline, to: site.url(p.dest), row: true })
    // "- 2025-11-13: Launched" -> a dated row
    body = body.replace(/^## Timeline\n([\s\S]*?)(?=\n## |$(?![\s\S]))/m, (whole, text: string) => {
      const rows = text.replace(/^- (\d{4}(?:-\d\d){0,2}): /gm, (_, d: string) => `- <span class="when">${day(d)}</span> `)
      return rows === text ? whole : `## Timeline\n\n<div class="m-timeline">\n\n${rows.trim()}\n\n</div>\n`
    })
    return [
      `<div class="filed-by"><p>Mission · ${esc(status === "Unknown" ? "status not confirmed" : status)}</p></div>`,
      `<div class="o-top hw-top">${pic ? `<div class="hw-pic">\n\n![[${pic[1]}]]\n\n</div>` : ""}<div><p class="lede">${esc(plain(String(p.data.headline)))}</p>${customers.length ? `<p class="m-for">For ${customers.map(anchor).join(", ")}</p>` : ""}${buttons}</div></div>`,
      `${share}<div class="tiles o-tiles hw-tiles">${tiles.join("")}</div>`,
      body.trim(),
    ].join("\n\n")
  }

  // ---------- the list ----------
  function index() {
    const rows = all.map((p) => {
      const customers = list(p.data.customer)
      const when = p.data.launched ? `Launched ${day(p.data.launched)}` : p.data.launch_window ? `Launch: ${String(p.data.launch_window).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}` : p.data.announced ? `Announced ${day(p.data.announced)}` : ""
      const meta = [list(p.data.role).join(", "), customers.length ? `for ${customers.map(anchor).join(", ")}` : ""].filter(Boolean).join(" · ")
      const status = statusOf(p)
      const kind = kindOf(p)
      const to = esc(site.url(p.dest))
      // the picture: the page's own (`picture`, or the first one on the page), or the patch of its launch, or a drawn sign
      const own = pictureOf(p)
      const src = own ? site.thumb(p, own) : ""
      const patch = patchOf(p)
      const thumb = src
        ? `<a class="m-thumb" href="${to}" tabindex="-1" aria-hidden="true"><img src="${esc(src)}" alt="" loading="lazy" width="336" height="252"></a>`
        : patch
          ? `<a class="m-thumb patch" href="${to}" tabindex="-1" aria-hidden="true"><img src="/assets/patches/${patch}.webp" alt="" loading="lazy" width="160" height="160"></a>`
          : `<a class="m-thumb sign" href="${to}" tabindex="-1" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${SIGN[kind]}</svg></a>`
      // "$9.95 million (launch)" -> the amount, with the note in brackets under it
      const [, amount, noted] = String(p.data.contract_value ?? "").trim().match(/^(.*?)\s*(?:\(([^)]*)\))?$/) ?? []
      const money = amount ? `<b class="m-value">${esc(amount)}</b><small>Contract${noted ? `, ${esc(noted)}` : ""}</small>` : ""
      return {
        p,
        status,
        kind,
        who: customers.map((c) => link(c)[1]),
        sort: iso(p.data.launched ?? p.data.announced),
        html:
          `${thumb}<div><a href="${to}">${esc(nameOf(p))}</a><em class="m-st s-${MARK[status]}"><i class="m-dot"></i>${esc(status === "Unknown" ? "Not confirmed" : status)}</em>` +
          `${p.data.headline ? `<span>${esc(plain(String(p.data.headline)))}</span>` : ""}${meta ? `<span class="m-meta">${meta}</span>` : ""}</div>` +
          `<div class="m-side">${money}${when ? `<span class="note">${esc(when)}</span>` : ""}</div>`,
      }
    })
    const count = (n: number) => `${n} ${n === 1 ? "mission" : "missions"}`
    const tally = (xs: string[]) => [...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
    const chips = `<div class="f-chips" role="group" aria-label="Show"><button type="button" data-kind="" aria-pressed="true">Everything <small>${rows.length}</small></button>${KINDS.map(([id, name]) => [id, name, rows.filter((r) => r.kind === id).length] as const)
      .filter(([, , n]) => n)
      .map(([id, name, n]) => `<button type="button" data-kind="${id}" aria-pressed="false">${name} <small>${n}</small></button>`)
      .join("")}</div>`
    const groups = STATUS.map(([id, name]) => [id, name, rows.filter((r) => r.status === id).sort((x, y) => y.sort.localeCompare(x.sort) || nameOf(x.p).localeCompare(nameOf(y.p)))] as const).filter(([, , xs]) => xs.length)
    // every mission at a glance: one bar, a part for each status, and under it the same statuses as buttons
    const over =
      `<div class="m-over"><div class="m-bar" role="img" aria-label="${esc(groups.map(([, name, xs]) => `${name}: ${xs.length}`).join(", "))}">${groups.map(([id, , xs]) => `<i class="s-${MARK[id]}" style="flex-grow:${xs.length}"></i>`).join("")}</div>` +
      `<div class="m-key" role="group" aria-label="Status">${groups.map(([id, name, xs]) => `<button type="button" class="s-${MARK[id]}" data-status="${esc(id)}" aria-pressed="false"><i class="m-dot"></i>${esc(name)} <b>${xs.length}</b></button>`).join("")}</div></div>`
    const picks =
      `<div class="f-pick"><label class="find">Find<input type="search" data-by="words" placeholder="A name, or what it does" autocomplete="off"></label>` +
      `<label>Customer<select data-by="who"><option value="">Everyone</option>${tally(rows.flatMap((r) => r.who)).map(([c, n]) => `<option value="${esc(c)}">${esc(c)} (${n})</option>`).join("")}</select></label>` +
      `<p class="f-count" aria-live="polite"><span>${count(rows.length)}</span><button type="button" class="f-clear" hidden>Clear filters</button></p></div>`
    const sections = groups
      .map(
        ([id, name, xs]) =>
          `<section><h2 class="s-${MARK[id]}"><i class="m-dot"></i>${esc(name)} <small>${count(xs.length)}</small></h2><ul class="a-rows m-rows">${xs
            .map((r) => `<li data-year="${esc(id)}" data-words="${esc(`${nameOf(r.p)} ${plain(String(r.p.data.headline ?? ""))} ${r.who.join(" ")}`.toLowerCase())}"${r.kind ? ` data-kind="${r.kind}"` : ""} data-who="${esc(r.who.join("|"))}">${r.html}</li>`)
            .join("")}</ul></section>`,
      )
      .join("")
    return [
      `<p class="lede">Programs that Rocket Lab builds spacecraft, parts or software for, flies itself, or has proposed. Some of them flew on other companies’ rockets.</p>`,
      `<div class="a-list" data-shown="200" data-unit="mission|missions">${over}${chips}${picks}${sections}<p class="a-none" hidden>Nothing matches. Try fewer words, or clear the filters.</p><button type="button" class="f-more" hidden>Show more</button></div>`,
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
