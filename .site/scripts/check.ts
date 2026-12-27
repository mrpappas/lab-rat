/**
 * The checker: looks for pages of the vault that contradict each other, or that the website would leave out.
 * It reads the vault only and changes nothing. It needs no internet, so it can't tell what is missing
 * from the archive (a new release, a new filing): that is the watchers' job.
 *
 *   npm run check            in .site: prints what it finds, and fails if there is a PROBLEM
 *   npm run site             runs it first and only prints (a build never fails because of it)
 *
 * PROBLEM  two pages disagree, or a page is broken. Fix it before merging.
 * LOOK     may be fine. Somebody should look.
 *
 * To add a check: write a few lines in the right section below, with problem(...) or look(...).
 * Each message names the page and says what to do, in plain words.
 */
import fs from "node:fs"
import path from "node:path"
import YAML from "yaml"
import { UPCOMING, readUpcoming } from "./upcoming"
import { BUILD_STATUS, NOT_CONFIRMED, STEPS, readStatus } from "./build-status"
import { UPGRADE, readStart } from "./upgrade"

const args = process.argv.slice(2)
const vault = path.resolve(args.find((a) => !a.startsWith("--")) ?? "..")
const reportOnly = args.includes("--report")
const today = new Date().toISOString().slice(0, 10)
const SKIP_DIRS = new Set([".git", ".obsidian", ".site", ".github", "Templates", "node_modules"])
const MAX_FILE = 25 * 1024 * 1024
/** Rows in Upcoming Launches older than this many days get a LOOK. */
const STALE_DAYS = 21
export const EVENT_TYPES = ["launch-scheduled", "launch-result", "contract", "acquisition", "results", "people", "product", "site", "milestone", "other"]

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
const found: { level: "PROBLEM" | "LOOK"; where: string; what: string }[] = []
const problem = (where: string, what: string) => found.push({ level: "PROBLEM", where, what })
const look = (where: string, what: string) => found.push({ level: "LOOK", where, what })

// ---------- read the vault ----------
const files: string[] = []
const walk = (dir: string) => {
  for (const e of fs.readdirSync(path.join(vault, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, e.name)
    if (e.isDirectory()) SKIP_DIRS.has(e.name) || walk(rel)
    else files.push(rel)
  }
}
walk("")
const pages: Page[] = files
  .filter((f) => f.endsWith(".md"))
  .map((src) => {
    const raw = fs.readFileSync(path.join(vault, src), "utf8").replace(/\r\n/g, "\n")
    const m = raw.match(/^---\n([\s\S]*?)\n---\n?/)
    let data: Record<string, any> = {}
    if (m) {
      try {
        data = YAML.parse(m[1], { uniqueKeys: false }) ?? {}
      } catch {
        problem(src, "The properties at the top can't be read. Look for a missing quote or a stray colon.")
      }
    }
    return { src, dest: src, data, body: m ? raw.slice(m[0].length) : raw }
  })

const nameOf = (src: string) => src.split("/").pop()!.replace(/\.md$/, "")
const byName = new Map(pages.map((p) => [nameOf(p.src).toLowerCase(), p]))
const fileNames = new Set(files.map((f) => f.split("/").pop()!.toLowerCase()))
const inFolder = (folder: string) => pages.filter((p) => p.src.startsWith(folder + "/"))
const list = (v: unknown): string[] => (Array.isArray(v) ? v : v === null || v === undefined || v === "" ? [] : [v]).map(String)
/** The pages a property links to: "[[Page#part|Label]]" -> "Page". Plain words give nothing. */
const targets = (v: unknown) => list(v).flatMap((s) => [...s.matchAll(/\[\[([^\]|#]+)/g)].map((m) => m[1].trim()))
const pageOf = (name: string) => byName.get(name.toLowerCase())
const day = (v: unknown) => (String(v ?? "").match(/^\d{4}-\d{2}-\d{2}/) ?? [""])[0]
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(+new Date(s + "T00:00:00Z"))
const daysBetween = (a: string, b: string) => Math.round((+new Date(b + "T00:00:00Z") - +new Date(a + "T00:00:00Z")) / 864e5)

// ---------- launches ----------
const launches = inFolder("Launch/Launches")
  .map((p) => ({ p, no: +(nameOf(p.src).match(/^(\d{3}) - /)?.[1] ?? NaN), name: nameOf(p.src).replace(/^\d+ - /, ""), date: String(p.data.launch_date ?? ""), outcome: String(p.data.outcome ?? "") }))
  .sort((a, b) => a.no - b.no)
for (const l of launches) {
  if (isNaN(l.no)) { problem(l.p.src, 'The file name must start with the launch number, like "085 - Daughter Of The Stars".'); continue } // prettier-ignore
  if (!/^(✅|❌|⌛)$/.test(l.outcome)) problem(l.p.src, `\`outcome\` is "${l.outcome}". It must be ✅, ❌ or ⌛.`)
  const flown = /✅|❌/.test(l.outcome)
  if (flown && !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(l.date)) problem(l.p.src, `\`launch_date\` is "${l.date}". Write it as YYYY-MM-DD HH:MM in UTC.`)
  if (flown && day(l.date) > today) problem(l.p.src, `It is marked as flown, but \`launch_date\` (${day(l.date)}) is in the future.`)
  if (!flown && isDay(day(l.date)) && daysBetween(day(l.date), today) > 2) look(l.p.src, `\`outcome\` is ⌛, but \`launch_date\` (${day(l.date)}) has passed. Did it fly, or did the date move?`)
  if (!l.p.data.vehicle) problem(l.p.src, "`vehicle` is empty, so the website can't count this launch for a rocket.")
  if (!l.p.data.location) look(l.p.src, "`location` is empty.")
  const row = l.p.body.match(/^\|\s*\*\*Launch Date\*\*\s*\|\s*([^|]*)\|/m)?.[1] ?? ""
  if (flown && day(row) && day(row) !== day(l.date)) problem(l.p.src, `The table says the launch was on ${day(row)}, but \`launch_date\` says ${day(l.date)}.`)
  for (const name of list(l.p.data.unconfirmed)) if (!(name in l.p.data)) problem(l.p.src, `\`unconfirmed\` names "${name}", which is not a property of this page.`)
}
// launch pages made before the launch (`outcome: ⌛`): only for launches that are days away, and always numbered after every flown launch
const waiting = launches.filter((l) => !isNaN(l.no) && l.outcome === "⌛")
const lastFlown = launches.filter((l) => /✅|❌/.test(l.outcome)).at(-1)
for (const l of waiting) {
  if (lastFlown && l.no < lastFlown.no) problem(l.p.src, `It has not flown, but launch ${lastFlown.no} has. A later launch flew first: give the flown one the lower number (rename both pages), so the counts stay right.`)
  if (!isDay(day(l.date))) look(l.p.src, "`outcome` is ⌛ and `launch_date` has no day. A page before the launch is for a launch that is days away: write the planned day, or move it back to Upcoming Launches.")
  else if (daysBetween(today, day(l.date)) > 21) look(l.p.src, `\`outcome\` is ⌛ and \`launch_date\` (${day(l.date)}) is more than three weeks away. Is it close enough for a page yet?`)
}
if (waiting.length > 3) look("Launch/Launches", `${waiting.length} launch pages have \`outcome: ⌛\`. Pages before the launch are for the one or two that are days away.`)
launches.filter((l) => !isNaN(l.no)).forEach((l, i, all) => {
  const before = all[i - 1]
  if (i === 0 ? l.no !== 1 : l.no !== before.no + 1) problem(l.p.src, i && l.no === before.no ? `Two pages have launch number ${l.no}.` : `Launch number ${l.no} does not follow ${before?.no ?? 0}: a page is missing or misnumbered.`)
  if (before && day(l.date) && day(before.date) && l.date < before.date) look(l.p.src, `It is dated before launch ${before.no} (${before.date}). Check the numbers and the dates.`)
})

// ---------- upcoming launches ----------
const upcomingNote = pages.find((p) => p.src === UPCOMING)
if (!upcomingNote) problem(UPCOMING, "The page is missing.")
const quiet = console.warn
console.warn = () => {} // readUpcoming warns about dates it can't read; this script says it its own way
const upcoming = readUpcoming(pages)
console.warn = quiet
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
for (const u of upcoming) {
  const where = `${UPCOMING} (row "${u.mission}${u.customers[0] ? ", " + u.customers.map((c) => c.name).join(" and ") : ""}")`
  const page = launches.find((l) => key(l.name) === key(u.mission) || key(String(l.p.data.mission_name ?? "")) === key(u.mission))
  if (page && u.mission !== u.rocket) problem(where, `There is a launch page with this name (${nameOf(page.p.src)}). Delete the row: the page takes its place.`)
  if (!u.written.trim() && !u.earliest) look(where, "The Date is empty. Write TBC or Undisclosed if Rocket Lab gives none.")
  else if (!u.earliest && !/^(tbc|tbd|to be confirmed|undisclosed)$/i.test(u.written.trim())) look(where, `The website can't read the date "${u.written}".`)
  if (/^\d{4}-\d{2}-\d{2}/.test(u.written.trim()) && day(u.earliest) < today) problem(where, `Its date (${day(u.earliest)}) has passed. If it flew, make its launch page and delete the row. If not, write the new date.`)
  else if (u.earliest && /^\d{4}$/.test(u.written.replace(/^NET\s+/i, "").trim()) && +u.written.slice(-4) < +today.slice(0, 4)) problem(where, `It is listed for ${u.written}, and that year is over.`)
  if (!isDay(u.checked)) problem(where, `Checked is "${u.checked}". Write the day the row was last compared with Rocket Lab's list, as YYYY-MM-DD.`)
  else if (daysBetween(u.checked, today) > STALE_DAYS) look(where, `Last compared with Rocket Lab's list on ${u.checked}, more than ${STALE_DAYS} days ago.`)
  if (!u.source) look(where, "No link in Source.")
}

// ---------- missions ----------
const STATUSES = ["Proposed", "In development", "Awaiting launch", "In orbit", "Completed", "Ended", "Unknown"]
for (const p of inFolder("Missions")) {
  const { status, launch, launched } = p.data
  if (status && !STATUSES.includes(status)) problem(p.src, `\`status\` is "${status}". It must be one of: ${STATUSES.join(", ")}.`)
  for (const t of targets(launch)) {
    const l = launches.find((x) => nameOf(x.p.src).toLowerCase() === t.toLowerCase())
    if (!l) { problem(p.src, `\`launch\` links to "${t}", and there is no such launch page.`); continue } // prettier-ignore
    const flown = /✅|❌/.test(l.outcome)
    if (flown && ["Proposed", "In development", "Awaiting launch"].includes(status)) problem(p.src, `\`status\` is "${status}", but its launch (${nameOf(l.p.src)}) has flown.`)
    if (flown && launched && targets(launch).length === 1 && day(launched) !== day(l.date)) problem(p.src, `\`launched\` is ${day(launched)}, but ${nameOf(l.p.src)} says ${day(l.date)}.`)
  }
  if (launched && ["Proposed", "In development", "Awaiting launch"].includes(status)) problem(p.src, `\`status\` is "${status}", but \`launched\` is filled in (${day(launched)}).`)
  if (status === "In orbit" && !launched) look(p.src, "`status` is In orbit, but `launched` is empty.")
  if (launched && day(launched) > today) problem(p.src, `\`launched\` (${day(launched)}) is in the future. Use \`launch_window\` until it flies.`)
}

// ---------- news ----------
const sources = new Map<string, string>()
const LINKS = ["mission", "customer", "partner", "insider", "contract", "location"]
for (const p of pages.filter((x) => /^News\/[^/]+\.md$/.test(x.src))) {
  const { source, published, event_type } = p.data
  if (!p.data.title && !source && !published) continue // a note that is not a release
  if (!isDay(day(published)) ) problem(p.src, `\`published\` is "${published ?? ""}". Without a date (YYYY-MM-DD) the release can't be listed.`)
  else if (day(published) > today) problem(p.src, `\`published\` (${day(published)}) is in the future.`)
  if (!source) look(p.src, "`source` is empty, so the news watcher can't tell that the archive has this release.")
  else {
    const address = String(source).trim().replace(/\/$/, "").toLowerCase()
    if (sources.has(address)) problem(p.src, `It has the same \`source\` as "${sources.get(address)}". One of them is a copy.`)
    sources.set(address, nameOf(p.src))
  }
  if (event_type && !EVENT_TYPES.includes(event_type)) problem(p.src, `\`event_type\` is "${event_type}". It must be one of: ${EVENT_TYPES.join(", ")}.`)
  for (const name of LINKS) for (const t of targets(p.data[name])) if (!pageOf(t)) look(p.src, `\`${name}\` links to "${t}", and there is no page with that name.`)
  for (const t of targets(p.data.mission)) {
    const l = launches.find((x) => nameOf(x.p.src).toLowerCase() === t.toLowerCase())
    if (l && /✅|❌/.test(l.outcome) && event_type === "launch-scheduled" && day(published) > day(l.date)) problem(p.src, `\`event_type\` is launch-scheduled, but it was published after ${nameOf(l.p.src)} flew.`)
  }
}

// ---------- SEC filings ----------
const pdfPages = new Map<string, string[]>()
for (const p of pages.filter((x) => /^Filings\/\d{4}\/[^/]+\/[^/]+\.md$/.test(x.src))) {
  const [, year, type] = p.src.split("/")
  const name = nameOf(p.src)
  const filed = day(p.data.Filing_Date)
  if (!p.data.Filing_Type) problem(p.src, "`Filing_Type` is empty, so the page is left out of the filing lists.")
  if (!isDay(filed)) { problem(p.src, `\`Filing_Date\` is "${p.data.Filing_Date ?? ""}", so the page is left out of the filing lists.`); continue } // prettier-ignore
  if (filed > today) problem(p.src, `\`Filing_Date\` (${filed}) is in the future.`)
  if (filed.slice(0, 4) !== year) problem(p.src, `It was filed in ${filed.slice(0, 4)} but is in the folder for ${year}.`)
  const m = name.match(/^(\d{1,2})-(\d{1,2})-(\d{2}) /)
  if (!m) look(p.src, 'The file name should start with the day it was filed, like "12-04-26 Form 4 - Name".')
  else if (`20${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` !== filed) problem(p.src, `The file name says ${m[1]}-${m[2]}-${m[3]}, but \`Filing_Date\` is ${filed}.`)
  const tags = list(p.data.tags).map((t) => t.toLowerCase())
  const kind = p.body.match(/\*\*Transaction Type\*\*:\s*(?:<[^>]+>)?\s*([^<\n]+)/)?.[1].trim() ?? ""
  if (tags.includes("insidersales") && type === "Form 4" && kind && !/^sale\b/i.test(kind)) problem(p.src, `It is tagged InsiderSales, but its Transaction Type is "${kind}". Only real sales get the tag.`)
  if (/^Form (3|4|144)$/.test(type) && !p.data.Insider && !p.data.Filing_Party) problem(p.src, "`Insider` is empty, so the filing is not shown on the person's page.")
  for (const t of targets(p.data.Insider)) if (!pageOf(t)) look(p.src, `\`Insider\` links to "${t}", and there is no page with that name.`)
  const pdfs = [...p.body.matchAll(/!\[\[([^\]|]+\.pdf)/gi)].map((x) => x[1].split("/").pop()!.trim())
  for (const pdf of pdfs) {
    if (!fileNames.has(pdf.toLowerCase())) problem(p.src, `It shows "${pdf}", and that file is not in the vault.`)
    pdfPages.set(pdf, [...(pdfPages.get(pdf) ?? []), name])
  }
}

// ---------- capital raises and acquisitions ----------
// The lists and charts are drawn from these properties (scripts/capital.ts). Keep the two sets of names the same as there.
const RAISE_KINDS = ["Share sale", "Convertible notes", "Loan", "Public listing", "Warrants"]
const RAISE_STATUS = ["Complete", "Converted", "Repaid", "Cancelled", "Conditional", "Active"]
const isNumber = (v: unknown) => typeof v === "number" && isFinite(v)
for (const p of pages.filter((q) => q.src.startsWith("Financial/Capital Raises/") && q.data.kind !== undefined)) {
  if (!RAISE_KINDS.includes(p.data.kind)) problem(p.src, `\`kind\` is "${p.data.kind ?? ""}". It must be one of: ${RAISE_KINDS.join(", ")}. Without it the page is left off the charts on Capital raises.`)
  if (!RAISE_STATUS.includes(p.data.status)) problem(p.src, `\`status\` is "${p.data.status ?? ""}". It must be one of: ${RAISE_STATUS.join(", ")}.`)
  if (!/^\d{4}-\d\d-\d\d/.test(String(p.data.date instanceof Date ? p.data.date.toISOString() : (p.data.date ?? "")))) problem(p.src, "`date` is missing or is not written like 2026-03-17, so the page can't be placed on the charts.")
  for (const key of ["limit", "raised", "costs", "net", "shares", "outstanding", "taken_on"]) if (p.data[key] != null && !isNumber(p.data[key])) problem(p.src, `\`${key}\` must be a plain number (money in $ millions, such as 396.647), without "$" or words.`)
  if (isNumber(p.data.raised) && isNumber(p.data.limit) && !p.data.raised_by_year && p.data.raised > p.data.limit + 0.5) problem(p.src, `\`raised\` (${p.data.raised}) is more than \`limit\` (${p.data.limit}).`)
  if (p.data.raised_by_year && isNumber(p.data.raised) && Math.abs(Object.values(p.data.raised_by_year as Record<string, number>).reduce((a, b) => a + +b, 0) - p.data.raised) > 0.01) problem(p.src, "The years in `raised_by_year` do not add up to `raised`.")
  for (const key of ["acquisitions", "replaces", "replaced_by"]) for (const t of targets(p.data[key])) if (!pageOf(t)) problem(p.src, `\`${key}\` links to "${t}", and there is no page with that name.`)
  for (const t of targets(p.data.acquisitions)) if (pageOf(t) && !pageOf(t)!.src.startsWith("Organization/Subsidiaries/")) problem(p.src, `\`acquisitions\` links to "${t}", which is not a company in Organization/Subsidiaries.`)
}
// every company Rocket Lab bought is a row of the table in Acquisitions.md, and its payment adds up
const acquisitionsNote = pages.find((p) => p.src === "Acquisitions.md")
for (const p of pages.filter((q) => q.src.startsWith("Organization/Subsidiaries/") && q.data.acquired)) {
  if (acquisitionsNote && !targets(acquisitionsNote.body.replace(/\\\|/g, "|")).some((t) => t.toLowerCase() === nameOf(p.src).toLowerCase())) problem(p.src, "This company has `acquired`, but the table in Acquisitions.md has no row that links to it.")
  for (const key of ["paid_cash", "paid_shares", "paid_later", "paid_debt", "shares_issued"]) if (p.data[key] != null && !isNumber(p.data[key])) problem(p.src, `\`${key}\` must be a plain number (money in $ millions), without "$" or words.`)
  const announced = String(p.data.announced instanceof Date ? p.data.announced.toISOString() : (p.data.announced ?? "")).slice(0, 10)
  const acquired = String(p.data.acquired instanceof Date ? p.data.acquired.toISOString() : p.data.acquired).slice(0, 10)
  if (announced && announced > acquired && announced.slice(0, 7) !== acquired.slice(0, 7)) look(p.src, `\`announced\` (${announced}) is after \`acquired\` (${acquired}).`)
}

// ---------- contracts ----------
const CONTRACTS = "Contracts"
const KINDS = ["Program", "Award", "Deal", "Funding"]
const CONTRACT_STATUSES = ["Open", "Active", "Complete", "Ended", "Unknown"]
for (const p of inFolder(CONTRACTS)) {
  const { kind, status, launches: covers } = p.data
  if (!KINDS.includes(kind)) problem(p.src, `\`kind\` is "${kind ?? ""}". It must be one of: ${KINDS.join(", ")}. Without it the page is left off the Contracts list.`)
  if (!CONTRACT_STATUSES.includes(status)) problem(p.src, `\`status\` is "${status ?? ""}". It must be one of: ${CONTRACT_STATUSES.join(", ")}.`)
  if (!p.data.headline) look(p.src, "`headline` is empty.")
  if (!isDay(day(p.data.last_checked))) look(p.src, "`last_checked` is empty. Write the day the facts were last compared with their sources.")
  const linked = launches.filter((l) => targets(l.p.data.contract).some((t) => t.toLowerCase() === nameOf(p.src).toLowerCase()))
  if (kind === "Deal" && covers && linked.length > +covers) problem(p.src, `\`launches\` says the deal covers ${covers}, but ${linked.length} launch pages link to it.`)
  if (status === "Complete" && linked.some((l) => l.outcome === "⌛")) problem(p.src, "`status` is Complete, but one of its launches has not flown.")
  // the dots on the Contracts list: every launch of a running deal has flown, so the deal is finished
  const flownHere = linked.filter((l) => /✅|❌/.test(l.outcome)).length
  if ((kind === "Deal" || kind === "Award") && status === "Active" && covers && flownHere >= +covers) problem(p.src, `All ${covers} of its launches have flown. Set \`status\` to Complete.`)
  if (kind === "Program" && linked.length > +(p.data.ordered ?? 0)) problem(p.src, `${linked.length} launch pages link to it, but \`ordered\` (the launches ordered so far) is ${p.data.ordered ?? "empty"}. Count the launches under "Orders" and correct it.`)
}
// `contract` on a launch page must lead to a contract page; on a mission page it may be plain words
for (const l of launches) for (const t of targets(l.p.data.contract)) if (!pageOf(t)?.src.startsWith(CONTRACTS + "/")) problem(l.p.src, `\`contract\` links to "${t}", and there is no contract page with that name.`)
for (const p of inFolder("Missions")) {
  for (const t of targets(p.data.contract)) if (!pageOf(t)?.src.startsWith(CONTRACTS + "/")) problem(p.src, `\`contract\` links to "${t}", and there is no contract page with that name.`)
  if (String(p.data.contract ?? "").trim().toLowerCase() === nameOf(p.src).toLowerCase()) problem(p.src, "`contract` repeats the page's own name. Leave it empty: the mission page is the contract's home.")
}

// ---------- Electron upgrade simulator ----------
// the model starts from the table in its note: every row must be there, and the published ones must agree with the Electron page
const upgradeNote = pages.find((p) => p.src === UPGRADE)
if (upgradeNote) {
  const { base, missing } = readStart(upgradeNote.body)
  for (const name of missing) problem(UPGRADE, `"Starting numbers" has no row named "${name}" with a number in its value. The simulator needs it.`)
  if (base.s1Structure <= 0 || base.s2Structure <= 0) problem(UPGRADE, "The engines and batteries weigh more than a stage's dry mass. Check the rows of \"Starting numbers\".")
  const specs = new Map<string, number>()
  for (const line of (pages.find((p) => p.src === "Hardware/Launch Vehicles/Electron.md")?.body.match(/^## Specifications\s*\n([\s\S]*?)(?=^#{2,3} )/m)?.[1] ?? "").split("\n")) {
    const cells = line.split("|").slice(1, -1).map((c) => c.trim())
    const number = cells[1]?.match(/\d[\d,]*(?:\.\d+)?/)?.[0]
    if (cells[0] && number) specs.set(cells[0], +number.replace(/,/g, ""))
  }
  const same: [string, number, string][] = [["Height", base.height, "Height"], ["Diameter", base.diameter, "Diameter"], ["Payload to LEO", base.leo, "Payload to LEO"], ["Payload to 500 km SSO", base.sso, "Payload to 500 km SSO"], ["Lift-off thrust", base.thrust1, "First Stage Thrust"], ["Second stage thrust", base.thrust2, "Second Stage Thrust"]]
  for (const [mine, value, theirs] of same) if (specs.has(theirs) && specs.get(theirs) !== value) look(UPGRADE, `"${mine}" is ${value} in "Starting numbers", and Electron.md gives ${specs.get(theirs)} for "${theirs}". If Electron changed, change the simulator's row too.`)
}

// ---------- Neutron build status ----------
// every part has a status the website knows, and every dated step names its source
const statusNote = pages.find((p) => p.src === BUILD_STATUS)
if (statusNote) {
  const allowed = [...STEPS, NOT_CONFIRMED]
  const { parts } = readStatus(statusNote.body)
  if (!parts.length) problem(BUILD_STATUS, "No parts were found. Each part is a `### Name` heading under a `## Group` heading.")
  for (const part of parts) {
    if (!allowed.some((s) => s.toLowerCase() === part.status.toLowerCase())) problem(BUILD_STATUS, `"${part.name}": \`Status\` is "${part.status}". It must be one of: ${allowed.join(", ")}.`)
    if (!part.steps.length) look(BUILD_STATUS, `"${part.name}" has no dated steps. Write one line for each: \`- 2026-12-03: What happened. [source](link)\`.`)
    for (const step of part.steps) if (!step.source) problem(BUILD_STATUS, `"${part.name}", ${step.date}: the line does not end with a link to its source.`)
    for (const step of part.steps) for (const t of targets(step.source)) if (!pageOf(t)) problem(BUILD_STATUS, `"${part.name}", ${step.date}: the source links to "${t}", and there is no page with that name.`)
    // a source that leads to a heading of a transcript: the heading must still be there
    for (const step of part.steps) {
      const [, to, heading] = step.source.match(/\[\[([^\]|#]+)#([^\]|]+)/) ?? []
      if (heading && pageOf(to.trim()) && !pageOf(to.trim())!.body.split("\n").some((l) => /^#{1,6}\s/.test(l) && l.replace(/^#+\s+/, "").trim() === heading.trim())) problem(BUILD_STATUS, `"${part.name}", ${step.date}: the source leads to the heading "${heading}" on "${to}", and that page has no such heading.`)
    }
    if (part.status.toLowerCase() !== NOT_CONFIRMED.toLowerCase() && part.steps.length && part.steps.every((s) => s.report)) look(BUILD_STATUS, `"${part.name}" has a status but only press reports as sources. A step up needs Rocket Lab's own words.`)
  }
  // the two Neutron pages are checked together, so they should carry the same day
  const rocketNote = pages.find((p) => p.src === "Hardware/Launch Vehicles/Neutron.md")
  const [mine, theirs] = [day(statusNote.data.last_checked), day(rocketNote?.data.last_checked)]
  if (!isDay(mine)) look(BUILD_STATUS, "`last_checked` is empty. Write the day the parts were last compared with their sources.")
  else if (isDay(theirs) && theirs > mine) look(BUILD_STATUS, `Neutron.md was checked on ${theirs}, after this page (${mine}). If Neutron news came in, the parts here may need the same update.`)
}

// ---------- quarterly reports ----------
// `launches` on a quarterly report against the launch pages dated in that quarter (UTC).
// Rocket Lab counts by local time, so a launch at the very end of a quarter can sit in the next one in UTC
// (072 - JUSTIN). When one quarter is one over and its neighbour one under, that is the reason, and nothing is said.
const quarters = inFolder("Financial/Quarterly Reports")
  .map((p) => ({ p, m: nameOf(p.src).match(/^(\d{4}) Q([1-4])$/) }))
  .filter((q) => q.m && q.p.data.launches !== undefined && q.p.data.launches !== null && q.p.data.launches !== "")
  .map(({ p, m }) => {
    const from = `${m![1]}-${String((+m![2] - 1) * 3 + 1).padStart(2, "0")}`
    const to = `${m![1]}-${String(+m![2] * 3).padStart(2, "0")}-99`
    const count = launches.filter((l) => /✅|❌/.test(l.outcome) && !/Neutron/.test(String(l.p.data.vehicle)) && l.date >= from && l.date <= to).length
    return { p, index: +m![1] * 4 + +m![2], said: +p.data.launches, count, off: +p.data.launches - count }
  })
for (const q of quarters) {
  if (!q.off) continue
  const beside = quarters.find((o) => Math.abs(o.index - q.index) === 1 && o.off === -q.off)
  if (Math.abs(q.off) === 1 && beside) continue
  look(q.p.src, `\`launches\` is ${q.said}, and there are ${q.count} launch pages dated in that quarter (UTC).`)
}

// ---------- every page ----------
for (const p of pages) for (const name of list(p.data.unconfirmed)) if (!p.src.startsWith("Launch/Launches/") && !(name in p.data)) problem(p.src, `\`unconfirmed\` names "${name}", which is not a property of this page.`)
// a file over the limit is fine if .site/overrides holds a smaller copy with the same name
const overrides = new Set(fs.existsSync(path.join(vault, ".site/overrides")) ? fs.readdirSync(path.join(vault, ".site/overrides")) : [])
for (const f of files)
  if (fs.statSync(path.join(vault, f)).size > MAX_FILE && !overrides.has(f.split("/").pop()!))
    problem(f, "The file is over 25 MB, which Cloudflare will not publish. Make it smaller, or put a smaller copy in .site/overrides.")

// ---------- report ----------
const order = { PROBLEM: 0, LOOK: 1 }
found.sort((a, b) => order[a.level] - order[b.level] || a.where.localeCompare(b.where))
const problems = found.filter((f) => f.level === "PROBLEM").length
const looks = found.length - problems
console.log(`\nChecker: ${pages.length} pages read. ${problems} ${problems === 1 ? "problem" : "problems"}, ${looks} to look at.`)
for (const f of found) console.log(`  ${f.level.padEnd(7)} ${f.where}\n          ${f.what}`)
if (!found.length) console.log("  Nothing found.")
console.log("")
if (problems && !reportOnly) process.exit(1)
