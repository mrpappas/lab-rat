/**
 * The Satellite tracker page (`Satellite Tracker.md`): a globe that shows where Rocket Lab's satellites are right now.
 *
 * Nothing on it is typed. The satellites come from the rest of the archive:
 *   - the Iridium constellation, which Rocket Lab owns (shown first);
 *   - every object with a "Track on N2YO" link in the "Where it is now" table of a launch page: what Electron put in orbit;
 *   - the same from the mission pages: spacecraft Rocket Lab built or supplied that flew on other rockets;
 *   - the launch sites: the location pages named "Launch Complex", with their coordinates.
 * So a new launch appears here once its page has its table, and a satellite leaves once its row says "Re-entered".
 *
 * Where each one is comes from its orbital elements (scripts/orbits/elements.json, written by automation/elements.mjs
 * and refreshed once a day by .github/workflows/orbit-elements.yml on the release "orbit-elements"). The reader's browser
 * works the positions out itself, many times a second (scripts/orbits/client.ts), so the page asks no outside service.
 *
 * In the vault the note stays a plain note.
 */
import { buildSync } from "esbuild"
import fs from "node:fs"
import path from "node:path"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Launch = { p: Page; no: string; name: string; date: string; flown: boolean; customer: string }
type Site = { url: (dest: string) => string; launches: Launch[] }
type Elements = { fetched: string; source: string; iridium: Record<string, any>[]; others: Record<string, any>[] }

const NOTE = "Satellite Tracker.md"
const here = path.resolve("scripts/orbits")
/** The elements kept fresh by the Action. The copy in the repo is used when this can't be downloaded, or is older. */
const RELEASE = "https://github.com/mrpappas/lab-rat/releases/download/orbit-elements/elements.json"
/** Elements older than this many days get a line in the build log. */
const STALE_DAYS = 21

/** The four groups, in the order of their buttons: [id, name on the button, what it is]. Each has its own shape and color (palette.scss). */
const GROUPS = [
  ["iridium", "Iridium", "The Iridium constellation, owned by Rocket Lab"],
  ["launched", "Launched by Rocket Lab", "Satellites that Electron put in orbit"],
  ["other", "Other missions", "Spacecraft Rocket Lab built or supplied, launched on other rockets"],
  ["kick", "Kick stages", "Electron kick stages still in orbit"],
] as const
type Group = (typeof GROUPS)[number][0]
type Sat = { id: string; name: string; cospar: string; group: Group; from: string; url: string; no?: string; date?: string; customer?: string; e?: Record<string, any> }

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const plain = (s: string) => s.replace(/\[\[([^\]]+)\]\]/g, (_, l) => l.split("|").pop()!.split("#")[0]).replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*/g, "").trim()
const n = (x: number) => x.toLocaleString("en-US")
const day = (d: string) => {
  const t = new Date(d.slice(0, 10) + "T00:00:00Z")
  return isNaN(+t) ? "" : t.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
}

/** The rows of a page's "Where it is now" table: [object, catalog number, live position]. */
function rowsOf(body: string): string[][] {
  const section = body.match(/^## Where it is now\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/m)?.[1] ?? ""
  return section
    .split("\n")
    .filter((l) => l.trim().startsWith("|"))
    .slice(2)
    .map((l) => l.replace(/\\\|/g, "\u0000").split("|").slice(1, -1).map((c) => c.replace(/\u0000/g, "|").trim()))
    .filter((c) => c.length >= 3)
}

async function loadElements(): Promise<Elements> {
  const kept: Elements = JSON.parse(fs.readFileSync(path.join(here, "elements.json"), "utf8"))
  if (process.env.ORBIT_ELEMENTS === "off") return kept
  try {
    const res = await fetch(process.env.ORBIT_ELEMENTS_URL || RELEASE, { signal: AbortSignal.timeout(20_000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const fresh: Elements = await res.json()
    if (Array.isArray(fresh.iridium) && fresh.iridium.length >= 60 && Array.isArray(fresh.others) && fresh.fetched > kept.fetched) return fresh
  } catch (e) {
    console.warn("could not download newer orbital elements, so the copy in the repo is used:", String(e).slice(0, 100))
  }
  return kept
}

export async function createTracker(pages: Page[], site: Site) {
  const note = pages.find((p) => p.src === NOTE)
  const elements = await loadElements()
  const byId = new Map(elements.others.map((o) => [String(o.NORAD_CAT_ID), o]))
  const age = (Date.now() - +new Date(elements.fetched)) / 864e5
  if (age > STALE_DAYS) console.warn(`WARNING: the orbital elements for the Satellite tracker are ${Math.round(age)} days old. Run "node .site/automation/elements.mjs", or check the Action "Orbit elements".`)

  // ---------- what Electron put in orbit, from the launch pages ----------
  const sats: Sat[] = []
  const seen = new Set<string>()
  const tally = { launches: 0, catalogued: 0, down: 0, hidden: 0 }
  const without: string[] = []
  const add = (row: string[], s: Omit<Sat, "id" | "name" | "cospar" | "group">, kickIsOwn = true) => {
    const m = row[1].match(/^(\d{5,6}) \(([^)]+)\)/)
    if (!m || !/n2yo\.com/.test(row[2]) || seen.has(m[1])) return false
    seen.add(m[1])
    const kick = /kick stage/i.test(row[0])
    const e = byId.get(m[1])
    if (!e) without.push(`${plain(row[0])} (${m[1]})`)
    else sats.push({ ...s, id: m[1], name: kick ? `Kick stage, ${s.from}` : plain(row[0]), cospar: m[2], group: kick && kickIsOwn ? "kick" : s.no ? "launched" : "other", e })
    return true
  }
  for (const l of site.launches.filter((l) => l.flown)) {
    const rows = rowsOf(l.p.body)
    if (rows.length) tally.launches++
    for (const row of rows) {
      const many = +(row[0].match(/\((\d+) satellites\)/)?.[1] ?? 1)
      const kick = /kick stage/i.test(row[0])
      if (!kick) tally.catalogued += many
      if (add(row, { from: l.name, url: site.url(l.p.dest), no: l.no, date: l.date.slice(0, 10), customer: l.customer })) continue
      if (kick) continue
      if (/re-entered/i.test(row[2])) tally.down += many
      else tally.hidden += many // classified, or beyond Earth orbit: no public orbit data
    }
  }
  // ---------- spacecraft on other rockets, from the mission pages ----------
  for (const p of pages.filter((p) => p.src.startsWith("Missions/")).sort((a, b) => a.src.localeCompare(b.src)))
    for (const row of rowsOf(p.body)) add(row, { from: String(p.data.title ?? path.basename(p.src, ".md")).trim(), url: site.url(p.dest) })
  if (without.length) console.warn(`Satellite tracker: no orbital elements yet for ${without.join(", ")}. They are left off. Run automation/elements.mjs, or check whether they have re-entered (automation/orbits.mjs --check).`)

  // ---------- Iridium ----------
  const iridiumPage = pages.find((p) => p.src === "Organization/Subsidiaries/Iridium.md")
  const iridium: Sat[] = elements.iridium
    .map((e) => ({ id: String(e.NORAD_CAT_ID), name: String(e.OBJECT_NAME).replace(/^IRIDIUM\b/, "Iridium"), cospar: String(e.OBJECT_ID), group: "iridium" as Group, from: "Iridium", url: iridiumPage ? site.url(iridiumPage.dest) : "", e }))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))
  const all = [...iridium, ...sats.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.name.localeCompare(b.name, "en", { numeric: true }))]
  const count = (g: Group) => all.filter((s) => s.group === g).length

  // ---------- launch sites ----------
  const sites = pages
    .filter((p) => /^Locations\/Launch Complex [^/]+\.md$/.test(p.src))
    .map((p) => {
      const c = String(p.data.coordinates ?? "").match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
      const name = path.basename(p.src, ".md")
      return c && { name, short: name.replace(/^Launch Complex /, "LC-"), lat: +c[1], lon: +c[2], place: String(p.data.place ?? ""), planned: /planned/i.test(String(p.data.status ?? "")), url: site.url(p.dest) }
    })
    .filter((s): s is NonNullable<typeof s> => !!s)
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))

  // ---------- the page ----------
  const item = (s: Sat) =>
    `<li data-id="${s.id}" data-g="${s.group}"><button type="button"><i class="tk-${s.group}"></i><b>${esc(s.name)}</b><span>${esc(s.group === "iridium" ? "Iridium constellation" : s.date ? `${s.from}, ${day(s.date)}` : s.from)}</span></button></li>`
  function build(p: Page, data: Record<string, any>) {
    data.title = "Satellite tracker"
    data.description = "A live globe of the Iridium constellation and every satellite Rocket Lab has launched that is still in orbit."
    data.cssclasses = [...(Array.isArray(data.cssclasses) ? data.cssclasses : []), "tracker"]
    const lede = String(p.data.headline ?? "").trim() || "Where Rocket Lab's satellites are right now."
    const chips = GROUPS.filter(([g]) => count(g)).map(([g, name, what]) => `<button type="button" data-g="${g}" aria-pressed="${g === "iridium"}" title="${esc(what)}"><i class="tk-${g}"></i>${esc(name)}<small>${count(g)}</small></button>`).join("")
    const siteLinks = sites.map((s) => `<a class="internal" href="${esc(s.url)}">${esc(s.short)}</a>${s.planned ? " (planned)" : ""}`).join(", ")
    const fetched = day(elements.fetched)
    return `<div class="trk">
<p class="trk-lede">${esc(lede)}</p>
<div class="f-chips trk-show" role="group" aria-label="Satellites to show">${chips}</div>
<div class="trk-dash">
<div class="trk-stage"><canvas aria-label="A globe with the satellites at their positions right now"></canvas><p class="trk-wait">The live globe opens on the page itself, and needs JavaScript. Every satellite is in the list.</p><p class="trk-clock" aria-live="off"><b></b><span></span></p><div class="trk-zoom"><button type="button" data-zoom="out" aria-label="Zoom out">−</button><button type="button" data-zoom="in" aria-label="Zoom in">+</button></div></div>
<div class="trk-panel">
<div class="trk-info" aria-live="polite"><p class="trk-hint">Pick a satellite on the globe or in the list to see where it is.</p></div>
<label class="trk-find">Find a satellite<input type="search" id="trk-words" placeholder="Name, launch or number" autocomplete="off"></label>
<p class="trk-count"><span>${all.length}</span> shown</p>
<ul class="trk-list">${all.map(item).join("")}</ul>
</div>
</div>
<div class="trk-tools">
<div class="f-chips" role="group" aria-label="Also draw"><button type="button" data-opt="cover" aria-pressed="false" title="The patch of ground each Iridium satellite can reach">Iridium coverage</button><button type="button" data-opt="names" aria-pressed="false">Names</button></div>
<div class="f-chips trk-time" role="group" aria-label="Speed of time"><button type="button" data-warp="1" aria-pressed="true">Live</button><button type="button" data-warp="60" aria-pressed="false">1 minute a second</button><button type="button" data-warp="600" aria-pressed="false">10 minutes a second</button></div>
</div>
<p class="trk-key">Drag the globe to turn it. A circle is an Iridium satellite, a diamond a satellite launched by Rocket Lab, a square a spacecraft from another mission, a small ring a kick stage, and a pin a launch site (${siteLinks}).</p>
<h2 id="what-is-shown">What is shown</h2>
<p>${[
      `All ${count("iridium")} satellites of the <a class="internal" href="${esc(iridiumPage ? site.url(iridiumPage.dest) : "")}">Iridium</a> constellation, spares included.`,
      `${n(tally.catalogued)} satellites have been catalogued from ${tally.launches} Electron launches: ${count("launched")} are still in orbit and shown here, ${n(tally.down)} have re-entered${tally.hidden ? `, and ${tally.hidden} have no public orbit data (classified payloads, and spacecraft that left Earth orbit)` : ""}.`,
      count("kick") ? `${count("kick")} kick stages are still in orbit.` : "",
      count("other") ? `${count("other")} more spacecraft come from the mission pages: built or supplied by Rocket Lab and launched on other rockets.` : "",
    ].filter(Boolean).join(" ")}</p>
<p class="f-fresh">Positions are worked out in your browser from each satellite's orbital elements (SGP4), so they are estimates: usually within a few kilometres, less exact for a satellite that is manoeuvring or about to re-enter. Elements: <a href="https://celestrak.org">CelesTrak</a>, downloaded ${fetched}. Which satellites, and their catalog numbers: the launch and mission pages, from <a href="https://planet4589.org/space/gcat/">GCAT</a> (Jonathan McDowell). Coastlines: Natural Earth.</p>
</div>
`
  }

  /** Writes what the page downloads when it is opened: the satellites with their elements, the coastlines and the program that draws the globe. */
  function write(dir: string) {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, "tracker.json"), JSON.stringify({ fetched: elements.fetched, sats: all, sites }))
    fs.copyFileSync(path.join(here, "land.json"), path.join(dir, "land.json"))
    buildSync({ entryPoints: [path.join(here, "client.ts")], outfile: path.join(dir, "tracker.js"), bundle: true, minify: true, format: "iife", target: "es2020", logLevel: "warning" })
    console.log(`Satellite tracker: ${all.length} satellites (${GROUPS.map(([g, name]) => `${count(g)} ${name}`).join(", ")}), ${sites.length} launch sites, elements from ${elements.fetched.slice(0, 10)}`)
  }

  return { applies: (p: Page) => p === note, build, write }
}

/** Runs in the reader's browser, on every page: on the tracker page it fetches the program that draws the globe. Other pages download nothing. */
export const trackerScript = `document.addEventListener("nav", () => {
  const box = document.querySelector("article .trk")
  if (!box) return
  const start = () => { const stop = window.rklbTracker?.(box); if (stop) window.addCleanup(stop) }
  if (window.rklbTracker) return start()
  const s = Object.assign(document.createElement("script"), { src: "/assets/orbits/tracker.js", onload: start })
  document.head.append(s)
})`
