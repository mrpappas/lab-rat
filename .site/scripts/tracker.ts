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
/** `ops` and `plane` are for Iridium only: whether it is at the mission altitude, and which of the six orbital planes it is in. */
type Sat = { id: string; name: string; cospar: string; group: Group; from: string; url: string; no?: string; date?: string; customer?: string; ops?: boolean; plane?: number; e?: Record<string, any> }
/**
 * Where the ground stations on the Iridium page are drawn: [latitude, longitude] of the town, to two decimals.
 * Iridium does not publish the sites' coordinates, and the tracker's page says so. "Svalbard" is placed at Longyearbyen.
 */
const TOWNS: Record<string, [number, number]> = {
  "Tempe, Arizona": [33.43, -111.94],
  "Chandler, Arizona": [33.31, -111.84],
  "Fairbanks, Alaska": [64.84, -147.72],
  "Svalbard, Norway": [78.22, 15.63],
  "Punta Arenas, Chile": [-53.16, -70.91],
  "Izhevsk, Russia": [56.85, 53.21],
}
/** Orbits a day at Iridium's mission altitude of about 780 km. A satellite within 0.03 of it is counted as "at mission altitude". */
const MISSION_ORBITS = 14.3422

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const plain = (s: string) => s.replace(/\[\[([^\]]+)\]\]/g, (_, l) => l.split("|").pop()!.split("#")[0]).replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*/g, "").trim()
const n = (x: number) => x.toLocaleString("en-US")
const day = (d: string) => {
  const t = new Date(d.slice(0, 10) + "T00:00:00Z")
  return isNaN(+t) ? "" : t.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
}

/** How long something stayed in orbit: "23 days", "7 months" or "5.6 years". */
const lasted = (from: string, to: string) => {
  const days = Math.round((+new Date(to) - +new Date(from)) / 864e5)
  return days < 60 ? `${days} ${days === 1 ? "day" : "days"}` : days < 365 ? `${Math.round(days / 30.44)} months` : `${(days / 365.25).toFixed(1)} years`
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
  // spacecraft that left Earth orbit (CAPSTONE, ESCAPADE): they can't be on the globe, so the page lists them with the tracker their own page gives
  const far: { id: string; name: string; from: string; url: string; where: string }[] = []
  const addFar = (row: string[], from: string, url: string) => {
    const id = row[1].match(/^(\d{5,6}) /)?.[1]
    if (!id || far.some((f) => f.id === id) || !/eyes\.nasa\.gov|beyond Earth orbit|left Earth orbit/i.test(row[2])) return
    const link = row[2].match(/\[([^\]]+)\]\((https?:[^)\s]+)\)/)
    far.push({ id, name: plain(row[0]), from, url, where: link ? `<a href="${esc(link[2])}">${esc(link[1])}</a>` : esc(plain(row[2]).replace(/^No public tracker[:.]\s*(\w)/i, (_, c) => `No public tracker: ${c.toLowerCase()}`).replace(/\.$/, "")) })
  }
  // what has come back down: every row that says "Re-entered", with the launch it flew on
  const down: { name: string; many: number; from: string; url: string; launched: string; on: string; by: boolean }[] = []
  let kicksDown = 0
  for (const l of site.launches.filter((l) => l.flown)) {
    const rows = rowsOf(l.p.body)
    if (rows.length) tally.launches++
    for (const row of rows) {
      addFar(row, l.name, site.url(l.p.dest))
      const many = +(row[0].match(/\((\d+) satellites\)/)?.[1] ?? 1)
      const kick = /kick stage/i.test(row[0])
      if (!kick) tally.catalogued += many
      if (add(row, { from: l.name, url: site.url(l.p.dest), no: l.no, date: l.date.slice(0, 10), customer: l.customer })) continue
      const back = row[2].match(/re-entered (by )?(\d{4}-\d\d-\d\d)/i)
      if (kick) {
        if (back) kicksDown++
        continue
      }
      if (back) down.push({ name: plain(row[0]), many, from: l.name, url: site.url(l.p.dest), launched: l.date.slice(0, 10), on: back[2], by: !!back[1] })
      if (/re-entered/i.test(row[2])) tally.down += many
      else tally.hidden += many // classified, or beyond Earth orbit: no public orbit data
    }
  }
  // ---------- spacecraft on other rockets, from the mission pages ----------
  for (const p of pages.filter((p) => p.src.startsWith("Missions/")).sort((a, b) => a.src.localeCompare(b.src)))
    for (const row of rowsOf(p.body)) {
      const from = String(p.data.title ?? path.basename(p.src, ".md")).trim()
      add(row, { from, url: site.url(p.dest) })
      addFar(row, from, site.url(p.dest))
    }
  if (without.length) console.warn(`Satellite tracker: no orbital elements yet for ${without.join(", ")}. They are left off. Run automation/elements.mjs, or check whether they have re-entered (automation/orbits.mjs --check).`)

  // ---------- Iridium ----------
  const iridiumPage = pages.find((p) => p.src === "Organization/Subsidiaries/Iridium.md")
  // Which are at the mission altitude, and which plane each is in. Rocket Lab does not publish which satellites are spares,
  // so the page only says what the orbit shows: at the mission altitude, or off it.
  const atAltitude = (e: Record<string, any>) => Math.abs(+e.MEAN_MOTION - MISSION_ORBITS) < 0.03
  const node = (e: Record<string, any>) => +e.RA_OF_ASC_NODE // where the orbit crosses the equator, in degrees: the same for a whole plane
  const shell = elements.iridium.filter(atAltitude).sort((a, b) => node(a) - node(b))
  let start = 0
  let widest = 0
  shell.forEach((e, i) => {
    const gap = (node(e) - node(shell[(i + shell.length - 1) % shell.length]) + 360) % 360
    if (gap > widest) [widest, start] = [gap, i]
  })
  const planes: number[] = [] // the node of the first satellite of each plane
  const planeOf = new Map<string, number>()
  ;[...shell.slice(start), ...shell.slice(0, start)].forEach((e, i, row) => {
    if (!i || (node(e) - node(row[i - 1]) + 360) % 360 > 10) planes.push(node(e))
    planeOf.set(String(e.NORAD_CAT_ID), planes.length)
  })
  const nearestPlane = (e: Record<string, any>) => planes.reduce((best, c, i) => (Math.abs(((node(e) - c + 540) % 360) - 180) < Math.abs(((node(e) - planes[best - 1] + 540) % 360) - 180) ? i + 1 : best), 1)
  const iridium: Sat[] = elements.iridium
    .map((e) => ({ id: String(e.NORAD_CAT_ID), name: String(e.OBJECT_NAME).replace(/^IRIDIUM\b/, "Iridium"), cospar: String(e.OBJECT_ID), group: "iridium" as Group, from: "Iridium", url: iridiumPage ? site.url(iridiumPage.dest) : "", ops: atAltitude(e), plane: planeOf.get(String(e.NORAD_CAT_ID)) ?? (planes.length ? nearestPlane(e) : undefined), e }))
    .sort((a, b) => (a.plane ?? 0) - (b.plane ?? 0) || a.name.localeCompare(b.name, "en", { numeric: true }))
  const inService = iridium.filter((s) => s.ops).length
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

  // ---------- Iridium's ground stations ----------
  // The list is the "Ground segment" table of the Iridium page: every row that is a gateway or a teleport.
  // Iridium publishes no coordinates, so each is placed at its town (TOWNS). A new row without a town there is named in the build log.
  const groundTable = iridiumPage?.body.match(/^### Ground segment\s*\n([\s\S]*?)(?=^#{2,3} |(?![\s\S]))/m)?.[1] ?? ""
  const ground: { name: string; short: string; lat: number; lon: number; role: string; url: string; planned: false; ground: true }[] = []
  for (const line of groundTable.split("\n").filter((l) => l.trim().startsWith("|")).slice(2)) {
    const [name, role] = line.split("|").slice(1, -1).map((c) => plain(c))
    if (!name || !/gateway|teleport/i.test(role ?? "") || ground.some((g) => g.name === name)) continue
    const at = TOWNS[name]
    if (!at) console.warn(`Satellite tracker: the ground station "${name}" on the Iridium page has no place in TOWNS (scripts/tracker.ts), so it is left off the globe.`)
    else ground.push({ name, short: name.split(",")[0], lat: at[0], lon: at[1], role, url: iridiumPage ? `${site.url(iridiumPage.dest)}#ground-segment` : "", planned: false, ground: true })
  }

  // ---------- the page ----------
  const item = (s: Sat) =>
    `<li data-id="${s.id}" data-g="${s.group}"${s.ops === false ? ' class="off"' : ""}><button type="button"><i class="tk-${s.ops === false ? "spare" : s.group}"></i><b>${esc(s.name)}</b><span>${esc(s.group === "iridium" ? `${s.plane ? `Plane ${s.plane}` : "Iridium"}${s.ops ? "" : ", off mission altitude"}` : s.date ? `${s.from}, ${day(s.date)}` : s.from)}</span></button></li>`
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
<div class="trk-stage"><canvas aria-label="A globe with the satellites at their positions right now"></canvas><p class="trk-wait">The live globe opens on the page itself, and needs JavaScript. Every satellite is in the list.</p><dl class="trk-stats"><div><dt>Shown</dt><dd data-s="shown"></dd></div><div><dt>Iridium at mission altitude</dt><dd>${inService} of ${iridium.length}</dd></div><div><dt>Planes</dt><dd>${planes.length}</dd></div><div><dt>UTC</dt><dd data-s="utc"></dd></div><div><dt>Clock</dt><dd class="trk-mode" data-s="mode">Live</dd></div></dl><div class="trk-zoom"><button type="button" data-zoom="out" aria-label="Zoom out">−</button><button type="button" data-zoom="in" aria-label="Zoom in">+</button></div></div>
<div class="trk-panel">
<h4>Target</h4>
<div class="trk-info" aria-live="polite"><p class="trk-hint">Pick a satellite on the globe or in the list to see where it is.</p></div>
<label class="trk-find">Find a satellite<input type="search" id="trk-words" placeholder="Name, launch or number" autocomplete="off"></label>
<p class="trk-count"><span>${all.length}</span> shown</p>
<ul class="trk-list">${all.map(item).join("")}</ul>
</div>
</div>
<div class="trk-tools">
<div class="f-chips" role="group" aria-label="Also draw"><button type="button" data-opt="cover" aria-pressed="false" title="The patch of ground each Iridium satellite can reach">Iridium coverage</button><button type="button" data-opt="planes" aria-pressed="true" title="The six rings the Iridium satellites travel along">Iridium planes</button>${ground.length ? `<button type="button" data-opt="ground" aria-pressed="false" title="Iridium's gateways and teleports, with a line to each satellite above their horizon">Ground links</button>` : ""}<button type="button" data-opt="names" aria-pressed="false">Names</button><button type="button" data-opt="spin" aria-pressed="false">Rotate</button></div>
<div class="f-chips trk-time" role="group" aria-label="Speed of time"><button type="button" data-warp="1" aria-pressed="true">Live</button><button type="button" data-warp="60" aria-pressed="false">1 minute a second</button><button type="button" data-warp="600" aria-pressed="false">10 minutes a second</button></div>
</div>
<p class="trk-key">Drag the globe to turn it. A circle is an Iridium satellite at its mission altitude, a hollow square an Iridium satellite off it, a diamond a satellite launched by Rocket Lab, a square a spacecraft from another mission, a small ring a kick stage, and a pin a launch site (${siteLinks}). The dashed line divides day from night.${ground.length ? ' With "Ground links" on, a triangle is an Iridium ground station, joined to every Iridium satellite it can see.' : ""}</p>
<h2 id="what-is-shown">What is shown</h2>
${[
      `All ${count("iridium")} satellites of the <a class="internal" href="${esc(iridiumPage ? site.url(iridiumPage.dest) : "")}">Iridium</a> constellation. ${inService} are at the mission altitude of about 780 km, in ${planes.length} planes. The other ${iridium.length - inService} are off it: spares kept in a lower orbit, or satellites being moved. Which is which is worked out from each orbit, not published by Rocket Lab.`,
      `${n(tally.catalogued)} satellites have been catalogued from ${tally.launches} Electron launches: ${count("launched")} are still in orbit and shown here, ${n(tally.down)} have re-entered (listed below)${tally.hidden ? `, and ${tally.hidden} have no public orbit data (classified payloads, and spacecraft that left Earth orbit, listed below)` : ""}.`,
      count("kick") ? `${count("kick")} kick stages are still in orbit.` : "",
      ground.length ? `"Ground links" adds the ${ground.length} gateways and teleports that <a class="internal" href="${esc(ground[0].url)}">Iridium's annual report lists</a> (${ground.map((g) => esc(g.short)).join(", ")}), each drawn at its town because their coordinates are not published. A line joins a station to every Iridium satellite at mission altitude that is more than 8° above its horizon. Which satellite a station is working with at a given moment is not published, so the lines show what is in view, not live traffic. The U.S. government's own gateway is not in that list and is not shown.` : "",
      count("other") ? `${count("other")} more spacecraft come from the mission pages: built or supplied by Rocket Lab and launched on other rockets.` : "",
    ].filter(Boolean).map((line) => `<p>${line}</p>`).join("\n")}
${far.length ? `<h2 id="beyond-earth-orbit">Beyond Earth orbit</h2>
<p>These spacecraft have left Earth orbit, so they can't be on the globe. Where one has a public tracker, it is linked.</p>
<div class="trk-far">${far.map((f) => `<div><b>${esc(f.name)}</b><span><a class="internal" href="${esc(f.url)}">${esc(f.from)}</a></span><span>${f.where}</span></div>`).join("")}</div>` : ""}
${down.length ? `<h2 id="re-entered">Re-entered</h2>
<p>${n(down.reduce((k, d) => k + d.many, 0))} satellites launched by Rocket Lab have since come back down into the atmosphere${kicksDown ? `, and ${kicksDown} kick stages` : ""}. Newest first, with how long each stayed up.</p>
<details class="trk-down"><summary>Show the list</summary><div class="trk-far">${down
      .sort((a, b) => b.on.localeCompare(a.on))
      .map((d) => `<div><b>${esc(d.name)}</b><span><a class="internal" href="${esc(d.url)}">${esc(d.from)}</a>, launched ${day(d.launched)}</span><span>${d.by ? "All re-entered by" : "Re-entered"} ${day(d.on)}, after ${lasted(d.launched, d.on)}</span></div>`)
      .join("")}</div></details>` : ""}
<p class="f-fresh">Positions are worked out in your browser from each satellite's orbital elements (SGP4), so they are estimates: usually within a few kilometres, less exact for a satellite that is manoeuvring or about to re-enter. Elements: <a href="https://celestrak.org">CelesTrak</a>, downloaded ${fetched}. Which satellites, and their catalog numbers: the launch and mission pages, from <a href="https://planet4589.org/space/gcat/">GCAT</a> (Jonathan McDowell). Coastlines: Natural Earth.</p>
</div>
`
  }

  /** Writes what the page downloads when it is opened: the satellites with their elements, the coastlines and the program that draws the globe. */
  function write(dir: string) {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, "tracker.json"), JSON.stringify({ fetched: elements.fetched, sats: all, sites, ground }))
    fs.copyFileSync(path.join(here, "land.json"), path.join(dir, "land.json"))
    buildSync({ entryPoints: [path.join(here, "client.ts")], outfile: path.join(dir, "tracker.js"), bundle: true, minify: true, format: "iife", target: "es2020", logLevel: "warning" })
    console.log(`Satellite tracker: ${all.length} satellites (${GROUPS.map(([g, name]) => `${count(g)} ${name}`).join(", ")}; ${inService} Iridium at mission altitude in ${planes.length} planes), ${sites.length} launch sites, ${ground.length} Iridium ground stations, elements from ${elements.fetched.slice(0, 10)}`)
  }

  /**
   * On every other page: beside each "Track on N2YO" link of a satellite that is on the globe, a link that opens the tracker
   * with that satellite chosen (`/satellite-tracker#sat-68408`; a "?" in a link is lost when Quartz rewrites it, so the number is after a "#"). It covers launch pages, mission pages and any page that
   * gets such a link later, so nothing is typed in the vault.
   */
  const onGlobe = new Set(all.map((s) => s.id))
  const address = note ? site.url(note.dest) : ""
  const go = (id: string) => `<a class="internal trk-go" data-no-popover="true" href="${address}#sat-${id}">See it on the globe</a> · `
  function link(body: string) {
    if (!address) return body
    return body
      .replace(/<a\b[^>]*href="https?:\/\/www\.n2yo\.com\/\?s=(\d+)"[^>]*>/g, (a, id) => (onGlobe.has(id) && !a.includes("data-roster") ? go(id) + a : a)) // the roster on the Iridium page links the globe from each name already
      .replace(/\[[^\]\n]*\]\(https?:\/\/www\.n2yo\.com\/\?s=(\d+)\)/g, (a, id) => (onGlobe.has(id) ? go(id) + a : a))
  }

  /**
   * The roster on the Iridium page ("Every satellite"): each satellite under its orbital plane, with the launch that carried it,
   * its average altitude and links to see it. It is built from the same orbital elements as the globe, so nothing is typed.
   * The launches come from the table on the Iridium page: a row with a designator such as "2017-003" names that launch.
   */
  function fleet() {
    if (!iridium.length) return ""
    const launchOf = new Map<string, { name: string; date: string }>()
    for (const l of (iridiumPage?.body ?? "").split("\n")) {
      if (!l.trim().startsWith("|")) continue
      const cells = l.split("|").slice(1, -1).map((c) => plain(c))
      const tag = cells.find((c) => /^\d{4}-\d{3}$/.test(c))
      const date = cells.find((c) => /^\d{4}-\d\d-\d\d/.test(c))
      if (tag && cells[0]) launchOf.set(tag, { name: cells[0], date: date?.slice(0, 10) ?? "" })
    }
    // the average height above the equator, from the number of orbits a day
    const altitude = (e: Record<string, any>) => Math.round(Math.cbrt(398600.4418 / ((+e.MEAN_MOTION * 2 * Math.PI) / 86400) ** 2) - 6378.137)
    const row = (s: Sat) => {
      const from = launchOf.get(s.cospar.slice(0, 8))
      return `<li${s.ops ? "" : ' class="off"'}><i class="ir-${s.ops ? "on" : "off"}" aria-hidden="true"></i><b>${address ? `<a class="internal" data-no-popover="true" href="${address}#sat-${s.id}" title="See it on the globe">${esc(s.name)}</a>` : esc(s.name)}</b><span>${esc([from ? `${from.name}, ${from.date.slice(0, 4)}` : `Launched ${s.cospar.slice(0, 4)}`, s.e ? `${altitude(s.e)} km${s.ops ? "" : ", below mission altitude"}` : ""].filter(Boolean).join(" · "))}</span><a data-roster href="https://www.n2yo.com/?s=${s.id}" title="Track ${esc(s.name)} on N2YO">${s.id}</a></li>`
    }
    const groups = planes.map((_, i) => iridium.filter((s) => s.plane === i + 1))
    const off = iridium.length - inService
    return `<div class="ir-fleet">
<p>${inService} of the ${iridium.length} satellites are at the mission altitude of about 780 km, in ${planes.length} planes. ${off ? `The other ${off} are below it: spares, or satellites being moved. ` : ""}Which is which is worked out from each orbit, not published by Rocket Lab. A name opens the satellite on the <a class="internal" href="${address}">Satellite tracker</a>, and its catalog number opens N2YO.</p>
<div class="ir-planes">${groups
      .map((g, i) => `<section><h4>Plane ${i + 1} <small>${g.filter((s) => s.ops).length} at mission altitude${g.some((s) => !s.ops) ? `, ${g.filter((s) => !s.ops).length} below` : ""}</small></h4><ul>${g.map(row).join("")}</ul></section>`)
      .join("")}</div>
<p class="f-fresh">A filled dot is a satellite at mission altitude, a hollow square one below it. Altitude is the average for the orbit. Orbital elements: <a href="https://celestrak.org">CelesTrak</a>, downloaded ${day(elements.fetched)}.</p>
</div>`
  }

  return { applies: (p: Page) => p === note, build, write, link, fleet }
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
