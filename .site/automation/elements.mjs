/**
 * Downloads the orbital elements the Satellite tracker page needs. Not part of the build.
 *
 *   node .site/automation/elements.mjs             writes .site/scripts/orbits/elements.json
 *   node .site/automation/elements.mjs out.json    writes it somewhere else (the Action does this)
 *
 * "Orbital elements" are the few numbers that describe an orbit on one day. From them the reader's browser
 * works out where each satellite is at any moment (scripts/orbits/client.ts), so the page moves in real time
 * without asking anyone. The numbers go stale slowly: a week old is fine, a month old is not.
 *
 * Which satellites: the Iridium constellation (CelesTrak's group "iridium-NEXT"), and every object with a
 * "Track on N2YO" link in a "Where it is now" table on a launch or mission page. So a satellite appears on the
 * tracker once its launch page has its table, and leaves once its row says "Re-entered".
 *
 * Source: CelesTrak (https://celestrak.org), which republishes the U.S. Space Force's public catalog. It asks
 * programs not to download the same data more than once every two hours: .github/workflows/orbit-elements.yml
 * runs this once a day, with a pause between requests.
 */
import fs from "node:fs"
import path from "node:path"
import { get, sleep } from "./lib.mjs"

const vault = path.resolve(import.meta.dirname, "../..")
const out = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, "../scripts/orbits/elements.json"))
const GP = "https://celestrak.org/NORAD/elements/gp.php"
/** The numbers the browser needs to work out a position. The rest of CelesTrak's record is left out to keep the file small. */
const KEEP = ["OBJECT_NAME", "OBJECT_ID", "EPOCH", "MEAN_MOTION", "ECCENTRICITY", "INCLINATION", "RA_OF_ASC_NODE", "ARG_OF_PERICENTER", "MEAN_ANOMALY", "NORAD_CAT_ID", "BSTAR", "MEAN_MOTION_DOT", "MEAN_MOTION_DDOT"]
const slim = (o) => Object.fromEntries(KEEP.map((k) => [k, o[k]]))
const ask = async (query) => {
  const text = await (await get(`${GP}?${query}&FORMAT=json`)).text()
  // CelesTrak answers "No GP data found" in plain words when it has nothing
  return text.trim().startsWith("[") ? JSON.parse(text) : []
}

// every catalog number that a page links to a tracker, with the launch it came from ("2026-065")
const wanted = new Map()
for (const dir of ["Launch/Launches", "Missions"])
  for (const f of fs.readdirSync(path.join(vault, dir)).filter((f) => f.endsWith(".md")))
    for (const [, number, launch] of fs.readFileSync(path.join(vault, dir, f), "utf8").matchAll(/\| *(\d{5,6}) \((\d{4}-\d{3})[A-Z]+\) *\| *\[Track on N2YO\]/g)) wanted.set(number, launch)

const iridium = (await ask("GROUP=iridium-NEXT")).map(slim)
if (iridium.length < 60) throw new Error(`CelesTrak listed only ${iridium.length} Iridium satellites, so nothing was written.`)

const others = []
const launches = [...new Set(wanted.values())].sort()
for (const launch of launches) {
  await sleep(1500)
  for (const o of await ask(`INTDES=${launch}`)) if (wanted.has(String(o.NORAD_CAT_ID))) others.push(slim(o))
}
const found = new Set(others.map((o) => String(o.NORAD_CAT_ID)))
const missing = [...wanted.keys()].filter((n) => !found.has(n))
if (others.length < wanted.size * 0.8) throw new Error(`CelesTrak gave only ${others.length} of ${wanted.size} satellites, so nothing was written.`)

fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify({ fetched: new Date().toISOString(), source: "CelesTrak", iridium, others }) + "\n")
console.log(`${iridium.length} Iridium satellites and ${others.length} of ${wanted.size} others, from ${launches.length + 1} requests.`)
if (missing.length) console.log(`CelesTrak has no elements for: ${missing.join(", ")}. They may have re-entered: run "node .site/automation/orbits.mjs --check".`)
