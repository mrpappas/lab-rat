/**
 * Builds the Locations list (a map with a list under it) and every page in Locations/.
 *
 * A page stays as it was written in the vault. The website reads it like this:
 * - `coordinates` puts it on the maps, and `site_type` sorts it into Launch sites, Test sites, Factories and labs, or Offices
 * - lines that are only a link (Official page, Wikipedia, Photos on Flickr) become buttons at the top
 * - the table under "Key facts" becomes a grid, and the rows named in `key_facts` become large numbers
 * - each "###" block under "Facilities" is laid out with its picture beside it. A block named like a launch pad
 *   ("Launch Pad A") also says how many launches left from it, which the launch pages know
 * - "History" is a list with one dated line each: `- 2022-02-28: What happened`
 * - the launches from a launch site are drawn as patches, so "News" and "Launches" tables in the note are left out
 * The maps are drawings, not a map service: scripts/map/land.svg holds the coastlines (see scripts/map/make-map.mjs).
 * The rules are in CLAUDE.md under "Location pages".
 */
import fs from "node:fs"
import path from "node:path"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Launch = { p: Page; no: string; name: string; date: string; flown: boolean; ok: boolean; vehicle: string }
type Site = {
  url: (dest: string) => string
  /** Cleans the part of a page that stays as it was written, tables included. */
  clean: (p: Page, body: string) => string
  /** Address of a small copy of a picture in the vault, or "". */
  thumb: (p: Page, picture: string) => string
  launches: Launch[]
}
type Box = { x: number; y: number; w: number; h: number }

const LIST = "Locations.md"
const FOLDER = "Locations/"
/** The groups of the list, in order: [site_type in the note, name of the group, one of them, its color in palette.scss]. */
const KINDS: [string, string, string, string][] = [
  ["Launch site", "Launch sites", "Launch site", "launch"],
  ["Test site", "Test sites", "Test site", "test"],
  ["Factory", "Factories and labs", "Factory", "factory"],
  ["Office", "Offices", "Office", "office"],
]
/** Sections of a note that the website draws itself, or that only make sense in Obsidian. */
const DRAWN = /^(?:news|launches(?:\s+from\b.*)?|location)$/i
const PATCHES = 12
const SHOWN_FACTS = 3
/** How close two places are for one to be "nearby" on the other's page. */
const NEARBY_KM = 120

// ---------- the map: one Mercator drawing 1000 wide, the same as scripts/map/make-map.mjs ----------
const FRAMES: { width: number; world: Box; detail: Record<string, Box> } = JSON.parse(fs.readFileSync(path.resolve("scripts/map/frames.json"), "utf8"))
const W = FRAMES.width
export const mapX = (lon: number) => ((lon + 180) / 360) * W
export const mapY = (lat: number) => W / 2 - (W / (2 * Math.PI)) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
/** The world as the maps show it: a little sea is added left and right, so places beside the date line, such as New Zealand, are not at the very edge. */
const WORLD: Box = { x: -42, y: FRAMES.world.y, w: W + 84, h: FRAMES.world.h }
const LAND = "/assets/map/land.svg"
const n3 = (x: number) => +x.toFixed(3)
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
/** The coastlines inside a part of the map: the rough world first, then every finer drawing that reaches into it. */
const landIn = (view: Box) =>
  [`<use href="${LAND}#land"/>`, `<use href="${LAND}#borders"/>`, ...Object.entries(FRAMES.detail).filter(([, b]) => overlap(b, view)).map(([name]) => `<use href="${LAND}#${name}"/>`)].join("")
const viewBox = (b: Box) => `${n3(b.x)} ${n3(b.y)} ${n3(b.w)} ${n3(b.h)}`
/** A window of the map around one point, kept inside the drawing. */
const around = (x: number, y: number, w: number, h: number): Box => ({
  x: Math.min(Math.max(x - w / 2, 0), W - w),
  y: Math.min(Math.max(y - h / 2, FRAMES.world.y), FRAMES.world.y + FRAMES.world.h - h),
  w,
  h,
})
const km = (a: [number, number], b: [number, number]) => {
  const r = Math.PI / 180
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

// ---------- small helpers ----------
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const nameOf = (p: Page) => path.posix.basename(p.src, ".md")
const list = (v: unknown): any[] => (Array.isArray(v) ? v.flat() : v === null || v === undefined || v === "" ? [] : [v])
const plain = (v: unknown) =>
  String(v ?? "")
    .replace(/\[\[([^\]]+)\]\]/g, (_, l: string) => l.split("|").pop()!.split("#")[0])
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|<[^>]+>|\\(?=[|$])/g, "")
    .trim()
const target = (v: unknown) => String(v ?? "").match(/\[\[([^\]|#]+)/)?.[1].trim() ?? ""
const count = (n: number) => n.toLocaleString("en-US")
const many = (n: number, one: string, more = one + "s") => `${count(n)} ${n === 1 ? one : more}`
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")
const LONG = "January February March April May June July August September October November December".split(" ")
const ymd = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? "")).match(/^\d{4}(?:-\d\d(?:-\d\d)?)?/)?.[0] ?? ""
const month = (d: string) => (/^\d{4}-\d\d/.test(d) ? `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : d.slice(0, 4))
/** "2022-02-28" -> "Feb 28, 2022", "2022-02" -> "Feb 2022", "2022" -> "2022". The 1st of a month is shown as the month alone, as on people's pages. */
const when = (d: string) => (/^\d{4}-\d\d-\d\d$/.test(d) && !d.endsWith("-01") ? `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}` : /^\d{4}-01-01$/.test(d) ? d.slice(0, 4) : month(d))
const longWhen = (d: string) => (/^\d{4}-\d\d-\d\d$/.test(d) && !d.endsWith("-01") ? `${LONG[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}` : /^\d{4}-01-01$/.test(d) || /^\d{4}$/.test(d) ? d.slice(0, 4) : `${LONG[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`)
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu
const PICTURE = /!\[\[([^\]|]+\.(?:png|jpe?g|webp|avif|gif))(?:\|[^\]]*)?\]\]/i
const TWO_COLUMNS = /^\|\s*:?-{3,}[-\s:]*\|\s*:?-{3,}[-\s:]*\|\s*$/
const FACTS = /^key facts$/i
const slugOf = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

/** A line that is only a link becomes a button: [label, address]. "Official page" reads "Rocket Lab’s page". */
function linkLine(line: string): [string, string] | undefined {
  const s = line.replace(EMOJI, "").replace(/^\s*(?:[-*]\s+)?/, "").trim()
  const named = s.match(/^\[([^\]]+)\]\((https?:[^)\s]+)\)$/)
  if (named) return [named[1].trim(), named[2]]
  const bare = s.match(/^(?:([A-Za-z][A-Za-z' ]{1,40}):\s*)?(https?:\/\/([^/\s]+)\S*)$/)
  if (!bare) return
  const [, said, to, host] = bare
  const site = host.replace(/^www\./, "")
  const label = said && !/^(?:official page|website|link|source)$/i.test(said.trim()) ? said.trim() : /rocketlab(corp|usa)\.com$/.test(site) ? "Rocket Lab’s page" : /wikipedia\.org$/.test(site) ? "Wikipedia" : site
  return [label, to]
}

export function createLocations(pages: Page[], site: Site) {
  const isItem = (p: Page) => p.src.startsWith(FOLDER) && /^[^/]+\.md$/.test(p.src.slice(FOLDER.length))
  const all = pages.filter(isItem).sort((a, b) => titleOf(a).localeCompare(titleOf(b), "en", { numeric: true }))
  const byName = new Map(pages.map((p) => [nameOf(p).toLowerCase(), p]))
  function titleOf(p: Page) {
    return String(p.data.title ?? nameOf(p)).trim()
  }
  const kindOf = (p: Page) => KINDS.find(([k]) => k.toLowerCase() === String(p.data.site_type ?? "").trim().toLowerCase()) ?? KINDS[2]
  const planned = (p: Page) => /planned|being built|construction/i.test(String(p.data.status ?? ""))
  const coords = (p: Page): [number, number] | undefined => {
    const m = String(p.data.coordinates ?? "").match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
    return m ? [+m[1], +m[2]] : undefined
  }
  const xy = (p: Page) => {
    const c = coords(p)
    return c ? { x: mapX(c[1]), y: mapY(c[0]) } : undefined
  }
  for (const p of all) if (!coords(p)) console.warn(`WARNING: "${p.src}" has no coordinates (write them as "latitude, longitude"), so it is not on the map`)
  const a = (p: Page, html: string, cls = "") => `<a class="internal${cls ? ` ${cls}` : ""}" href="${esc(site.url(p.dest))}">${html}</a>`

  // ---------- launches from a place ----------
  const flownFrom = (p: Page, pad = "") =>
    site.launches.filter((l) => {
      const v = String(l.p.data.location ?? "")
      return l.flown && target(v).toLowerCase() === nameOf(p).toLowerCase() && (!pad || new RegExp(`#${pad.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:\\||\\]\\])`, "i").test(v))
    })

  // ---------- reading a page as it was written ----------
  const rowsOf = (table: string[]) =>
    table
      .slice(2)
      .map((r) => r.replace(/\\\|/g, "\u0000").split("|").slice(1, -1).map((c) => c.replace(/\u0000/g, "\\|").trim()))
      .filter((c) => c.length >= 2 && c[0])
  function cutTable(text: string) {
    const lines = text.split("\n")
    const at = lines.findIndex((l) => TWO_COLUMNS.test(l.trim()))
    if (at < 1) return { before: text, table: [] as string[], after: "" }
    let end = at
    while (lines[end + 1]?.trim().startsWith("|")) end++
    return { before: lines.slice(0, at - 1).join("\n"), table: lines.slice(at - 1, end + 1), after: lines.slice(end + 1).join("\n") }
  }
  function links(text: string): [string, [string, string][]] {
    const lines = text.split("\n")
    const found = lines.map(linkLine)
    return [lines.filter((_, i) => !found[i]).join("\n"), found.filter((s): s is [string, string] => !!s)]
  }
  function read(p: Page) {
    const body = p.body.replace(/^\s*\[\[Home\|🏠\]\].*$/m, "")
    const parts = body.split(/^(?=##\s)/m)
    const start = parts[0].startsWith("## ") ? "" : parts.shift()!
    const sections = parts.map((s) => {
      const m = s.match(/^##\s+(.*)\n?([\s\S]*)$/)!
      return { name: m[1].replace(EMOJI, "").replace(/\*\*/g, "").trim(), text: m[2].trim() }
    })
    const chosen = String(p.data.picture ?? "").match(/([^[\]|]+\.(?:png|jpe?g|webp|avif|gif))/i)?.[1]
    // the picture for the list is the one named in `picture`, or the first one in the text before the sections
    return { intro: start.trim(), sections, picture: chosen ?? start.match(PICTURE)?.[1] }
  }
  const factsOf = (p: Page) => {
    const s = read(p).sections.find((x) => FACTS.test(x.name))
    return s ? rowsOf(cutTable(s.text).table) : []
  }
  const keyFacts = (p: Page) => {
    const rows = factsOf(p)
    return list(p.data.key_facts)
      .map(String)
      .map((k) => [k, rows.find(([n]) => plain(n).toLowerCase() === k.toLowerCase())?.[1]] as const)
      .filter((r): r is readonly [string, string] => !!r[1] && !/^unknown$/i.test(plain(r[1])))
  }
  const describe = (p: Page) => plain(p.data.headline ?? read(p).intro.split(/\n\s*\n/).find((t) => t.trim() && !/^[!>|#<]/.test(t.trim())) ?? "")
  const placeOf = (p: Page) => String(p.data.place ?? "").trim()
  const underTitle = (p: Page) => [`${kindOf(p)[2]}${placeOf(p) ? ` in ${placeOf(p)}` : ""}`, planned(p) ? String(p.data.status) : ""].filter(Boolean).join(". ")

  // ---------- parts of a page ----------
  const buttons = (xs: [string, string][]) => {
    const seen = new Set<string>()
    const own = xs.filter(([, to]) => !seen.has(to.toLowerCase()) && seen.add(to.toLowerCase()))
    return own.length ? `<div class="doc-links">${own.map(([label, to]) => `<a data-no-popover="true" href="${esc(to)}">${esc(label)}</a>`).join("")}</div>` : ""
  }
  const tile = (name: string, value: string, under = "", cls = "") =>
    `<div class="tile-num${cls ? ` ${cls}` : ""}"><div class="top"><span>${name}</span></div><div class="num">${value}</div>${under ? `<div class="was">${under}</div>` : ""}</div>`
  const tiles = (ts: string[]) => {
    const on = ts.filter(Boolean)
    return on.length ? `<div class="tiles o-tiles hw-tiles n${Math.min(on.length, 4)}">${on.join("")}</div>` : ""
  }
  /** A dot for every other place in view, and a ring for this one. */
  const dots = (view: Box, me?: Page) =>
    all
      .filter((q) => q !== me)
      .map((q) => xy(q))
      .filter((c): c is { x: number; y: number } => !!c && c.x > view.x && c.x < view.x + view.w && c.y > view.y && c.y < view.y + view.h)
      .map((c) => `<circle class="other" cx="${n3(c.x)}" cy="${n3(c.y)}" r="${n3(view.w / 110)}"/>`)
      .join("")
  /** Where one place is: the region around it, and the whole world in a corner. */
  function locator(p: Page) {
    const c = xy(p)
    if (!c) return ""
    const view = around(c.x, c.y, 42, 30)
    const r = view.w / 42
    const world = WORLD
    return `<figure class="loc-where k-${kindOf(p)[3]}${planned(p) ? " planned" : ""}" role="img" aria-label="${esc(`Map showing ${titleOf(p)} in ${placeOf(p)}`)}"><svg viewBox="${viewBox(view)}" aria-hidden="true">${landIn(view)}${dots(view, p)}<circle class="halo" cx="${n3(c.x)}" cy="${n3(c.y)}" r="${n3(r * 2.6)}"/><circle class="pin" cx="${n3(c.x)}" cy="${n3(c.y)}" r="${n3(r * 0.95)}"/></svg><svg class="inset" viewBox="${viewBox(world)}" aria-hidden="true"><use href="${LAND}#land"/><rect class="frame" x="${n3(view.x)}" y="${n3(view.y)}" width="${view.w}" height="${view.h}"/><circle class="pin" cx="${n3(c.x)}" cy="${n3(c.y)}" r="14"/></svg><figcaption>${esc(placeOf(p))}</figcaption></figure>`
  }
  /** One "###" block: text beside its picture, as on hardware pages. */
  function block(p: Page, text: string, note = "") {
    const pictures: string[] = []
    const rest = text
      .split("\n")
      .filter((l) => !(PICTURE.test(l.trim()) && l.trim().replace(PICTURE, "") === "" && pictures.push(l.trim().match(PICTURE)![1])))
      .join("\n")
      .trim()
    const words = [note, rest ? site.clean(p, rest) : ""].filter(Boolean).join("\n\n")
    if (!pictures.length) return words
    return [
      `<div class="sat${words ? " pictured" : " pic-only"}">`,
      words ? `<div class="sat-text">\n\n${words}\n\n</div>` : "",
      `<div class="sat-pic">\n\n![[${pictures[0]}]]\n\n</div>`,
      ...pictures.slice(1).map((i) => `<div class="sat-more">\n\n![[${i}]]\n\n</div>`),
      `</div>`,
    ]
      .filter(Boolean)
      .join("\n\n")
  }
  /** What the launch pages know about a pad named in a heading, such as "Launch Pad A". */
  function padNote(p: Page, heading: string) {
    const flights = flownFrom(p, heading)
    if (!flights.length) return ""
    const last = flights.at(-1)!
    return `<p class="loc-pad"><b>${many(flights.length, "launch", "launches")}</b> so far. The latest was ${a(last.p, esc(last.name))} in ${longWhen(last.date.slice(0, 7))}.</p>`
  }
  function section(p: Page, s: { name: string; text: string }) {
    if (FACTS.test(s.name)) {
      const { before, table, after } = cutTable(s.text)
      const shown = table.filter((r, i) => i < 2 || !/\|\s*unknown\s*\|\s*$/i.test(r))
      const missing = rowsOf(table).filter(([, v]) => /^unknown$/i.test(plain(v))).map(([k]) => plain(k).toLowerCase())
      return [
        `## ${s.name}`,
        before.trim() && site.clean(p, before.trim()),
        shown.length > 2 ? `<div class="sat hw-specs"><div class="sat-specs">\n\n${site.clean(p, shown.join("\n"))}\n\n</div></div>` : "",
        missing.length ? `<p class="loc-missing">Rocket Lab has not published: ${esc(missing.join(", "))}.</p>` : "",
        after.trim() && site.clean(p, after.trim()),
      ]
        .filter(Boolean)
        .join("\n\n")
    }
    if (/^history$/i.test(s.name)) {
      const steps = [...s.text.matchAll(/^- (\d{4}(?:-\d\d(?:-\d\d)?)?): (.*)$/gm)]
      const rest = s.text.replace(/^- \d{4}(?:-\d\d(?:-\d\d)?)?: .*\n?/gm, "").trim()
      return [`## ${s.name}`, steps.length ? `<ol class="loc-history">${steps.map((m) => `<li><time>${when(m[1])}</time><div>\n\n${site.clean(p, m[2])}\n\n</div></li>`).join("")}</ol>` : "", rest ? block(p, rest) : ""].filter(Boolean).join("\n\n")
    }
    const parts = s.text.split(/^(?=###\s)/m)
    const head = parts[0].startsWith("### ") ? "" : parts.shift()!
    const body = [
      head.trim() ? block(p, head.trim()) : "",
      ...parts.map((b) => {
        const cut = b.search(/\n|$/)
        const heading = b.slice(4, cut).replace(EMOJI, "").trim()
        return `${b.slice(0, cut)}\n\n${block(p, b.slice(cut).trim(), padNote(p, heading))}`
      }),
    ].filter((x) => x.trim())
    return body.length ? `## ${s.name}\n\n${body.join("\n\n")}\n` : ""
  }
  /** Every launch from a place, newest first, as patches. */
  function patches(flights: Launch[]) {
    if (!flights.length) return ""
    const one = (l: Launch) =>
      `<li>${a(l.p, `<img loading="lazy" alt="" src="/assets/patches/${l.no}.webp"><b>${esc(l.name)}</b>`)}<span>${month(l.date)}</span>${l.ok ? "" : "<em>Failed</em>"}</li>`
    const newest = flights.toReversed()
    return `## Launches from here\n\n<ul class="o-patches">${newest.slice(0, PATCHES).map(one).join("")}</ul>${newest.length > PATCHES ? `<details class="o-more"><summary>Show all ${newest.length} launches</summary><ul class="o-patches">${newest.slice(PATCHES).map(one).join("")}</ul></details>` : ""}\n`
  }

  // ---------- cards, on the list and at the end of a page ----------
  /** A small map of the region around a place, for a card without a picture. */
  const miniMap = (p: Page) => {
    const c = xy(p)
    if (!c) return `<i class="hw-none" aria-hidden="true">${esc(titleOf(p).slice(0, 1))}</i>`
    const view = around(c.x, c.y, 56, 42)
    return `<svg class="loc-mini k-${kindOf(p)[3]}${planned(p) ? " planned" : ""}" viewBox="${viewBox(view)}" aria-hidden="true">${landIn(view)}<circle class="halo" cx="${n3(c.x)}" cy="${n3(c.y)}" r="4.4"/><circle class="pin" cx="${n3(c.x)}" cy="${n3(c.y)}" r="1.7"/></svg>`
  }
  const cardOf = (p: Page, small = false) => {
    const picture = read(p).picture
    const pic = picture ? site.thumb(p, picture) : ""
    const flights = flownFrom(p).length
    const facts = [flights ? many(flights, "launch", "launches") : "", ...keyFacts(p).slice(0, 1).map(([k, v]) => `${plain(k)}: ${plain(v).split(/\.\s|\s\(/)[0]}`)].filter(Boolean).slice(0, 1)
    const about = describe(p)
    const words = [titleOf(p), nameOf(p), about, placeOf(p), p.data.country, kindOf(p)[1], target(p.data.subsidiary)].join(" ").toLowerCase()
    return `<li data-words="${esc(words)}" data-loc="${esc(slugOf(nameOf(p)))}">${a(p, `${pic ? `<img loading="lazy" alt="" src="${esc(pic)}">` : miniMap(p)}<span><b>${esc(titleOf(p))}</b><em>${esc(placeOf(p))}${planned(p) ? ` · ${esc(String(p.data.status))}` : ""}</em>${about && !small ? `<span>${esc(about)}</span>` : ""}${facts.length ? `<small>${esc(facts[0])}</small>` : ""}</span>`)}</li>`
  }
  /** Other places close by, or else the rest of the same kind, so a reader can move across without going back. */
  function others(p: Page) {
    const me = coords(p)
    const near = me ? all.filter((q) => q !== p && coords(q) && km(me, coords(q)!) < NEARBY_KM) : []
    const same = all.filter((q) => q !== p && kindOf(q) === kindOf(p) && !near.includes(q))
    const row = (title: string, xs: Page[]) => (xs.length ? `## ${title}\n\n<ul class="hw-cards loc-cards small">${xs.map((x) => cardOf(x, true)).join("")}</ul>` : "")
    const out = [row("Nearby", near), same.length <= 6 ? row(`More ${kindOf(p)[1].toLowerCase()}`, same) : ""].filter(Boolean)
    return out.length ? `<div class="hw-more">\n\n${out.join("\n\n")}\n\n<p class="loc-all">\n\n[[Locations|All locations on the map]]\n\n</p></div>` : ""
  }

  // ---------- one page ----------
  function item(p: Page, data: Record<string, any>) {
    const { intro, sections } = read(p)
    const [text, top] = links(intro)
    const first = p.data.headline ? String(p.data.headline) : ""
    data.title = titleOf(p)
    data.description ??= plain(first) || `${underTitle(p)}.`
    data.cssclasses = [...list(data.cssclasses), "hardware", "org", "location"]
    const flights = flownFrom(p)
    const won = flights.filter((l) => l.ok).length
    const owner = target(p.data.subsidiary) ? byName.get(target(p.data.subsidiary).toLowerCase()) : undefined
    const opened = ymd(p.data.opened)
    const facts = tiles([
      flights.length ? tile("Launches from here", count(flights.length), `${count(won)} successful`, "main") : "",
      flights.length ? tile("First launch", month(flights[0].date), a(flights[0].p, esc(flights[0].name))) : "",
      flights.length > 1 ? tile("Latest launch", month(flights.at(-1)!.date), a(flights.at(-1)!.p, esc(flights.at(-1)!.name))) : "",
      ...keyFacts(p)
        .filter(([k]) => !(flights.length && /^(?:opened|first launch)$/i.test(k)))
        .slice(0, flights.length ? 1 : SHOWN_FACTS)
        .map(([k, v]) => {
          const value = plain(v).replace(/<br>/gi, " ")
          const [big, ...rest] = value.split(/\.\s+|,\s+(?=[a-z])|\s+\((?=[^)]*\)$)/)
          return tile(esc(plain(k)), esc(big.replace(/\.$/, "")), esc(rest.join(". ").replace(/\)$/, "")), big.length > 14 ? "spec long" : "spec")
        }),
      owner ? tile("Came with", a(owner, esc(String(owner.data.name ?? nameOf(owner)))), ymd(owner.data.acquired) ? `Bought by Rocket Lab in ${ymd(owner.data.acquired).slice(0, 4)}` : "A Rocket Lab company") : !flights.length && opened && !keyFacts(p).some(([k]) => /opened|since|ground broken/i.test(k)) ? tile("Rocket Lab here since", when(opened)) : "",
    ])
    const parts = sections.filter((s) => !DRAWN.test(s.name)).map((s) => section(p, s))
    const at = String(p.data.address ?? "").trim()
    return [
      `<div class="filed-by"><p>${esc(underTitle(p))}</p></div>`,
      `<div class="o-top hw-top loc-top">${locator(p)}<div>${first ? `<p class="lede">${esc(plain(first))}</p>` : ""}${at ? `<p class="loc-address">${esc(at)}</p>` : ""}${buttons(top)}</div></div>`,
      facts,
      text.trim() ? `## About\n\n${block(p, text.trim())}\n` : "",
      // history and sources come after the launches, which say more about a launch site than its paperwork
      ...parts.filter((s) => !/^## (?:History|Sources|Media)\b/.test(s)),
      patches(flights),
      ...parts.filter((s) => /^## (?:History|Media)\b/.test(s)),
      ...parts.filter((s) => /^## Sources\b/.test(s)),
      others(p),
    ]
      .filter(Boolean)
      .join("\n\n")
  }

  // ---------- the list: a map, then every place by kind ----------
  function locationList() {
    const world = WORLD
    const placed = all.filter((p) => xy(p))
    const flown = all.reduce((s, p) => s + flownFrom(p).length, 0)
    const countries = [...new Set(all.map((p) => String(p.data.country ?? "").trim()).filter(Boolean))]
    const pads = (ok: boolean) => all.filter((p) => planned(p) !== ok).reduce((s, p) => s + (+p.data.launch_pads || 0), 0)
    const later = all.filter(planned)
    const top = tiles([
      tile("Locations", count(all.length), later.length ? `${many(later.length, "is", "are")} planned` : "Launch sites, test sites, factories and offices", "main"),
      tile("Countries", count(countries.length), esc(countries.join(", "))),
      tile("Launch pads", count(pads(true)), pads(false) ? `${count(pads(false))} more planned` : ""),
      tile("Launches so far", `<a href="/launches">${count(flown)}</a>`, "From all sites"),
    ])
    const info = (p: Page, i: number) => {
      const picture = read(p).picture
      const pic = picture ? site.thumb(p, picture) : ""
      const flights = flownFrom(p).length
      const facts = [...(flights ? [["Launches from here", count(flights)] as const] : []), ...keyFacts(p).map(([k, v]) => [plain(k), plain(v).split(/\.\s/)[0]] as const)].slice(0, 3)
      return `<section class="loc-info k-${kindOf(p)[3]}" data-i="${i}" hidden>${pic ? `<img loading="lazy" alt="" src="${esc(pic)}">` : ""}<p class="loc-kind"><i></i>${esc(kindOf(p)[2])}${planned(p) ? ` · ${esc(String(p.data.status))}` : ""}</p><h3>${esc(titleOf(p))}</h3><p class="loc-place">${esc(placeOf(p))}</p><p>${esc(describe(p))}</p>${facts.length ? `<dl>${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}<p class="loc-go">${a(p, "Open the page")}</p></section>`
    }
    const pin = (p: Page, i: number) => {
      const c = xy(p)!
      return `<a data-no-popover="true" data-router-ignore="true" class="loc-pin k-${kindOf(p)[3]}${planned(p) ? " planned" : ""}" href="${esc(site.url(p.dest))}" data-i="${i}" data-x="${n3(c.x)}" data-y="${n3(c.y)}" data-kind="${kindOf(p)[3]}" data-country="${esc(String(p.data.country ?? ""))}" style="left:${(((c.x - world.x) / world.w) * 100).toFixed(2)}%;top:${(((c.y - world.y) / world.h) * 100).toFixed(2)}%" aria-label="${esc(`${titleOf(p)}, ${kindOf(p)[2].toLowerCase()} in ${placeOf(p)}`)}"><i></i><span>${esc(titleOf(p))}</span></a>`
    }
    /** The parts of the world a reader can jump to: [name, west, north, east, south]. */
    const regions: [string, number, number, number, number][] = [
      ["North America", -162, 62, -66, 24],
      ["New Zealand", 171.5, -34.2, 179.8, -42],
      ["Europe", -8, 58, 28, 41],
    ]
    const jump = `<div class="loc-jump" role="group" aria-label="Go to"><button type="button" data-view="" aria-pressed="true">World</button>${regions
      .map(([name, w, n, e, s]) => `<button type="button" data-view="${n3(mapX(w))},${n3(mapY(n))},${n3(mapX(e) - mapX(w))},${n3(mapY(s) - mapY(n))}" aria-pressed="false">${name}</button>`)
      .join("")}</div>`
    const lod = Object.keys(FRAMES.detail).map((name) => `<use class="lod ${FRAMES.detail[name].w > 30 ? "lod-a" : "lod-b"}" href="${LAND}#${name}"/>`).join("")
    const chips = `<div class="f-chips" role="group" aria-label="Show"><button type="button" data-kind="" aria-pressed="true">Everything <small>${all.length}</small></button>${KINDS.map(([, name, , id]) => [name, id, all.filter((p) => kindOf(p)[3] === id).length] as const)
      .filter(([, , n]) => n)
      .map(([name, id, n]) => `<button type="button" data-kind="${id}" aria-pressed="false"><i class="k-${id}"></i>${name} <small>${n}</small></button>`)
      .join("")}</div>`
    const map = `<div class="loc-dash" data-world="${viewBox(world)}">
<div class="loc-map">${jump}<div class="loc-stage"><svg class="loc-svg" viewBox="${viewBox(world)}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="${LAND}#land"/><use href="${LAND}#borders"/>${lod}</svg><div class="loc-pins">${placed.map((p) => pin(p, all.indexOf(p))).join("")}</div><div class="loc-zoom"><button type="button" data-zoom="in" aria-label="Zoom in">+</button><button type="button" data-zoom="out" aria-label="Zoom out">−</button></div></div></div>
<div class="loc-panel" aria-live="polite"><div class="loc-hint"><h3>Pick a place</h3><p>Choose a pin to see what Rocket Lab does there. A number means several places are close together: choose it to move in.</p><h4>By country</h4><ul>${countries
      .map((c) => [c, all.filter((p) => String(p.data.country ?? "").trim() === c).length] as const)
      .sort((x, y) => y[1] - x[1])
      .map(([c, n]) => `<li><button type="button" class="loc-one" data-country="${esc(c)}"><span>${esc(c)}</span><small>${n}</small></button></li>`)
      .join("")}</ul><p class="loc-note">Pins are placed by town or published address, to within about a kilometre.</p></div><div class="loc-group" hidden></div>${all.map(info).join("")}</div>
</div>`
    const search = `<div class="f-pick"><label class="find">Find<input type="search" data-by="words" placeholder="A name, a town or a country" autocomplete="off"></label><p class="f-count" aria-live="polite"><span>${many(all.length, "location")}</span><button type="button" class="f-clear" hidden>Clear filters</button></p></div>`
    const sections = KINDS.map(([, name, , id]) => {
      const xs = all.filter((p) => kindOf(p)[3] === id)
      return xs.length ? `<section class="hw-band" id="${slugOf(name)}" data-kind="${id}"><h2>${esc(name)} <small>${xs.length}</small></h2><ul class="hw-cards loc-cards">${xs.map((p) => cardOf(p)).join("")}</ul></section>` : ""
    }).join("")
    return `<p class="lede">Where Rocket Lab launches from, tests and builds: every site it has named, on one map.</p>\n\n<div class="loc-tiles">${top}</div>\n\n<div class="hw-list loc-list">${chips}${map}${search}${sections}<p class="a-none" hidden>Nothing matches. Try fewer words, or clear the filters.</p></div>\n`
  }

  return {
    applies: (p: Page) => p.src === LIST || isItem(p),
    isItem,
    build: (p: Page, data: Record<string, any>) => (p.src === LIST ? ((data.cssclasses = [...list(data.cssclasses), "location"]), locationList()) : item(p, data)),
    /** Every picture shown small on a card or beside the map: [page, picture]. */
    pictures: () => all.map((p) => [p, read(p).picture] as const).filter((x): x is readonly [Page, string] => !!x[1]),
    /** What a launch page says about its launch site: the town and the time zone, from the site's own page. */
    placeFor: (name: string) => {
      const p = byName.get(name.toLowerCase())
      return p && isItem(p) ? { place: placeOf(p), zone: String(p.data.timezone ?? "") } : undefined
    },
  }
}

/** Runs in the reader's browser: the map on the Locations list, and the buttons and search box under it. Without it, the pins are links and everything is shown. */
export const locationsScript = `document.addEventListener("nav", () => {
  for (const box of document.querySelectorAll(".loc-list")) {
    const dash = box.querySelector(".loc-dash")
    const stage = dash.querySelector(".loc-stage")
    const svg = dash.querySelector(".loc-svg")
    const pins = [...dash.querySelectorAll(".loc-pin")]
    const layer = dash.querySelector(".loc-pins")
    const panel = dash.querySelector(".loc-panel")
    const hint = panel.querySelector(".loc-hint")
    const group = panel.querySelector(".loc-group")
    const infos = [...panel.querySelectorAll(".loc-info")]
    const jumps = [...box.querySelectorAll(".loc-jump button")]
    const chips = [...box.querySelectorAll(".f-chips button")]
    const words = box.querySelector("input[data-by=words]")
    const shown = box.querySelector(".f-count span")
    const clear = box.querySelector(".f-clear")
    const none = box.querySelector(".a-none")
    const [wx, wy, ww, wh] = dash.dataset.world.split(" ").map(Number)
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const MIN = 1.4
    let kind = ""
    let chosen = -1
    let view = { x: wx, y: wy, w: ww, h: wh }
    let clusters = []
    let timer = 0

    // the part of the map in view always has the shape of the box it is drawn in
    const shape = () => stage.clientHeight / stage.clientWidth
    const fit = (b, pad = 1) => {
      const k = shape()
      let w = Math.max(b.w * pad, (b.h * pad) / k, pad > 1 ? 14 : MIN)
      w = Math.min(w, ww)
      const h = w * k
      let x = b.x + b.w / 2 - w / 2
      let y = b.y + b.h / 2 - h / 2
      x = Math.min(Math.max(x, wx), wx + ww - w)
      y = h >= wh ? wy + wh / 2 - h / 2 : Math.min(Math.max(y, wy), wy + wh - h)
      return { x, y, w, h }
    }
    const on = (p) => !p.hidden
    const draw = () => {
      svg.setAttribute("viewBox", view.x + " " + view.y + " " + view.w + " " + view.h)
      svg.classList.toggle("z-near", view.w < 420)
      svg.classList.toggle("z-close", view.w < 60)
      const W = stage.clientWidth, H = stage.clientHeight
      const at = pins.map((p) => ({ p, x: ((p.dataset.x - view.x) / view.w) * W, y: ((p.dataset.y - view.y) / view.h) * H }))
      for (const c of clusters) c.el.remove()
      clusters = []
      const free = at.filter((q) => on(q.p) && q.x > -20 && q.x < W + 20 && q.y > -20 && q.y < H + 20)
      const taken = new Set()
      let alone = 0
      for (const q of free) {
        if (taken.has(q)) continue
        const near = free.filter((r) => !taken.has(r) && Math.hypot(r.x - q.x, r.y - q.y) < 30)
        near.forEach((r) => taken.add(r))
        if (near.length === 1) { q.one = true; alone++; continue }
        const el = document.createElement("button")
        el.type = "button"
        el.className = "loc-cluster"
        el.textContent = near.length
        el.setAttribute("aria-label", near.length + " places close together: " + near.map((r) => r.p.querySelector("span").textContent).join(", "))
        el.style.left = near.reduce((s, r) => s + r.x, 0) / near.length + "px"
        el.style.top = near.reduce((s, r) => s + r.y, 0) / near.length + "px"
        const members = near.map((r) => r.p)
        if (members.some((p) => +p.dataset.i === chosen)) el.classList.add("on")
        el.addEventListener("click", () => open(members))
        layer.append(el)
        clusters.push({ el, members })
      }
      for (const q of at) {
        q.p.style.left = q.x + "px"
        q.p.style.top = q.y + "px"
        q.p.classList.toggle("in-group", !q.one)
        q.p.classList.toggle("left", q.x > W - 170)
      }
      layer.classList.toggle("named", alone <= 12 && view.w < 520)
      // a name is shown only where it covers no pin, no number and no other name
      const used = [...dash.querySelectorAll(".loc-jump button, .loc-zoom button"), ...clusters.map((c) => c.el), ...pins.filter((p) => on(p) && !p.classList.contains("in-group")).map((p) => p.firstElementChild)].map((el) => el.getBoundingClientRect())
      const edge = stage.getBoundingClientRect()
      for (const q of at) {
        const tag = q.p.lastElementChild
        q.p.classList.remove("unnamed")
        if (!q.one || !on(q.p) || !layer.classList.contains("named")) continue
        const r = tag.getBoundingClientRect()
        const mine = q.p.firstElementChild.getBoundingClientRect()
        const hit = (o) => o.left < r.right + 2 && r.left < o.right + 2 && o.top < r.bottom + 2 && r.top < o.bottom + 2
        if (r.right > edge.right - 4 || r.left < edge.left + 4 || used.some((o) => !(o.left === mine.left && o.top === mine.top) && hit(o))) q.p.classList.add("unnamed")
        else used.push(r)
      }
      const whole = view.w > ww * 0.98
      stage.classList.toggle("moved", !whole)
      for (const j of jumps) if (!j.dataset.view) j.setAttribute("aria-pressed", String(whole))
    }
    const go = (to, done) => {
      cancelAnimationFrame(timer)
      const from = view
      if (calm) { view = to; draw(); done && done(); return }
      const t0 = performance.now()
      // moving in a straight line through the logarithm of the width looks like one steady zoom
      const step = (t) => {
        const k = Math.min((t - t0) / 520, 1)
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
        const w = Math.exp(Math.log(from.w) + (Math.log(to.w) - Math.log(from.w)) * e)
        const s = from.w === to.w ? e : (from.w - w) / (from.w - to.w)
        view = { x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s, w, h: w * shape() }
        draw()
        if (k < 1) timer = requestAnimationFrame(step)
        else { view = to; draw(); done && done() }
      }
      timer = requestAnimationFrame(step)
    }
    const show = (i) => {
      chosen = i
      hint.hidden = i >= 0 || !group.hidden
      for (const s of infos) s.hidden = +s.dataset.i !== i
      for (const p of pins) p.classList.toggle("on", +p.dataset.i === i)
      for (const c of clusters) c.el.classList.toggle("on", c.members.some((p) => +p.dataset.i === i))
    }
    const unpress = () => { for (const j of jumps) j.setAttribute("aria-pressed", "false") }
    const pick = (p, move) => {
      if (move) unpress()
      group.hidden = true
      show(+p.dataset.i)
      if (move) go(fit({ x: +p.dataset.x - 9, y: +p.dataset.y - 6, w: 18, h: 12 }))
    }
    // several places under one number: move in, and name them beside the map
    const open = (members) => {
      const xs = members.map((p) => +p.dataset.x), ys = members.map((p) => +p.dataset.y)
      const b = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
      show(-1)
      unpress()
      group.hidden = false
      hint.hidden = true
      group.innerHTML = "<h3>" + members.length + " places here</h3><ul></ul>"
      for (const p of members) {
        const li = document.createElement("li")
        const btn = document.createElement("button")
        btn.type = "button"
        btn.className = p.className.replace("loc-pin", "loc-one").replace("in-group", "")
        btn.innerHTML = "<i></i>" + p.querySelector("span").innerHTML
        btn.addEventListener("click", () => pick(p, false))
        li.append(btn)
        group.querySelector("ul").append(li)
      }
      const tight = Math.max(b.w, b.h / shape())
      go(tight * 2.4 < MIN ? fit({ x: b.x + b.w / 2 - MIN / 2, y: b.y + b.h / 2 - (MIN * shape()) / 2, w: MIN, h: MIN * shape() }) : fit({ x: b.x - b.w * 0.7, y: b.y - b.h * 0.7, w: b.w * 2.4, h: b.h * 2.4 }))
    }
    for (const p of pins) p.addEventListener("click", (e) => { e.preventDefault(); pick(p, view.w > 200) })
    for (const c of hint.querySelectorAll("[data-country]")) c.addEventListener("click", () => {
      const there = pins.filter((p) => on(p) && p.dataset.country === c.dataset.country)
      if (!there.length) return
      unpress()
      const xs = there.map((p) => +p.dataset.x), ys = there.map((p) => +p.dataset.y)
      go(fit({ x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }, 1.5))
    })
    for (const j of jumps) j.addEventListener("click", () => {
      for (const o of jumps) o.setAttribute("aria-pressed", String(o === j))
      const v = j.dataset.view.split(",").map(Number)
      go(j.dataset.view ? fit({ x: v[0], y: v[1], w: v[2], h: v[3] }) : fit({ x: wx, y: wy, w: ww, h: wh }))
    })
    const zoom = (f, cx, cy) => {
      const w = Math.min(Math.max(view.w * f, MIN), ww)
      const k = w / view.w
      const px = cx === undefined ? 0.5 : cx, py = cy === undefined ? 0.5 : cy
      return fit({ x: view.x + view.w * px * (1 - k), y: view.y + view.h * py * (1 - k), w, h: w * shape() })
    }
    for (const z of dash.querySelectorAll(".loc-zoom button")) z.addEventListener("click", () => { unpress(); go(zoom(z.dataset.zoom === "in" ? 0.4 : 2.5)) })
    // drag to move, pinch or Ctrl and the wheel to zoom. A plain wheel still scrolls the page.
    const held = new Map()
    let last = null, span = 0, dragged = false
    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button, a")) return
      held.set(e.pointerId, e)
      last = { x: e.clientX, y: e.clientY }
      dragged = false
      if (held.size === 2) { const [p, q] = [...held.values()]; span = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY) }
    })
    stage.addEventListener("pointermove", (e) => {
      if (!held.has(e.pointerId)) return
      held.set(e.pointerId, e)
      const box = stage.getBoundingClientRect()
      if (held.size === 2) {
        const [p, q] = [...held.values()]
        const now = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY)
        if (span && now) { cancelAnimationFrame(timer); view = zoom(span / now, ((p.clientX + q.clientX) / 2 - box.left) / box.width, ((p.clientY + q.clientY) / 2 - box.top) / box.height); draw() }
        span = now
        return
      }
      if (view.w > ww * 0.98) return
      const dx = e.clientX - last.x, dy = e.clientY - last.y
      if (!dragged && Math.hypot(dx, dy) < 4) return
      if (!dragged) { dragged = true; unpress(); stage.setPointerCapture(e.pointerId); stage.classList.add("dragging") }
      last = { x: e.clientX, y: e.clientY }
      cancelAnimationFrame(timer)
      view = fit({ x: view.x - (dx / box.width) * view.w, y: view.y - (dy / box.height) * view.h, w: view.w, h: view.h })
      draw()
    })
    const drop = (e) => { held.delete(e.pointerId); span = 0; stage.classList.remove("dragging") }
    stage.addEventListener("pointerup", drop)
    stage.addEventListener("pointercancel", drop)
    stage.addEventListener("wheel", (e) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      unpress()
      const box = stage.getBoundingClientRect()
      cancelAnimationFrame(timer)
      view = zoom(Math.exp(e.deltaY * 0.01), (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height)
      draw()
    }, { passive: false })
    stage.addEventListener("dblclick", (e) => {
      if (e.target.closest("button, a")) return
      const box = stage.getBoundingClientRect()
      go(zoom(0.4, (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height))
    })

    // the buttons and the search box filter the pins and the cards together
    const run = () => {
      const want = words.value.trim().toLowerCase().split(/\\s+/).filter(Boolean)
      let n = 0
      const kept = new Set()
      for (const band of box.querySelectorAll(".hw-band")) {
        let inBand = 0
        for (const li of band.querySelectorAll(":scope > ul > li")) {
          const ok = (!kind || band.dataset.kind === kind) && want.every((w) => li.dataset.words.includes(w))
          li.hidden = !ok
          if (ok) { inBand++; n++; kept.add(li.querySelector("a").getAttribute("href")) }
        }
        band.hidden = !inBand
        band.querySelector("h2 small").textContent = inBand
      }
      for (const p of pins) p.hidden = !kept.has(p.getAttribute("href"))
      if (chosen >= 0 && pins.find((p) => +p.dataset.i === chosen && p.hidden)) show(-1)
      group.hidden = true
      hint.hidden = chosen >= 0
      shown.textContent = n + (n === 1 ? " location" : " locations")
      none.hidden = n > 0
      clear.hidden = !kind && !want.length
      draw()
    }
    for (const chip of chips) chip.addEventListener("click", () => {
      kind = chip.dataset.kind
      for (const c of chips) c.setAttribute("aria-pressed", String(c === chip))
      run()
    })
    words.addEventListener("input", run)
    clear.addEventListener("click", () => { kind = ""; words.value = ""; for (const c of chips) c.setAttribute("aria-pressed", String(!c.dataset.kind)); run() })
    // the map keeps its place when the box it is drawn in changes size
    const watch = new ResizeObserver(() => { cancelAnimationFrame(timer); view = fit(view); draw() })
    watch.observe(stage)
    window.addCleanup && window.addCleanup(() => watch.disconnect())
    dash.classList.add("live")
    view = fit(view)
    draw()
  }
})`
