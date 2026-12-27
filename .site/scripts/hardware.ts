/**
 * Builds the Hardware list and every page in Hardware/<kind>/ and Software/.
 *
 * The list follows Hardware.md: each "##" heading is a group of the list, each "###" heading a smaller group inside it,
 * and each [[link]] under it a card. Adding a link in Obsidian adds a card.
 * A page stays as it was written in the vault. The website reads it like this:
 * - the first picture goes beside the headline at the top
 * - lines that are only a link (Rocket Lab's page, a data sheet, Wikipedia) become buttons
 * - the first table of two columns in "Specs" or "Specifications" becomes a grid of numbers
 * - a "###" block with a picture or a table of two columns is laid out like a satellite on a partner page
 * - the list under "Timeline" (`- 2025-08-28: What happened`) is drawn as dated rows
 * - a picture written "![[chart.png|wide]]" (a chart or diagram) is shown across the whole page, under the text
 * - the "###" blocks under "Videos" are laid out side by side
 * The Electron page also gets the flight record: one small rocket for every launch, drawn from the launch pages.
 * Properties: `headline` (one plain sentence), `subsidiary` (the Rocket Lab company that makes it),
 * `key_specs` (names of rows in the specifications table, shown as large numbers) and `title`.
 * A rocket that has not flown yet, such as Neutron, also has `status`, `first_launch` and `last_checked`.
 * Anything else that is not finished yet, such as Neutron's landing barge, can have `status`, `in_service` and `last_checked`.
 * The rules are in CLAUDE.md under "Hardware pages".
 */
import path from "node:path"
import type { Shares } from "./share"
import { FIGURE, type Card, type Figure } from "./share-card"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Launch = { p: Page; no: string; name: string; date: string; flown: boolean; ok: boolean; vehicle: string }
type Site = {
  url: (dest: string) => string
  /** Cleans the part of a page that stays as it was written, tables included. */
  clean: (p: Page, body: string) => string
  /** Address of a small copy of the page's first picture, or "". */
  thumb: (p: Page) => string
  launches: Launch[]
  shares: Shares
  /** What the website says about a page that has no text yet, such as Neutron. */
  intro: Record<string, string>
}

/** Pages built elsewhere: Spacecraft.md is an old list, and the Neutron build status and the Electron upgrade simulator have their own scripts (build-status.ts, upgrade.ts). */
const LEFT_OUT = new Set(["Hardware/Spacecraft/Spacecraft.md", "Hardware/Launch Vehicles/Neutron Build Status.md", "Hardware/Launch Vehicles/Electron Upgrade Simulator.md"])
const LIST = "Hardware.md"
/** What one thing of each folder is called, in the line under the title. */
const KIND: Record<string, string> = {
  "Launch Vehicles": "Rocket",
  Spacecraft: "Spacecraft",
  Propulsion: "Engine",
  Payloads: "Payload",
  Radios: "Radio",
  "Reaction Wheels": "Reaction wheel",
  "Separation Systems": "Separation system",
  "Solar Solutions": "Solar power",
  "Star Trackers": "Star tracker",
  "Optical Communication": "Laser terminal",
  "Electric Propulsion": "Electric thruster",
  Robotics: "Robotics",
  Structures: "Structures",
  Recovery: "Landing platform",
  Software: "Software",
}
/** The address of each group on the list. Old folder addresses lead to them (forwardOf in sections.ts), so keep these. */
const IDS: Record<string, string> = {
  rockets: "rockets",
  engines: "propulsion",
  "solar power": "solar-solutions",
  "satellite parts": "satellite-parts",
  "laser communication": "optical-communication",
}
const SHOWN_SPECS = 4
const PATCHES = 12
/** Sections the website draws itself on a rocket's page. */
const DRAWN = /^launches$/i

// ---------- small helpers ----------
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const nameOf = (p: Page) => path.posix.basename(p.src, ".md")
const list = (v: unknown): any[] => (Array.isArray(v) ? v.flat() : v === null || v === undefined || v === "" ? [] : [v])
const plain = (v: unknown) =>
  String(v ?? "")
    .replace(/\[\[([^\]]+)\]\]/g, (_, l: string) => l.split("|").pop()!.split("#")[0])
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|<[^>]+>|\\(?=\|)/g, "")
    .replace(/\\\$/g, "$")
    .trim()
const target = (v: unknown) => String(v ?? "").match(/\[\[([^\]|#]+)/)?.[1].trim() ?? ""
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
const idOf = (heading: string) => IDS[heading.toLowerCase()] ?? slugOf(heading)
const count = (n: number) => n.toLocaleString("en-US")
const many = (n: number, one: string, more = one + "s") => `${count(n)} ${n === 1 ? one : more}`
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")
const month = (d: string) => (/^\d{4}-\d\d/.test(d) ? `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : "")
/** "2025-08-28" -> "Aug 28, 2025", "2025-08" -> "Aug 2025", "2025" stays. */
const day = (d: string) => {
  const m = d.match(/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?$/)
  return !m ? d : m[3] ? `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}` : m[2] ? `${MONTHS[+m[2] - 1]} ${m[1]}` : m[1]
}
const ymd = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? "")).match(/^\d{4}-\d\d-\d\d/)?.[0] ?? ""
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu
const PICTURE = /!\[\[([^\]|]+\.(?:png|jpe?g|webp|avif|gif))(?:\|[^\]]*)?\]\]/i
const WIDE = /!\[\[([^\]|]+\.(?:png|jpe?g|webp|avif|gif))\|\s*wide\s*\]\]/i
const PDF = /^!?\[\[([^\]|]+\.pdf)(?:\|([^\]]*))?\]\]$/i
const TWO_COLUMNS = /^\|\s*:?-{3,}[-\s:]*\|\s*:?-{3,}[-\s:]*\|\s*$/
const SPECS = /^(?:specs|specifications?|key specs)$/i

/** The first sentence of a text, if it is short enough to stand at the top of the page. */
function opening(text: string): [string, string] {
  const first = text.split(/\n\s*\n/)[0]
  if (/^(?:#|>|-|\*\s|\||!|\d\.|<)/.test(first.trim())) return ["", text]
  const m = first.match(/^([\s\S]*?(?<!\b(?:Inc|Ltd|Co|Corp|U\.S|e\.g|i\.e|approx|[A-Z]))[.!?])(?:\s+(?=[A-Z“"[*])|$)/)
  if (!m || plain(m[1]).length > 300) return ["", text]
  return [m[1].trim().replace(/\s*\n/g, " "), text.slice(m[0].length).trim()]
}

/** A line that is only a link to a source becomes a button: [label, address or vault file]. */
function sourceOf(line: string): [string, string] | undefined {
  const s = line.replace(EMOJI, "").replace(/^\s*(?:[-*]\s+)?/, "").trim()
  if (!s) return
  const prefix = s.match(/^([A-Za-z' ]{2,30}):\s*/)?.[1].trim()
  const pdf = s.replace(/^[A-Za-z' ]{2,30}:\s*/, "").match(PDF)
  if (pdf) return [pdf[2]?.trim() || (prefix && !/^(?:data ?sheet|link)$/i.test(prefix) ? prefix[0].toUpperCase() + prefix.slice(1).toLowerCase() : "") || (/data ?sheet/i.test(s) || /datasheet|data-sheet/i.test(pdf[1]) ? "Data sheet" : /manual|guide/i.test(pdf[1]) ? "User manual" : /icd/i.test(pdf[1]) ? "Interface document" : "Document"), pdf[1]]
  const named = s.match(/^(?:[A-Za-z' ]{2,30}:\s*)?\[([^\]]+)\]\((https?:[^)\s]+)\)$/)
  if (named) return [named[1].replace(EMOJI, "").trim(), named[2]]
  const bare = s.match(/^(?:([A-Za-z' ]{2,30}):\s*)?(https?:\/\/([^/\s]+)\S*)$/)
  if (!bare) return
  const [, said, to, host] = bare
  const site = host.replace(/^www\./, "")
  const label = /rocketlab(corp|usa)\.com$/.test(site)
    ? /\.pdf$/i.test(to) ? "Data sheet" : "Rocket Lab’s page"
    : /wikipedia\.org$/.test(site)
      ? "Wikipedia"
      : said && !/^(?:official page|website|link|source)$/i.test(said.trim()) ? said.trim() : site
  return [label, to]
}

export function createHardware(pages: Page[], site: Site) {
  const byName = new Map(pages.map((p) => [nameOf(p).toLowerCase(), p]))
  const find = (name: string) => byName.get(name.toLowerCase())
  const isItem = (p: Page) => (/^Hardware\/[^/]+\/[^/]+\.md$/.test(p.src) || /^Software\/[^/]+\.md$/.test(p.src)) && !LEFT_OUT.has(p.src)
  const kindOf = (p: Page) => KIND[p.src.split("/").at(-2)!] ?? "Hardware"
  const titleOf = (p: Page) => String(p.data.title ?? nameOf(p)).trim()
  const a = (p: Page, html: string, cls = "") => `<a class="internal${cls ? ` ${cls}` : ""}" href="${esc(site.url(p.dest))}">${html}</a>`
  const button = ([label, to]: [string, string]) =>
    /^https?:/.test(to) ? `<a data-no-popover="true" href="${esc(to)}">${esc(label)}</a>` : `\n\n[[${to}|${label.replace(/[|\]]/g, "")}]]\n\n`
  const buttons = (xs: [string, string][]) => {
    const seen = new Set<string>()
    const own = xs.filter(([, to]) => !seen.has(to.toLowerCase()) && seen.add(to.toLowerCase()))
    return own.length ? `<div class="doc-links">${own.map(button).join("")}</div>` : ""
  }
  const tile = (name: string, value: string, under = "", cls = "") =>
    `<div class="tile-num${cls ? ` ${cls}` : ""}"><div class="top"><span>${name}</span></div><div class="num">${value}</div>${under ? `<div class="was">${under}</div>` : ""}</div>`
  const tiles = (ts: string[]) => {
    const on = ts.filter(Boolean)
    return on.length ? `<div class="tiles o-tiles hw-tiles n${Math.min(on.length, 4)}">${on.join("")}</div>` : ""
  }

  // ---------- reading a page as it was written ----------
  /** The rows of a table of two columns: [name, value] as written. */
  const rowsOf = (table: string[]) =>
    table
      .slice(2)
      .map((r) => r.replace(/\\\|/g, "\u0000").split("|").slice(1, -1).map((c) => c.replace(/\u0000/g, "\\|").trim()))
      .filter((c) => c.length >= 2 && c[0])
  /** Splits a text into the lines before its first two-column table, the table, and the rest. */
  function cutTable(text: string) {
    const lines = text.split("\n")
    const at = lines.findIndex((l) => TWO_COLUMNS.test(l.trim()))
    if (at < 1) return { before: text, table: [] as string[], after: "" }
    let end = at
    while (lines[end + 1]?.trim().startsWith("|")) end++
    return { before: lines.slice(0, at - 1).join("\n"), table: lines.slice(at - 1, end + 1), after: lines.slice(end + 1).join("\n") }
  }
  /** Takes the source lines out of a text: [text without them, buttons]. A long list of links stays a list. */
  function sources(text: string): [string, [string, string][]] {
    const lines = text.split("\n")
    const found = lines.map(sourceOf)
    if (found.filter(Boolean).length > 5) return [text, []]
    return [lines.filter((_, i) => !found[i]).join("\n"), found.filter((s): s is [string, string] => !!s)]
  }
  function read(p: Page) {
    const body = p.body
      .replace(/^\s*\[\[Home\|🏠\]\].*$/m, "")
      .replace(/^>\s*\[!warning\]\s*Coming soon\s*$/gim, "")
      .replace(/^(?:\*\*)?(?:Website|Official Page)(?:\*\*)?:?(?:\*\*)?\s*(https?:\S+)\s*$/gim, "$1")
    const parts = body.split(/^(?=##\s)/m)
    const start = parts[0].startsWith("## ") ? "" : parts.shift()!
    const sections = parts.map((s) => {
      const m = s.match(/^##\s+(.*)\n?([\s\S]*)$/)!
      return { name: m[1].replace(EMOJI, "").replace(/\*\*/g, "").trim(), text: m[2].trim() }
    })
    // the start of the page and its summary are read together
    let intro = start.trim()
    const summary = sections.findIndex((s) => /^(?:summary|overview|about)$/i.test(s.name))
    if (summary === 0 || (summary > 0 && !intro)) intro = [intro, sections.splice(summary, 1)[0].text].filter(Boolean).join("\n\n")
    const chosen = String(p.data.picture ?? "").match(/([^[\]|]+\.(?:png|jpe?g|webp|avif|gif))/i)?.[1]
    const found = intro.match(PICTURE) ?? sections.find((s) => !SPECS.test(s.name) && !s.text.includes("\n### "))?.text.match(PICTURE) ?? body.match(PICTURE)
    // a picture that is only further down the page is shown at the top as well; one from the start of the page moves there
    return { intro, sections, picture: chosen ?? found?.[1], moved: !chosen && !!found && intro.includes(found[0]) }
  }
  /** The numbers of a page: the first table of two columns in its specifications. */
  function specsOf(p: Page) {
    const { sections } = read(p)
    const s = sections.find((x) => SPECS.test(x.name)) ?? sections.find((x) => cutTable(x.text).table.length && !/missions?|variants|features/i.test(x.name))
    return s ? rowsOf(cutTable(s.text).table) : []
  }
  const keySpecs = (p: Page) => {
    const rows = specsOf(p)
    return list(p.data.key_specs)
      .map(String)
      .map((k) => [k, rows.find(([n]) => plain(n).toLowerCase() === k.toLowerCase())?.[1]] as const)
      .filter((r): r is readonly [string, string] => !!r[1])
  }

  // ---------- parts of a page ----------
  const grid = (p: Page, table: string[]) => `<div class="sat hw-specs"><div class="sat-specs">\n\n${site.clean(p, table.join("\n"))}\n\n</div></div>`
  /** One "###" block, laid out like a satellite on a partner page if it has a picture or numbers. */
  function block(p: Page, text: string): string {
    // a chart or diagram written "![[file.png|wide]]" on a line of its own is shown across the whole page, where it is written
    const isWide = (l: string) => WIDE.test(l.trim()) && l.trim().replace(WIDE, "") === ""
    const lines = text.split("\n")
    if (lines.some(isWide)) {
      const out: string[] = []
      let run: string[] = []
      const flush = () => (run.join("\n").trim() && out.push(block(p, run.join("\n").trim())), (run = []))
      for (const l of lines)
        if (isWide(l)) flush(), out.push(`<div class="hw-wide">\n\n![[${l.trim().match(WIDE)![1]}]]\n\n</div>`)
        else run.push(l)
      flush()
      return out.join("\n\n")
    }
    const { before, table, after } = cutTable(text)
    const pictures: string[] = []
    let rest = before
      .split("\n")
      .filter((l) => !(PICTURE.test(l.trim()) && l.trim().replace(PICTURE, "") === "" && pictures.push(l.trim().match(PICTURE)![1])))
      .join("\n")
    if (!table.length && !pictures.length) return site.clean(p, text)
    const [kept, links] = sources(rest)
    rest = kept.trim()
    return [
      `<div class="sat${pictures.length && (rest || links.length) ? " pictured" : pictures.length ? " pic-only" : ""}">`,
      rest || links.length ? `<div class="sat-text">\n\n${rest ? site.clean(p, rest) : ""}\n\n${buttons(links)}</div>` : "",
      pictures.length ? `<div class="sat-pic">\n\n![[${pictures[0]}]]\n\n</div>` : "",
      table.length ? `<div class="sat-specs">\n\n${site.clean(p, table.join("\n"))}\n\n</div>` : "",
      ...pictures.slice(1).map((i) => `<div class="sat-more">\n\n![[${i}]]\n\n</div>`),
      `</div>`,
      after.trim() ? site.clean(p, after.trim()) : "",
    ]
      .filter(Boolean)
      .join("\n\n")
  }
  /** "![[Rutherford]]" would put the whole Rutherford page inside this one. A small card leads to it instead.
   *  "![[Archimedes#Summary]]" shows that one section of the other page, as it is written there, then the card.
   *  So a page such as Neutron never keeps its own copy of what the engine's page says. */
  const embeds = (text: string) =>
    text
      .replace(/^\s*!\[\[([^\]|#]+)#([^\]|]+)\]\]\s*$/gm, (all, name: string, heading: string) => {
        const q = find(name.trim())
        if (!q || !isItem(q)) return all
        const r = read(q)
        const want = heading.replace(EMOJI, "").trim().toLowerCase()
        const found = r.sections.find((s) => s.name.toLowerCase() === want)?.text ?? (/^(?:summary|overview|about)$/.test(want) ? r.intro : "")
        // without its pictures and its buttons: those belong to the page itself
        const [kept] = sources(found.replace(new RegExp(PICTURE.source, "gi"), ""))
        return kept.trim() ? `${kept.trim()}\n\n<ul class="hw-cards small one">${cardOf(q, "")}</ul>` : all
      })
      .replace(/^\s*!\[\[([^\]|#]+)\]\]\s*$/gm, (all, name: string) => {
        const q = find(name.trim())
        return q && (isItem(q) || LEFT_OUT.has(q.src)) ? `<ul class="hw-cards small one">${cardOf(q, "")}</ul>` : all
      })
  function section(p: Page, s: { name: string; text: string }, top: [string, string][]) {
    let text = embeds(s.text)
    // "- 2025-08-28: Opened" -> a dated row, as on the mission pages
    if (/^timeline$/i.test(s.name)) {
      const rows = text.replace(/^- (\d{4}(?:-\d\d){0,2}): /gm, (_, d: string) => `- <span class="when">${day(d)}</span> `)
      if (rows !== text) return `## ${s.name}\n\n<div class="m-timeline">\n\n${site.clean(p, rows.trim())}\n\n</div>\n`
    }
    if (SPECS.test(s.name)) {
      const [kept, links] = sources(text)
      top.push(...links)
      const { before, table, after } = cutTable(kept)
      if (table.length) return `## ${s.name}\n\n${[before.trim() && site.clean(p, before.trim()), grid(p, table), after.trim() && block(p, after.trim())].filter(Boolean).join("\n\n")}\n`
      text = kept
    }
    // videos, each with a "###" heading, go side by side
    if (/^videos$/i.test(s.name)) {
      const videos = text.split(/^(?=###\s)/m).filter((v) => v.startsWith("### "))
      if (videos.length > 1) return `## ${s.name}\n\n<div class="hw-videos">\n\n${videos.map((v) => `<div>\n\n${site.clean(p, v.trim())}\n\n</div>`).join("\n\n")}\n\n</div>\n`
    }
    const parts = text.split(/^(?=###\s)/m)
    const head = parts[0].startsWith("### ") ? "" : parts.shift()!
    const body = [
      head.trim() ? block(p, head.trim()) : "",
      ...parts.map((b) => {
        const cut = b.search(/\n|$/)
        return `${b.slice(0, cut)}\n\n${block(p, b.slice(cut).trim())}`
      }),
    ].filter((x) => x.trim())
    return body.length ? `## ${s.name}\n\n${body.join("\n\n")}\n` : ""
  }

  // ---------- who makes it ----------
  const makerOf = (p: Page) => {
    const name = target(p.data.subsidiary)
    const own = name ? find(name) : undefined
    return { name, own, since: own ? ymd(own.data.acquired).slice(0, 4) : "" }
  }
  const makerLine = (p: Page) => {
    const m = makerOf(p)
    return m.name ? `${kindOf(p)} by ${m.name}${m.since ? `, part of Rocket Lab since ${m.since}` : ", a Rocket Lab company"}` : `${kindOf(p)} by Rocket Lab`
  }

  // ---------- the list on Hardware.md ----------
  type Group = { name: string; id: string; items: Page[]; groups: Group[] }
  function layout(): Group[] {
    const note = find("Hardware")!
    const bands: Group[] = []
    let band: Group | undefined
    let group: Group | undefined
    for (const line of note.body.split("\n")) {
      const h = line.match(/^(#{2,3})\s+(.*)$/)
      if (h) {
        const name = h[2].replace(EMOJI, "").trim()
        const g: Group = { name, id: idOf(name), items: [], groups: [] }
        if (h[1] === "##") (band = g), (group = undefined), bands.push(g)
        else if (band) (group = g), band.groups.push(g)
        continue
      }
      for (const m of line.matchAll(/\[\[([^\]|#]+)/g)) {
        const p = find(m[1].trim())
        if (p && (group ?? band) && !(group ?? band)!.items.includes(p)) (group ?? band)!.items.push(p)
      }
    }
    return bands
  }
  const describe = (p: Page) => {
    if (p.data.headline) return plain(p.data.headline)
    if (site.intro[p.src]) return site.intro[p.src]
    const [line] = opening(sources(read(p).intro.replace(PICTURE, ""))[0].trim())
    return plain(line)
  }
  const cardOf = (p: Page, band: string) => {
    const pic = site.thumb(p)
    // the first key number, without its detail in brackets
    const specs = keySpecs(p).slice(0, 1).map(([, v]) => plain(v).replace(/<br>/gi, " ").split(/\s+\(|,\s/)[0].trim())
    const maker = makerOf(p).name
    const about = describe(p)
    const words = [titleOf(p), about, maker, band, ...specs].join(" ").toLowerCase()
    return `<li data-words="${esc(words)}">${a(p, `${pic ? `<img loading="lazy" alt="" src="${esc(pic)}">` : `<i class="hw-none" aria-hidden="true">${esc(titleOf(p).slice(0, 1))}</i>`}<span><b>${esc(titleOf(p))}</b>${about ? `<span>${esc(about)}</span>` : ""}${specs.length || maker ? `<small>${esc([...specs, maker && `by ${maker}`].filter(Boolean).join(" · "))}</small>` : ""}</span>`)}</li>`
  }
  function hardwareList() {
    const bands = layout()
    const all = (g: Group): Page[] => [...g.items, ...g.groups.flatMap(all)]
    const total = new Set(bands.flatMap(all)).size
    const chips = `<div class="f-chips" role="group" aria-label="Show"><button type="button" data-kind="" aria-pressed="true">Everything <small>${total}</small></button>${bands
      .map((b) => `<button type="button" data-kind="${b.id}" aria-pressed="false">${esc(b.name)} <small>${all(b).length}</small></button>`)
      .join("")}</div>`
    const search = `<div class="f-pick"><label class="find">Find<input type="search" data-by="words" placeholder="A name, or what it does" autocomplete="off"></label><p class="f-count" aria-live="polite"><span>${many(total, "item")}</span><button type="button" class="f-clear" hidden>Clear filters</button></p></div>`
    const ul = (b: Group, ps: Page[]) => (ps.length ? `<ul class="hw-cards">${ps.map((p) => cardOf(p, b.name)).join("")}</ul>` : "")
    const sections = bands
      .map(
        (b) =>
          `<section class="hw-band" id="${b.id}" data-kind="${b.id}"><h2>${esc(b.name)} <small>${all(b).length}</small></h2>${ul(b, b.items)}${b.groups
            .map((g) => `<div class="hw-group" id="${g.id}"><h3>${esc(g.name)} <small>${all(g).length}</small></h3>${ul(b, g.items)}</div>`)
            .join("")}</section>`,
      )
      .join("")
    return `<p class="lede">Everything Rocket Lab builds: its rockets, engines and landing barge, its spacecraft, and the parts and software inside other companies’ satellites.</p>\n\n<div class="hw-list">${chips}${search}${sections}<p class="a-none" hidden>Nothing matches. Try fewer words, or clear the filters.</p></div>\n`
  }
  /** The other things in the same group of the list, so a reader can move across without going back. */
  function siblings(p: Page) {
    for (const b of layout())
      for (const g of [b, ...b.groups]) {
        if (!g.items.includes(p)) continue
        const others = g.items.filter((x) => x !== p)
        if (!others.length) return ""
        return `<div class="hw-more">\n\n## More ${esc(g.name.toLowerCase())}\n\n<ul class="hw-cards small">${others.map((x) => cardOf(x, b.name)).join("")}</ul>\n\n</div>`
      }
    return ""
  }

  /** Every flight of a rocket, newest first, as patches. Launches without a patch have a badge in the same place. */
  function patches(flights: Launch[], record = "") {
    if (!flights.length) return ""
    const one = (l: Launch) =>
      `<li>${a(l.p, `<img loading="lazy" alt="" src="/assets/patches/${l.no}.webp"><b>${esc(l.name)}</b>`)}<span>${month(l.date)}</span>${l.ok ? "" : "<em>Failed</em>"}</li>`
    const newest = flights.toReversed()
    return `## Launches\n\n${record && `${record}\n\n`}<ul class="o-patches">${newest.slice(0, PATCHES).map(one).join("")}</ul>${newest.length > PATCHES ? `<details class="o-more"><summary>Show all ${newest.length} launches</summary><ul class="o-patches">${newest.slice(PATCHES).map(one).join("")}</ul></details>` : ""}\n`
  }

  /** The flight record on the Electron page: a row for each year and a small rocket for each launch, HASTE included,
   *  because Rocket Lab counts those as Electron launches too. Everything comes from the launch pages, so it is never typed. */
  function flightRecord(p: Page, data: Record<string, any>) {
    const all = site.launches.filter((l) => l.flown && /^(?:electron|haste)$/i.test(l.vehicle))
    if (!all.length) return ""
    const isHaste = (l: Launch) => /haste/i.test(l.vehicle)
    // "Success (Ocean Landing)" and "Partial Failure (Aerial Capture)" brought a booster back. "No Attempt" and "Atmosphere Test" did not
    const isBack = (l: Launch) => /landing|capture/i.test(String(l.p.data.recovery ?? ""))
    const kind = (l: Launch) => (!l.ok ? "lost" : isHaste(l) ? "haste" : "orbit")
    const years = new Map<string, Launch[]>()
    for (const l of all) years.set(l.date.slice(0, 4), [...(years.get(l.date.slice(0, 4)) ?? []), l])
    const most = Math.max(...[...years.values()].map((ls) => ls.length))
    // fairing, second stage, first stage and engines. A failed launch is an outline with a cross, so it does not rest on color alone
    const shape = (cls: string, back: boolean) =>
      `${back ? `<path class="fr-chute" d="M1.5 7a5.5 5.5 0 0 1 11 0z"/><path class="fr-line" d="M1.5 7 7 12.5 12.5 7"/>` : ""}<path d="M7 11.5c1.7 1.7 2.5 3.6 2.5 6.3h-5c0-2.7.8-4.6 2.5-6.3zM4.5 18.7h5v4.6h-5zM4.5 24.2h5v16.3h-5zM5 41.3h4l.8 2.7H4.2z"/>${cls === "lost" ? `<path class="fr-cross" d="m2.5 23 9 10M11.5 23l-9 10"/>` : ""}`
    const rocket = (cls: string, back: boolean) => `<svg class="fr-${cls}" viewBox="0 0 14 46" aria-hidden="true">${shape(cls, back)}</svg>`
    const said = (l: Launch) =>
      `${l.name}, ${day(l.date.slice(0, 10))}, ${isHaste(l) ? "HASTE, " : ""}${l.ok ? "success" : "failed"}${isBack(l) ? ", booster recovered" : ""}`
    const rows = [...years]
      .map(
        ([y, ls]) =>
          `<div class="fr-row"><b>${y}</b><div class="fr-fleet">${ls.map((l) => a(l.p, rocket(kind(l), isBack(l)), "fr-one").replace("<a ", `<a title="${esc(said(l))}" aria-label="${esc(said(l))}" `)).join("")}</div><span>${ls.length}</span></div>`,
      )
      .join("")
    const key = (cls: string, back: boolean, n: number, name: string) => (n ? `<li>${rocket(cls, back)}<span><b>${count(n)}</b> ${name}</span></li>` : "")
    const n = (f: (l: Launch) => boolean) => all.filter(f).length
    const heading = `${many(all.length, "launch", "launches")} since ${all[0].date.slice(0, 4)}, one rocket for each`

    // the share picture: the same rows and key, in two columns so the rockets stay large enough to see on a phone
    function card(): Card {
      const { width, height } = FIGURE
      const labels: Figure["labels"] = []
      const INK: Record<string, string> = { orbit: "var(--ns-on-band)", haste: "var(--c-news)", lost: "var(--c-launch)" }
      // the colors that .flight-record in custom.scss gives the same shapes
      const draw = (cls: string, back: boolean, x: number, y: number, tall: number) =>
        `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(tall / 46).toFixed(4)})" fill="${cls === "lost" ? "none" : INK[cls]}"${cls === "lost" ? ` stroke="${INK.lost}" stroke-width=".9"` : ""}>${shape(cls, back)
          .replace('class="fr-chute"', 'fill="var(--c-money)" stroke="none"')
          .replace('class="fr-line"', 'fill="none" stroke="var(--c-money)" stroke-width=".8"')
          .replace('class="fr-cross"', 'stroke-width="1.8"')}</g>`
      const KEY = 40
      const GAP = 44
      const list = [...years]
      const perColumn = Math.ceil(list.length / 2)
      const column = (width - GAP) / 2
      const row = (height - KEY) / perColumn
      // a year's rockets fit between the year and the count, and a row is never fuller than its height
      const step = Math.min((column - 104) / most, 30)
      const tall = Math.min(row - 8, (step - 2) * (46 / 14))
      const marks = list.map(([y, ls], i) => {
        const left = i < perColumn ? 0 : column + GAP
        const top = (i % perColumn) * row
        const words = top + row / 2 - 13
        labels.push({ x: left, y: words, text: y, size: 22, bold: true }, { x: left + column, y: words, text: String(ls.length), size: 22, color: "var(--gray)", anchor: "end" })
        return ls.map((l, k) => draw(kind(l), isBack(l), left + 62 + k * step, top + (row - tall) / 2, tall)).join("")
      })
      let x = 0
      const keys = ([["orbit", false, n((l) => l.ok && !isHaste(l)), "reached orbit"], ["haste", false, n((l) => l.ok && isHaste(l)), "HASTE, suborbital"], ["lost", false, n((l) => !l.ok), "failed"], ["orbit", true, n(isBack), "boosters recovered"]] as const)
        .filter(([, , k]) => k)
        .map(([cls, back, k, name]) => {
          const words = `${k} ${name}`
          labels.push({ x: x + 20, y: height - 25, text: words, size: 19, color: "var(--ns-on-band-dim)" })
          const mark = draw(cls, back, x, height - 34, 34)
          x += 20 + words.length * 9.6 + 40
          return mark
        })
      return {
        file: "electron-flight-record",
        kind: `As of ${day(all.at(-1)!.date.slice(0, 10))}`,
        title: "Electron flight record",
        lede: `${heading}. HASTE is Electron’s suborbital version.`,
        filed: "",
        accent: "hardware",
        figure: { width, height, labels, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${marks.join("")}${keys.join("")}</svg>` },
        tiles: [],
      }
    }
    const text = `Electron flight record: ${heading}`
    const share = site.shares.add(p, data, { card: card(), key: "electron flight record", text, description: `${text}.`, to: `${site.url(p.dest)}#launches` })
    return share + `<div class="flight-record" style="--most:${Math.max(most, 16)}"><p class="fr-title"><small>Flight record</small><b>${heading}</b></p>${rows}<ul class="fr-key">${key("orbit", false, n((l) => l.ok && !isHaste(l)), "reached orbit")}${key("haste", false, n((l) => l.ok && isHaste(l)), "HASTE, suborbital")}${key("lost", false, n((l) => !l.ok), "failed")}${key("orbit", true, n(isBack), "boosters recovered")}</ul></div>`
  }

  // ---------- one page ----------
  function item(p: Page, data: Record<string, any>) {
    const { intro, sections, picture, moved } = read(p)
    const top: [string, string][] = []
    let [text, links] = sources(intro.replace(picture && moved ? new RegExp(`!\\[\\[${picture.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:\\|[^\\]]*)?\\]\\]`) : /$^/, ""))
    top.push(...links)
    // a PDF shown in the page becomes a button, and the document itself moves to the end
    const shown: string[] = []
    text = text.replace(/^\s*!\[\[([^\]|]+\.pdf)(?:\|[^\]]*)?\]\]\s*$/gim, (_, f: string) => (shown.push(f), ""))
    const [first, rest] = p.data.headline ? [String(p.data.headline), text.trim()] : opening(text.trim())
    const name = titleOf(p)
    data.title = name
    data.description ??= plain(first) || `${makerLine(p)}.`
    data.cssclasses = [...list(data.cssclasses), "hardware", "org"]
    const isRocket = p.src.startsWith("Hardware/Launch Vehicles/")
    const parts = sections.filter((s) => !(isRocket && DRAWN.test(s.name))).map((s) => section(p, s, top))
    for (const s of sections) for (const m of s.text.matchAll(/^\s*!\[\[([^\]|]+\.pdf)(?:\|[^\]]*)?\]\]\s*$/gim)) top.push([/icd/i.test(m[1]) ? "Interface document" : "Data sheet", m[1]])
    for (const f of shown) top.push([/icd/i.test(f) ? "Interface document" : /manual|guide/i.test(f) ? "User manual" : "Data sheet", f])

    // the large numbers: flights for a rocket, the maker, and the rows named in key_specs
    const flights = isRocket ? site.launches.filter((l) => l.flown && l.vehicle.toLowerCase() === nameOf(p).toLowerCase()) : []
    const won = flights.filter((l) => l.ok).length
    const maker = makerOf(p)
    // a rocket that has not flown yet says so, with the date Rocket Lab plans
    const status = String(p.data.status ?? "").trim()
    const waiting = isRocket && !flights.length && !!status
    // anything else that is not finished yet, such as the landing barge, says so too, with when it should enter service
    const building = !isRocket && !!status
    const service = String(p.data.in_service ?? "").trim()
    const checked = ymd(p.data.last_checked)
    const facts = tiles([
      waiting || building ? tile("Status", esc(status), checked ? `Checked ${day(checked)}` : "", status.length > 12 ? "main long" : "main") : "",
      waiting ? tile("First launch", esc(String(p.data.first_launch ?? "Not confirmed")), "Not flown yet", String(p.data.first_launch ?? "").length > 14 ? "long" : "") : "",
      building && service ? tile("In service", esc(service), /^in service$/i.test(status) ? "" : "Expected", service.length > 14 ? "long" : "") : "",
      flights.length ? tile("Launches", count(flights.length), `${count(won)} successful`, "main") : "",
      flights.length ? tile("Success rate", `${((won / flights.length) * 100).toFixed(1).replace(/\.0$/, "")}%`, `${many(flights.length - won, "failure")}`) : "",
      flights.length ? tile("First flight", month(flights[0].date), esc(flights[0].name)) : "",
      flights.length > 1 ? tile("Latest flight", month(flights.at(-1)!.date), esc(flights.at(-1)!.name)) : "",
      ...keySpecs(p)
        .slice(0, SHOWN_SPECS)
        .map(([k, v]) => {
          const text = plain(v).replace(/<br>/gi, " ")
          return tile(esc(plain(k)), esc(text), "", text.length > 14 ? "spec long" : "spec")
        }),
      maker.own ? tile("Made by", a(maker.own, esc(maker.name)), maker.since ? `Part of Rocket Lab since ${maker.since}` : "A Rocket Lab company") : "",
    ])
    const pic = picture ? `<div class="hw-pic">\n\n![[${picture}]]\n\n</div>` : ""
    return [
      `<div class="filed-by"><p>${esc(makerLine(p))}${waiting || building ? ` · ${esc(status)}` : ""}</p></div>`,
      `<div class="o-top hw-top">${pic}<div>${first ? `<p class="lede">${esc(plain(first))}</p>` : ""}${buttons(top)}</div></div>`,
      facts,
      rest.trim() ? `## About\n\n${site.clean(p, rest.trim())}\n` : "",
      patches(flights, nameOf(p) === "Electron" && isRocket ? flightRecord(p, data) : ""),
      ...parts,
      siblings(p),
    ]
      .filter(Boolean)
      .join("\n\n")
  }

  return {
    applies: (p: Page) => p.src === LIST || isItem(p),
    build: (p: Page, data: Record<string, any>) => (p.src === LIST ? hardwareList() : item(p, data)),
    /** The pages whose first picture is shown small on the list: [page, picture]. */
    pictures: () => pages.filter(isItem).map((p) => [p, read(p).picture] as const).filter((x): x is readonly [Page, string] => !!x[1]),
  }
}

/** Runs in the reader's browser: the buttons and the search box on the Hardware list. Without it, everything is shown. */
export const hardwareScript = `document.addEventListener("nav", () => {
  for (const box of document.querySelectorAll(".hw-list")) {
    const chips = [...box.querySelectorAll(".f-chips button")]
    const words = box.querySelector("input[data-by=words]")
    const shown = box.querySelector(".f-count span")
    const clear = box.querySelector(".f-clear")
    const none = box.querySelector(".a-none")
    let kind = ""
    const run = () => {
      const want = words.value.trim().toLowerCase().split(/\\s+/).filter(Boolean)
      let n = 0
      const seen = new Set()
      for (const band of box.querySelectorAll(".hw-band")) {
        let inBand = 0
        for (const g of [band, ...band.querySelectorAll(".hw-group")]) {
          let inGroup = 0
          for (const li of g.querySelectorAll(":scope > ul > li")) {
            const ok = (!kind || band.dataset.kind === kind) && want.every((w) => li.dataset.words.includes(w))
            li.hidden = !ok
            if (ok) { inGroup++; const to = li.querySelector("a").getAttribute("href"); if (!seen.has(to)) { seen.add(to); n++ } }
          }
          if (g !== band) { g.hidden = !inGroup; g.querySelector("h3 small").textContent = inGroup }
          inBand += inGroup
        }
        band.hidden = !inBand
        band.querySelector("h2 small").textContent = inBand
      }
      shown.textContent = n + (n === 1 ? " item" : " items")
      none.hidden = n > 0
      clear.hidden = !kind && !want.length
    }
    for (const chip of chips) chip.addEventListener("click", () => {
      kind = chip.dataset.kind
      for (const c of chips) c.setAttribute("aria-pressed", String(c === chip))
      run()
    })
    words.addEventListener("input", run)
    clear.addEventListener("click", () => { kind = ""; words.value = ""; for (const c of chips) c.setAttribute("aria-pressed", String(!c.dataset.kind)); run() })
    if (location.hash && box.querySelector(location.hash.replace(/[^#\\w-]/g, ""))) box.querySelector(location.hash.replace(/[^#\\w-]/g, "")).scrollIntoView()
  }
})`
