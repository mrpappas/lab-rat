/**
 * The launch watcher. No AI, and nothing to install: it runs on plain Node.
 *
 * Rocket Lab's own website turns scripts away, so this asks Launch Library, the free launch
 * schedule kept by The Space Devs (the data behind Space Launch Now). It is not an official
 * source. So what it opens is a TIP: the issue says "look for Rocket Lab's own word first".
 *
 * Once an hour, .github/workflows/watch-launches.yml runs this. It opens one issue when:
 *   - a Rocket Lab launch has flown and the archive has no flown launch page dated within a day and a half of it.
 *     A page made before the launch (`outcome: ⌛`) does not count: it still has to be told that the launch flew.
 *   - a Rocket Lab launch gets a day (not just a month or a year) that is within the next two weeks,
 *     and neither a row in Upcoming Launches nor a ⌛ launch page has that day
 * It asks once per launch for each of the two. A date that slips is not asked again: whoever works
 * the issue looks up the date as it stands then.
 *
 *   node .site/automation/watch-launches.mjs            from the top of the repo
 *   DRY_RUN=1 node .site/automation/watch-launches.mjs  only prints what it would open
 */
import fs from "node:fs"
import path from "node:path"
import { askedBefore, get, openIssues } from "./lib.mjs"

const API = "https://ll.thespacedevs.com/2.3.0/launches"
const WHO = "lsp__name=Rocket%20Lab&mode=list"
/** How far back to look for launches that have flown. */
const FLOWN_DAYS = +(process.env.FLOWN_DAYS ?? 30)
/** How far ahead a launch with a day counts as close. */
const CLOSE_DAYS = +(process.env.CLOSE_DAYS ?? 14)
/** A launch page within this many hours of the tracker's time is the same launch. */
const SAME_LAUNCH_HOURS = 36
const LABELS = [
  ["launch", "A launch flew or is close", "0e8a16"],
  ["tip", "From an unofficial source: look for Rocket Lab's own word first", "fbca04"],
]

const vault = path.resolve(process.argv[2] ?? ".")
const now = Date.now()

// ---------- what the archive has ----------
const folder = path.join(vault, "Launch/Launches")
const pages = fs
  .readdirSync(folder)
  .filter((f) => f.endsWith(".md"))
  .map((f) => ({ name: f.replace(/\.md$/, ""), text: fs.readFileSync(path.join(folder, f), "utf8") }))
  .map((p) => ({ ...p, date: p.text.match(/^launch_date:\s*["']?(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/m), flown: /^outcome:\s*["']?(✅|❌)/m.test(p.text) }))
  .filter((p) => p.date)
  .map((p) => ({ name: p.name, flown: p.flown, day: p.date[1], at: +new Date(`${p.date[1]}T${p.date[2] ?? "12:00"}:00Z`) }))
if (pages.length < 50) throw new Error(`Only ${pages.length} launch pages found. Something is wrong with the checkout, so nothing was opened.`)
const upcomingDays = new Set([
  ...(fs.readFileSync(path.join(vault, "Launch/Upcoming Launches.md"), "utf8").match(/^\|.*$/gm) ?? []).flatMap((row) => row.match(/\b\d{4}-\d{2}-\d{2}\b/g)?.slice(0, -1) ?? []), // the last date in a row is Checked
  ...pages.filter((p) => !p.flown).map((p) => p.day), // a launch that is days away has a page instead of a row
])

// ---------- what the tracker has ----------
async function ask(kind, query) {
  const res = await get(`${API}/${kind}/?${WHO}&${query}`, {}, [429])
  if (res.status === 429) {
    console.log("Launch Library says too many requests came from this address in the last hour. Nothing checked this time.")
    process.exit(0)
  }
  return (await res.json()).results ?? []
}
const previous = await ask("previous", "limit=10&ordering=-net")
const upcoming = await ask("upcoming", "limit=30&ordering=net")
const day = (t) => new Date(t).toISOString().slice(0, 10)
/** "Electron | Aspera" -> "Electron: Aspera" (a "|" would break the table in the issue) */
const nameOf = (l) => String(l.name).replace(/\s*\|\s*/g, ": ")
const link = (l) => `https://spacelaunchnow.app/launch/${l.slug}/`

const flown = previous
  .filter((l) => /^(Success|Failure|Partial Failure)$/.test(l.status?.abbrev ?? "") && now - +new Date(l.net) < FLOWN_DAYS * 864e5)
  .filter((l) => !pages.some((p) => p.flown && Math.abs(p.at - +new Date(l.net)) < SAME_LAUNCH_HOURS * 36e5))
const close = upcoming
  .filter((l) => /^(Day|Hour|Minute|Second)$/.test(l.net_precision?.name ?? "") && +new Date(l.net) > now && +new Date(l.net) - now < CLOSE_DAYS * 864e5)
  .filter((l) => !upcomingDays.has(day(l.net)))
console.log(`Launch Library lists ${previous.length} recent and ${upcoming.length} coming Rocket Lab launches. Flown without a page: ${flown.length}. Close without a dated row: ${close.length}.`)
if (!flown.length && !close.length) {
  console.log("Nothing new.")
  process.exit(0)
}

// ---------- open the issues ----------
const titles = await askedBefore("launch")
const facts = (l) =>
  [
    `| | |`,
    `| --- | --- |`,
    `| Launch | ${nameOf(l)} |`,
    `| Time (UTC) | ${l.net.replace("T", " ").slice(0, 16)}, known to the ${String(l.net_precision?.name ?? "?").toLowerCase()} |`,
    `| Status | ${l.status?.name ?? "?"} |`,
    `| Tracker last changed | ${l.last_updated ?? "?"} |`,
    ``,
    `- The tracker's page: ${link(l)}`,
    `- Rocket Lab's list, to compare: https://rocketlabcorp.com/missions/launches/`,
  ].join("\n")
const foot = `<sub>Opened by the launch watcher (\`.site/automation/watch-launches.mjs\`) from Launch Library, an unofficial schedule. It is a tip, not a source.</sub>`
const items = [
  ...flown.map((l) => ({
    title: `Launch flown: ${nameOf(l)}, ${day(l.net)} (flown ${l.slug})`,
    body: `A launch tracker says this Rocket Lab launch has flown, and the archive has no flown launch page dated near it.\n\n${facts(l)}\n\n**What to do:** follow "A tip" and then "A launch has flown" in \`.site/automation/ripple-map.md\`. If the launch has a page already, marked ⌛, update that page. Look for Rocket Lab's release first. If there is none yet, mark what comes from the tracker "(unofficial)" and list it in \`unconfirmed\`.\nIf this is not a launch the archive should have, close this issue. The watcher won't open it again.\n\n${foot}`,
  })),
  ...close.map((l) => ({
    title: `Launch close: ${nameOf(l)}, ${day(l.net)} (close ${l.slug})`,
    body: `A launch tracker gives this Rocket Lab launch a day within the next ${CLOSE_DAYS} days, and neither a row in Upcoming Launches nor a ⌛ launch page has that day.\n\n${facts(l)}\n\n**What to do:** follow "A tip" and then "A launch is announced or scheduled" in \`.site/automation/ripple-map.md\`. Compare with Rocket Lab's list and releases. Change the row (or the ⌛ launch page) only to what Rocket Lab itself says, and set \`Checked\`.\nThe day may have moved since this was opened: look it up again. If nothing needs changing, close this issue and say why.\n\n${foot}`,
  })),
].filter((item) => !titles.some((t) => t.includes(item.title.match(/\((flown|close) [^)]+\)$/)[0])))
console.log(`${flown.length + close.length - items.length} of them already have an issue.`)
await openIssues(items, LABELS)
