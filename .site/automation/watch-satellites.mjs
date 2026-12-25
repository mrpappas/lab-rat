/**
 * The satellite watcher: tells the inbox when the catalog lists the satellites of a new launch, and when one comes down.
 *
 *   node .site/automation/watch-satellites.mjs . elements.json
 *
 * The first word is the top of the repository. The second is the file that elements.mjs has just written
 * (optional: without it only new satellites are looked for).
 *
 * It opens an issue with the labels "inbox" and "satellites":
 *   - "New satellites: launch 104 (...)" when a launch of the last 30 days has flown, its page has no "Where it is now"
 *     table yet, and the catalog now lists what it put in orbit. Until that table is written, the launch's satellites
 *     are not on the Satellite tracker.
 *   - "Re-entered: ... (59292)" when a page still links a live tracker for something the catalog says has come down.
 * It asks once for each. It uses no AI and changes no pages: the inbox agent does that, in a pull request
 * (.site/automation/agent.md and "Satellites are catalogued, or one comes down" in ripple-map.md).
 *
 * Source: CelesTrak's copy of the public satellite catalog (https://celestrak.org/satcat/). It is a source that can be
 * checked, not a tip. .github/workflows/orbit-elements.yml runs this once a day, after elements.mjs.
 * DRY_RUN=1 prints what it would open.
 */
import fs from "node:fs"
import path from "node:path"
import { askedBefore, get, openIssues, sleep } from "./lib.mjs"

const vault = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, "../.."))
const elementsFile = process.argv[3]
const SATCAT = "https://celestrak.org/satcat/records.php"
const LABEL = ["satellites", "The catalog lists new satellites, or one has come down", "5319e7"]
/** The catalog's names for Rocket Lab's launch sites: Mahia (Launch Complex 1) and Wallops (Launch Complex 2 and 3). */
const SITES = ["RLLB", "WLPIS"]
/** CelesTrak's list of new objects goes back this many days. Older launches are for the weekly check (orbits.mjs --check). */
const WINDOW_DAYS = 30
/** Objects are often catalogued first without a name or a kind. After this many days an issue is opened anyway. */
const NAMED_AFTER_DAYS = 10
const KINDS = { PAY: "payload", "R/B": "rocket stage", DEB: "debris", UNK: "not yet known" }

const read = (dir) =>
  fs
    .readdirSync(path.join(vault, dir))
    .filter((f) => f.endsWith(".md"))
    .map((f) => ({ file: `${dir}/${f}`, name: f.replace(/\.md$/, ""), text: fs.readFileSync(path.join(vault, dir, f), "utf8") }))
const prop = (text, name) => text.match(new RegExp(`^${name}: *"?(.*?)"?$`, "m"))?.[1] ?? ""
const days = (date) => (Date.now() - +new Date(date)) / 864e5
const launches = read("Launch/Launches")
const asked = await askedBefore(LABEL[0])
const issues = []

// ---------- new satellites ----------
const waiting = launches.filter((p) => /✅/.test(prop(p.text, "outcome")) && !/HASTE/.test(prop(p.text, "vehicle")) && !/^## Where it is now/m.test(p.text) && days(prop(p.text, "launch_date").slice(0, 10)) < WINDOW_DAYS)
if (!waiting.length) console.log("Every orbital launch of the last 30 days has its \"Where it is now\" table.")
else {
  const catalog = await (await get(`${SATCAT}?GROUP=last-30-days&FORMAT=json`)).json()
  for (const p of waiting) {
    const date = prop(p.text, "launch_date").slice(0, 10)
    const no = p.name.slice(0, 3)
    const title = `New satellites: launch ${no} (${p.name.replace(/^\d+ - /, "")})`
    const objects = catalog.filter((o) => o.LAUNCH_DATE === date && SITES.includes(o.LAUNCH_SITE))
    const named = objects.some((o) => o.OBJECT_TYPE === "PAY")
    if (!objects.length || (!named && days(date) < NAMED_AFTER_DAYS)) {
      console.log(`${p.name}: ${objects.length ? "catalogued, but no payload is named yet" : "not in the catalog yet"}.`)
      continue
    }
    if (asked.includes(title)) continue
    issues.push({
      title,
      body: [
        `The catalog now lists what launch ${no} put in orbit, and its page has no \`## Where it is now\` table yet. Until it has, these satellites are not on the [Satellite tracker](https://rklb.wiki/satellite-tracker).`,
        "",
        "| Catalog number | Designator | Name in the catalog | Kind | Orbit now |",
        "| --- | --- | --- | --- | --- |",
        ...objects.map((o) => `| ${o.NORAD_CAT_ID} | ${o.OBJECT_ID} | ${o.OBJECT_NAME} | ${KINDS[o.OBJECT_TYPE] ?? o.OBJECT_TYPE} | ${o.DECAY_DATE ? `re-entered ${o.DECAY_DATE}` : `${o.PERIGEE} x ${o.APOGEE} km, ${o.INCLINATION}°`} |`),
        "",
        `Page: \`${p.file}\`. Source: [CelesTrak's catalog for this launch](https://celestrak.org/satcat/table-satcat.php?INTDES=${objects[0].OBJECT_ID.replace(/[A-Z]+$/, "")}), read ${new Date().toISOString().slice(0, 10)}.`,
        "",
        `What to do: "Satellites are catalogued, or one comes down" in \`.site/automation/ripple-map.md\`. \`node .site/automation/orbits.mjs ${no}\` prints the rows.`,
      ].join("\n"),
    })
  }
}

// ---------- re-entries ----------
if (!elementsFile) console.log("No elements file was given, so re-entries were not looked for.")
else {
  const have = new Set(JSON.parse(fs.readFileSync(elementsFile, "utf8")).others.map((o) => String(o.NORAD_CAT_ID)))
  // every row that still links a live tracker: | name | 68408 (2026-065A) | [Track on N2YO](...) |
  const linked = []
  for (const p of [...launches, ...read("Missions")])
    for (const [, name, number] of p.text.matchAll(/^\| *(.*?) *\| *(\d{5,6}) \([^)]*\) *\| *\[Track on N2YO\]/gm)) if (!linked.some((l) => l.number === number)) linked.push({ name: name.replace(/\*\*|\[\[|\]\]/g, ""), number, file: p.file, page: p.name })
  const missing = linked.filter((l) => !have.has(l.number))
  for (const l of missing.slice(0, 10)) {
    await sleep(1500)
    const [o] = await (await get(`${SATCAT}?CATNR=${l.number}&FORMAT=json`)).json().catch(() => [])
    if (!o?.DECAY_DATE) {
      console.log(`${l.name} (${l.number}), on ${l.page}: no orbit data, but the catalog does not say it has come down. Left alone.`)
      continue
    }
    const title = `Re-entered: ${l.name} (${l.number})`
    if (asked.includes(title)) continue
    issues.push({
      title,
      body: [
        `The catalog says ${l.name} (${l.number}, ${o.OBJECT_ID}) came down on ${o.DECAY_DATE}, and \`${l.file}\` still links a live tracker for it.`,
        "",
        `Source: [CelesTrak's catalog](https://celestrak.org/satcat/table-satcat.php?CATNR=${l.number}), read ${new Date().toISOString().slice(0, 10)}.`,
        "",
        `What to do: "Satellites are catalogued, or one comes down" in \`.site/automation/ripple-map.md\`. Replace the link with \`Re-entered ${o.DECAY_DATE}\`.`,
      ].join("\n"),
    })
  }
  if (!missing.length) console.log(`All ${linked.length} satellites with a live tracker link still have orbit data.`)
}

await openIssues(issues, [LABEL])
