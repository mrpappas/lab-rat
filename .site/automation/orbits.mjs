/**
 * The orbit a launch reached, and where its satellites are now. Not part of the build: run it by hand.
 *
 *   node .site/automation/orbits.mjs 085        prints the "Achieved Orbit" row and the "Where it is now" table for launch 085
 *   node .site/automation/orbits.mjs --check    lists what has gone stale: satellites that have since re-entered,
 *                                               and flown launches that still lack the row or the table
 *
 * It only prints. Copy what fits into the launch page, and use the satellite names the page already uses.
 *
 * Source: GCAT, Jonathan McDowell's General Catalog of Artificial Space Objects (https://planet4589.org/space/gcat/),
 * free to use with credit (CC-BY). Its orbit for each object is the first one catalogued after deployment, which is
 * what "Achieved Orbit" means on the launch pages. CelesTrak (https://celestrak.org) is asked as a second source
 * for what is still in orbit.
 */
import fs from "node:fs"
import path from "node:path"
import { get, sleep } from "./lib.mjs"

const GCAT = "https://planet4589.org/space/gcat/tsv"
const vault = path.resolve(import.meta.dirname, "../..")
const folder = path.join(vault, "Launch/Launches")
/** Days after a launch before a missing orbit is worth a line: the catalog needs a week or two. */
const WAIT_DAYS = 14

const table = async (url) => {
  const [head, ...lines] = (await (await get(url)).text()).split("\n").filter((l) => l && !l.startsWith("# "))
  const names = head.replace(/^#/, "").split("\t").map((c) => c.trim())
  return lines.map((l) => Object.fromEntries(l.split("\t").map((c, i) => [names[i], c.trim()])))
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
/** "2026 Apr 16 0530?" -> "2026-04-16" */
const iso = (s) => {
  const [y, m, d] = s.split(/\s+/)
  return MONTHS.includes(m) ? `${y}-${String(MONTHS.indexOf(m) + 1).padStart(2, "0")}-${String(parseInt(d) || 1).padStart(2, "0")}` : ""
}
const pages = fs
  .readdirSync(folder)
  .filter((f) => /^\d+ - .*\.md$/.test(f))
  .map((f) => {
    const text = fs.readFileSync(path.join(folder, f), "utf8")
    const prop = (name) => text.match(new RegExp(`^${name}: *"?(.*?)"?$`, "m"))?.[1] ?? ""
    return { file: f, no: f.slice(0, 3), text, date: prop("launch_date").slice(0, 10), flown: /✅/.test(prop("outcome")), haste: /HASTE/.test(prop("vehicle")) }
  })

const launches = (await table(`${GCAT}/launch/launch.tsv`)).filter((l) => /Electron|Neutron/.test(l.LV_Type))
const objects = [...(await table(`${GCAT}/cat/satcat.tsv`)), ...(await table(`${GCAT}/cat/satcat100k.tsv`))]
const tagOf = (page) => launches.find((l) => iso(l.Launch_Date) === page.date)?.Launch_Tag
const of = (tag) => objects.filter((o) => o.Launch_Tag === tag)
/** R: re-entered. AR: re-entered attached to something else. D, L: brought down or landed. */
const gone = (o) => /^(A?R|D|L)\b/.test(o.Status) && o.DDate !== "-"
const kind = (o) => (o.Type.startsWith("P") ? "payload" : o.Type.startsWith("R3") ? "kick stage" : o.Type.startsWith("R") ? "rocket stage" : "other")

if (process.argv[2] === "--check") {
  for (const page of pages.filter((p) => p.flown && !p.haste)) {
    const days = (Date.now() - +new Date(page.date)) / 864e5
    if (days < WAIT_DAYS) continue
    if (!/Achieved? Orbits?/.test(page.text)) console.log(`${page.file}: no "Achieved Orbit" row yet`)
    if (!/^## Where it is now/m.test(page.text)) {
      console.log(`${page.file}: no "Where it is now" section yet`)
      continue
    }
    // a row that still has a live link, for an object the catalog says has come down
    const all = of(tagOf(page))
    for (const [, number] of page.text.matchAll(/^\|.*?\| *(\d{5,6}) \(.*\]\(https?:/gm)) {
      const o = all.find((x) => x.Satcat === number)
      if (o && gone(o)) console.log(`${page.file}: ${o.Name} (${number}) re-entered on ${iso(o.DDate)}. Replace its link with "Re-entered ${iso(o.DDate)}".`)
    }
  }
} else {
  const page = pages.find((p) => p.no === String(process.argv[2]).padStart(3, "0"))
  if (!page) throw new Error("Give a launch number, such as 085, or --check.")
  const tag = tagOf(page)
  if (!tag) throw new Error(`GCAT lists no Rocket Lab launch on ${page.date}.`)
  const all = of(tag)
  // the second source: what CelesTrak says is still in orbit
  await sleep(1000)
  const second = await (await get(`https://celestrak.org/satcat/records.php?INTDES=${tag}&FORMAT=json`)).json().catch(() => [])
  console.log(`${page.file}: launch ${tag} in the catalog, ${all.length} objects\n`)
  for (const o of all) {
    const c = second.find((x) => String(x.NORAD_CAT_ID) === o.Satcat)
    console.log(`  ${o.Satcat.padEnd(7)}${o.Piece.padEnd(11)}${kind(o).padEnd(13)}${o.Name} / ${o.PLName}\n${" ".repeat(18)}first orbit ${o.Perigee} x ${o.Apogee} km | ${o.Inc}° on ${iso(o.ODate)}. ${gone(o) ? `Down ${iso(o.DDate)}` : `Status ${o.Status}`}. CelesTrak: ${c ? `${c.OBJECT_NAME}, ${c.DECAY_DATE ? `decayed ${c.DECAY_DATE}` : "in orbit"}` : "not listed"}`)
  }
  const payloads = all.filter((o) => kind(o) === "payload")
  const orbit = (o) => `${o.Perigee} x ${o.Apogee} km \\| ${(+o.Inc).toFixed(2)}°`
  // GCAT lists a new object days before it gives its first orbit: until then the numbers are all zero
  const measured = (o) => +o.Apogee > 0 && o.ODate && o.ODate !== "-"
  if (!payloads.every(measured)) console.log(`\nGCAT has no first orbit yet for ${payloads.filter((o) => !measured(o)).map((o) => o.Name).join(", ")}. Leave the "Achieved Orbit" row out for now: the weekly check adds it. The table below can go in today.`)
  else
    console.log(`\n| **Achieved Orbit${payloads.length > 1 ? "s" : ""}** | ${payloads.length > 1 ? payloads.map((o) => `**${o.Name}**: ${orbit(o)}`).join("<br>") : payloads.map(orbit).join("")} |`)
  console.log(`\n## Where it is now\n\n| Object | Catalog number | Live position |\n| --- | --- | --- |`)
  for (const o of all.filter((o) => ["payload", "kick stage"].includes(kind(o)) && /^\d+$/.test(o.Satcat))) {
    // either catalog may be the first to record a re-entry
    const down = gone(o) ? iso(o.DDate) : second.find((x) => String(x.NORAD_CAT_ID) === o.Satcat)?.DECAY_DATE
    console.log(`| ${kind(o) === "kick stage" ? "Electron kick stage" : o.Name} | ${o.Satcat} (${o.Piece}) | ${down ? `Re-entered ${down}` : `[Track on N2YO](https://www.n2yo.com/?s=${o.Satcat})`} |`)
  }
  console.log(`\nEverything catalogued from this launch: [${tag} on CelesTrak](https://celestrak.org/satcat/table-satcat.php?INTDES=${tag})\n\nOrbits and catalog numbers: [GCAT](https://planet4589.org/space/gcat/) (Jonathan McDowell), checked ${new Date().toISOString().slice(0, 10)}.`)
}
