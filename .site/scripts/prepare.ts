/**
 * Turns the Obsidian vault into Quartz's content folder.
 * Reads the vault only; every change is made to the copy in ./content.
 *
 *   npm run site
 */
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import sharp from "sharp"
import YAML from "yaml"
import { slugifyFilePath, type FilePath } from "../quartz/util/path"
import { createTables } from "./dataview"
import { createEarnings } from "./earnings"
import { emblemSvg, flightName, flightNumbers } from "./emblem"
import { createFilings } from "./filings"
import { createShares } from "./share"
import { renderCards, renderSiteCard } from "./share-card"
import { createLaunchLists } from "./launch-lists"
import { createLaunches } from "./launches"
import { createHardware } from "./hardware"
import { createBuildStatus } from "./build-status"
import { createLocations } from "./locations"
import { createMissions } from "./missions"
import { createContracts } from "./contracts"
import { createCapital } from "./capital"
import { createOverview } from "./overview"
import { createTracker } from "./tracker"
import { createUpgrade } from "./upgrade"
import { INTRO, createLists } from "./lists"
import { searchFiles } from "./search"
import { REPLACED, TAGS, forwardOf, listTitle } from "./sections"
import { createOrganization, imageOf } from "./organization"
import { interviewBody, lengthOf } from "./interviews"

const vault = path.resolve(process.argv[2] ?? "..")
const out = path.resolve("content")
const cache = path.resolve(".image-cache")

const SKIP_DIRS = new Set([".git", ".obsidian", ".site", ".github", "Templates"])
const SKIP_FILES = new Set(["README.md", "CLAUDE.md", "To Do List.md", "LICENSE", "publish.css", "favicon.ico"])
const IMAGE = /\.(png|jpe?g|webp|avif|gif)$/i
const MAX_IMAGE_WIDTH = 1600

type Page = { src: string; dest: string; data: Record<string, any>; body: string }

// ---------- read the vault ----------
const files: string[] = []
const walk = (dir: string) => {
  for (const e of fs.readdirSync(path.join(vault, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name)
    if (e.isDirectory()) SKIP_DIRS.has(e.name) || walk(rel)
    else if (!SKIP_FILES.has(rel)) files.push(rel)
  }
}
walk("")

const folders = new Set(files.map((f) => path.dirname(f)))
const slug = (dest: string) => slugifyFilePath(dest as FilePath)
const href = (dest: string) => "./" + encodeURI(slug(dest).replace(/(^|\/)index$/, "$1"))
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const list = (v: unknown): string[] => (Array.isArray(v) ? v : v ? [v] : []).map(String)
/** "[[Page#x|Label]]" -> "Label", "[[Page]]" -> "Page" */
const label = (v: string) => v.replace(/\[\[([^\]]+)\]\]/g, (_, l) => l.split("|").pop()!.split("#")[0]).trim()

/** News.md next to a News/ folder becomes that folder's index page. */
const destOf = (f: string) => {
  if (f === "Home.md") return "index.md"
  const bare = f.replace(/\.md$/, "")
  return f.endsWith(".md") && folders.has(bare) ? `${bare}/index.md` : f
}

const pages: Page[] = files
  .filter((f) => f.endsWith(".md"))
  .map((src) => {
    const raw = fs.readFileSync(path.join(vault, src), "utf8").replace(/\r\n/g, "\n")
    const m = raw.match(/^---\n([\s\S]*?)\n---\n?/)
    let data: Record<string, any> = {}
    if (m) {
      try {
        data = YAML.parse(m[1], { uniqueKeys: false }) ?? {} // like Obsidian, allow a repeated property
      } catch {
        console.warn("could not read metadata:", src)
      }
    }
    return { src, dest: destOf(src), data, body: m ? raw.slice(m[0].length) : raw }
  })

// ---------- images: shrink for the web ----------
const images = files.filter((f) => IMAGE.test(f))
const stems = new Map<string, number>()
for (const f of images) {
  const s = path.basename(f).replace(IMAGE, "").toLowerCase()
  stems.set(s, (stems.get(s) ?? 0) + 1)
}
const webpName = (name: string) => {
  const s = path.basename(name).replace(IMAGE, "")
  return (stems.get(s.toLowerCase()) ?? 0) > 1 ? name.replace(/\./g, "-") + ".webp" : name.replace(IMAGE, ".webp")
}
if (files.some((f) => !f.endsWith(".md") && !IMAGE.test(f) && fs.statSync(path.join(vault, f)).size > 25 * 2 ** 20 && !fs.existsSync(path.join("overrides", path.basename(f)))))
  console.warn("WARNING: a file is over 25 MB and Cloudflare will refuse it; add a smaller copy to .site/overrides")
const imagePath = new Map(images.map((f) => [path.basename(f).toLowerCase(), f]))

// ---------- markdown clean-up ----------
const indexed = new Map(
  pages.filter((p) => p.dest.endsWith("/index.md")).map((p) => [p.src.replace(/\.md$/, "").toLowerCase(), p.dest]),
)

function fixLinks(text: string) {
  return text
    .split("\n")
    .map((line) => {
      const pipe = line.trimStart().startsWith("|") ? "\\|" : "|"
      return line.replace(/(!?)\[\[([^\]]+)\]\]/g, (_, bang, inner) => {
        const [target, ...rest] = inner.replace(/\\\|/g, "|").split("|")
        let [page, ...anchor] = target.split("#")
        page = page.trim().replace(/\.md$/, "")
        let alias = rest.length ? rest.join(pipe) : ""
        if (bang && IMAGE.test(page)) page = webpName(page)
        const key = page.toLowerCase()
        if (key === "home") {
          page = "index"
          alias ||= "Home"
        } else if (indexed.has(key)) {
          alias ||= anchor.length ? `${page} ${anchor.join(" ")}` : page
          page = indexed.get(key)!.replace(/\.md$/, "")
        } else if (key === "subsidiaries") {
          alias ||= page
          page = "Acquisitions"
        }
        const a = anchor.length ? "#" + anchor.join("#") : ""
        return `${bang}[[${page}${a}${alias ? pipe + alias : ""}]]`
      })
    })
    .join("\n")
}

// ---------- Dataview tables, built fresh from each page's metadata ----------
const table = createTables(pages)
// the shares are made further down, once the filings and launches have their short codes
const earnings = createEarnings(pages, { url: (p) => newUrl(p.dest), shares: () => shares })
const tables = { built: 0, failed: 0 }
function buildTable(p: Page, query: string, saved: string) {
  try {
    const t = table(query.replace(/^\s*```\w*\s*\n|\n?\s*```\s*$/g, ""), p)
    tables.built++
    // a table with a heading and no rows looks broken
    return t.trim().split("\n").length < 3 ? "\nNothing yet.\n" : `\n${t}\n`
  } catch (e) {
    tables.failed++
    console.warn(`WARNING: could not build a table in "${p.src}": ${(e as Error).message}`)
    return saved
  }
}
const withTables = (p: Page) =>
  p.body
    // Dataview Publisher block: the query, then a saved table that is only used if the query fails
    .replace(/%%\s*DATAVIEW_PUBLISHER: start([\s\S]*?)%%([\s\S]*?)%%\s*DATAVIEW_PUBLISHER: end\s*%%/g, (_, query, saved) => buildTable(p, query, saved))
    // ordinary Dataview block
    .replace(/^```dataview[ \t]*\n([\s\S]*?)^```[ \t]*$/gm, (_, query) => buildTable(p, query, "\n*This table could not be built.*\n"))

function clean(p: Page) {
  return (
    withTables(p)
      // livestream links embed like any other video
      .replace(/youtube\.com\/live\/([\w-]{11})[^)\s]*/g, "youtube.com/watch?v=$1")
      // hand-made breadcrumb line; Quartz draws its own
      .replace(/^\s*(\[\[Home\|🏠\]\]|🏠).*\n/, "")
      // leftover Dataview Publisher markers
      .replace(/%%\s*DATAVIEW_PUBLISHER: start[\s\S]*?%%/g, "")
      .replace(/%%\s*DATAVIEW_PUBLISHER: end\s*%%/g, "")
      // emoji in front of headings
      .replace(/^(#{1,6}\s+)(?:[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]️?‍?)+\s*/gmu, "$1")
  )
}

// ---------- launches ----------
const launches = pages
  .filter((p) => p.src.startsWith("Launch/Launches/"))
  .map((p) => {
    const file = path.basename(p.src, ".md")
    const [, no, name] = file.match(/^(\d+) - (.*)$/) ?? [, "", file]
    const patch = p.body.match(/!\[\[([^\]|]+\.(?:png|jpe?g|webp))(?:\|[^\]]*)?\]\]/i)
    return {
      p,
      no: no!,
      name: name!,
      date: String(p.data.launch_date ?? ""),
      flown: /✅|❌/.test(p.data.outcome ?? ""),
      ok: /✅/.test(p.data.outcome ?? ""),
      customer: list(p.data.customer).map(label).join(", "),
      vehicle: label(String(p.data.vehicle ?? "")),
      patch: patch && imagePath.has(patch[1].toLowerCase()) ? patch : null,
    }
  })
  .sort((a, b) => a.no.localeCompare(b.no))
const flown = launches.filter((l) => l.flown)
const flights = flightNumbers(launches.map((l) => l.p), (p) => String(p.data.vehicle ?? "")) // "HASTE flight 10"
// layout test only: FAKE_YEARS="2026:50,2027:100" repeats real flights into future years
for (const f of (process.env.FAKE_YEARS ?? "").split(",").filter(Boolean)) {
  const [y, k] = f.split(":")
  const real = flown.filter((l) => l.patch)
  for (let i = 0; i < +k; i++) flown.push({ ...real[i % real.length], date: y + real[i % real.length].date.slice(4), ok: true })
}

const longDate = (d: unknown) => {
  const t = new Date(String(d).slice(0, 10) + "T00:00:00Z")
  return isNaN(+t) ? "" : t.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
}

function newsPage(p: Page, body: string) {
  const head = body.split("\n").slice(0, 30).join("\n")
  const rest = body.split("\n").slice(30).join("\n")
  body =
    head
      .replace(/^>\s*\[!summary\]\s*\n(#[\w-]+\s*)+\n/m, "")
      .replace(/^\*\*(Title|Source|Author|Published|Description|Customer|Mission):\*\*.*\n?/gm, "") + "\n" + rest
  const facts = [
    p.data.source && /^https?:/.test(p.data.source) ? `[Original article](${p.data.source})` : "",
    list(p.data.customer).length ? `Customer: ${list(p.data.customer).join(", ")}` : "",
    list(p.data.mission).length ? `Mission: ${list(p.data.mission).join(", ")}` : "",
  ].filter(Boolean)
  return (facts.length ? `<div class="facts">\n\n${facts.join("\n")}\n\n</div>\n\n` : "") + body.trimStart()
}

// ---------- shared by the home page and the section lists ----------
const inDir = (d: string) => pages.filter((p) => p.src.startsWith(d + "/"))
const fileName = (p: Page) => path.basename(p.src, ".md")
const people = new Map(inDir("Organization/People").map((p) => [fileName(p), p]))
const portraitOf = (name: string) => people.get(name)?.body.match(/!\[\[([^\]|]+\.(?:png|jpe?g|webp))/i)?.[1]
const portraits = new Map<string, string>() // person -> file in assets/people
const portrait = (name: string) => {
  const img = portraitOf(name)
  if (!img || !imagePath.has(img.toLowerCase())) return ""
  portraits.set(name, name.toLowerCase().replace(/[^a-z]+/g, "-") + ".webp")
  return `./assets/people/${portraits.get(name)}`
}
const interviews = inDir("Interviews")
  .filter((p) => p.data.date)
  .sort((a, b) => String(b.data.date).localeCompare(String(a.data.date)))
const newsItems = inDir("News")
  .filter((p) => p.data.published)
  .sort((a, b) => String(b.data.published).localeCompare(String(a.data.published)))
const tally = (xs: string[]) => {
  const m = new Map<string, number>()
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1)
  return [...m].sort((a, b) => b[1] - a[1])
}
const byYear = <T,>(xs: T[], date: (x: T) => unknown) => {
  const m = new Map<string, T[]>()
  for (const x of xs) {
    const y = String(date(x)).slice(0, 4)
    m.set(y, [...(m.get(y) ?? []), x])
  }
  return [...m].sort((a, b) => b[0].localeCompare(a[0]))
}
const cell = (v: unknown) => String(v ?? "").replace(/\r?\n/g, " ").replace(/(?<!\\)\|/g, "\\|")

/** "← older" and "newer →" for a page in a list that is sorted newest first. The frame puts it under the title. */
const neighbours = (p: Page, row: Page[], name: (p: Page) => string) => {
  const i = row.indexOf(p)
  if (i < 0) return ""
  const link = (q: Page | undefined, text: (s: string) => string) => (q ? `<a href="${"/" + encodeURI(slug(q.dest))}">${esc(text(name(q)))}</a>` : "")
  return `<div class="quarter-nav"><p>${link(row[i + 1], (s) => `← ${s}`)}</p><p>${link(row[i - 1], (s) => `${s} →`)}</p></div>\n\n`
}
const newsTitle = (p: Page) => listTitle(String(p.data.title ?? fileName(p)).trim())
function interviewPage(p: Page, body: string) {
  const who = list(p.data.insider).join(", ")
  const source = String(p.data.source ?? "")
  const by = [who, source && `with ${p.data.link ? `[${source.replace(/[[\]]/g, "")}](${p.data.link})` : source}`].filter(Boolean).join(" ")
  body = body
    .replace(/^.*🏠.*\n/, "")
    .replace(/^\*\*(Insiders?|Source|Date)\s*(:\*\*|\*\*\s*:).*\n?/gm, "")
    .trimStart()
  return `<div class="filed-by">\n\n${[by, longDate(p.data.date), lengthOf(p)].filter(Boolean).join(", ")}\n\n</div>\n\n${neighbours(p, interviews, fileName)}${interviewBody(p, body)}`
}

// ---------- home page ----------
/** The Missions panel: the kinds of mission, each leading to the list with that button pressed, and what is in orbit now. */
function missionPanel() {
  const m = missions.summary()
  const page = href(destOf("Missions.md"))
  const most = Math.max(...m.kinds.map(([, , k]) => k))
  return `<div class="panel s-missions full"><h2><a href="${page}">Missions</a></h2><p class="sub">${m.total} programs Rocket Lab builds for, supplies or has proposed</p><div class="split"><ul class="bars">${m.kinds
    .map(([id, name, k]) => `<li><a href="${page}" data-no-popover="true" data-list-kind="${id}">${esc(name)}</a><i style="width:${((k / most) * 100).toFixed(1)}%"></i><b>${k}</b></li>`)
    .join("")}</ul><div><h3>In orbit now</h3><ul class="items">${m.flying
    .slice(0, 5)
    .map((x) => `<li><a href="${x.url}">${esc(x.name)}</a><span>${x.launched ? `Launched ${x.launched}` : "Launch date not confirmed"}</span></li>`)
    .join("")}</ul></div></div></div>`
}
function home() {
  const n = (x: number) => x.toLocaleString("en-US")
  const years = byYear(flown, (l) => l.date).reverse()
  const most = Math.max(...years.map(([, ls]) => ls.length))
  const newest = years.at(-1)![0]
  const meta = (l: (typeof flown)[0]) => `${flightName(flights.get(l.p)!)}, ${longDate(l.date)}`
  const readout = (l: (typeof flown)[0]) => `<b>${esc(l.name)}</b><span>${meta(l)}</span><span>${esc(l.customer)}</span>${l.ok ? "" : "<em>Launch failed</em>"}`
  const tile = (l: (typeof flown)[0]) =>
    `<a data-no-popover="true" class="tile${l.ok ? "" : " lost"}" href="${href(l.p.dest)}" data-name="${esc(l.name)}" data-meta="${meta(l)}" data-customer="${esc(l.customer)}"${l.ok ? "" : ' data-lost="1"'} aria-label="${esc(`${flightName(flights.get(l.p)!)}, ${l.name}${l.ok ? "" : ", launch failed"}`)}"><img src="./assets/patches/${l.no}.webp" alt=""></a>`
  const bars = years
    .map(([y, ls]) => {
      const lost = ls.filter((l) => !l.ok).length
      return `<button type="button" data-year="${y}" aria-pressed="${y === newest}" aria-label="${y}: ${ls.length} launches${lost ? `, ${lost} failed` : ""}"><span class="n">${ls.length}</span><span class="year-bar" style="--h:${(ls.length / most).toFixed(3)}">${lost ? `<i style="height:${((lost / ls.length) * 100).toFixed(1)}%"></i>` : ""}</span><span class="y"><span>${y.slice(0, 2)}</span>${y.slice(2)}</span></button>`
    })
    .join("")
  // Patches share a fixed area, so a busy year gets smaller patches instead of a taller page.
  const size = (k: number) => Math.round(Math.max(58, Math.min(128, Math.sqrt((1200 * 400) / k) * 0.84)))
  const small = (k: number) => (k <= 24 ? 68 : k <= 60 ? 54 : 44)
  const fleets = years
    .map(([y, ls]) => {
      const lost = ls.filter((l) => !l.ok).length
      return `<div class="fleet" data-year="${y}" style="--s:${size(ls.length)}px;--m:${small(ls.length)}px"${y === newest ? "" : " hidden"}><div class="fleet-head"><h2>${y}</h2><p>${ls.length} ${ls.length === 1 ? "launch" : "launches"}, ${lost ? `${lost} failed` : "no failures"}</p><div class="readout" aria-live="polite">${readout(ls.at(-1)!)}</div></div><div class="patches">${ls.map(tile).join("")}</div></div>`
    })
    .join("")

  const seen = new Set<string>()
  const news = newsItems.filter((p) => {
    const t = String(p.data.title ?? p.src).trim()
    return !seen.has(t) && seen.add(t)
  })
  const quarters = new Set(inDir("Financial/Quarterly Reports").map(fileName).filter((f) => /^\d{4} Q\d$/.test(f)))
  const qYears = [...new Set([...quarters].map((q) => q.slice(0, 4)))].sort().reverse()
  const words = interviews.reduce((s, p) => s + p.body.split(/\s+/).length, 0)
  const guests = tally(interviews.flatMap((p) => list(p.data.insider).map(label))).slice(0, 6)
  const customers = tally(flown.flatMap((l) => list(l.p.data.customer).filter((c) => c.includes("[[")).map((c) => c.replace(/\[\[([^\]|#]+).*\]\]/, "$1")))).slice(0, 8)
  const types = tally(inDir("Filings").map((p) => p.src.split("/")[2]).filter((t) => t && !t.endsWith(".md")).map((t) => t.replace("13G + 13D", "13G+13D"))).slice(0, 6)
  const filed = inDir("Filings").filter((p) => p.src.split("/").length > 3).length
  const find = (f: string) => pages.find((p) => p.src === f)
  const to = (f: string) => href(destOf(f))
  const head = (f: string, name: string, sub: string) => `<h2><a href="${to(f)}">${name}</a></h2><p class="sub">${sub}</p>`
  const item = (p: Page, title: string, date: unknown) => `<li><a href="${href(p.dest)}">${esc(title)}</a><span>${longDate(date)}</span></li>`
  const bar = (name: string, k: number, max: number, link?: string) =>
    `<li>${link ? `<a href="${link}">${esc(name)}</a>` : `<span>${esc(name)}</span>`}<i style="width:${((k / max) * 100).toFixed(1)}%"></i><b>${k}</b></li>`
  const hw = (dir: string, names: string[]) =>
    `<div><h3>${dir}</h3>${names.map((x) => [x, pages.find((p) => p.src.startsWith("Hardware/") && fileName(p) === x)] as const).filter(([, p]) => p).map(([x, p]) => `<a href="${href(p!.dest)}">${x}</a>`).join("")}</div>`

  return `---
title: RKLB Wiki
description: "An open archive of Rocket Lab's launches, SEC filings, interviews and news releases."
---
<section class="hero">
<div class="top">
<div><h1>The Rocket&nbsp;Lab archive</h1><p class="tally">${n(flown.length)} launches, ${n(filed)} SEC filings, ${n(interviews.length)} interviews and ${n(newsItems.length)} news releases.</p></div>
<div class="years-box"><div class="years" role="group" aria-label="Launches by year">${bars}</div><p class="years-cap">Launches by year. Pick a year to see its patches.</p></div>
</div>
${lists.now()}
${fleets}
<p class="all"><a href="${to("Launches.md")}">See all ${flown.length} launches in one list</a></p>
</section>
<p class="newhere"><span>Rocket Lab on one page: what it builds, launches and operates, with the numbers.</span><a href="./rocket-lab">Company overview</a></p>
<section class="panels">
<div class="panel s-filings wide">${head("SEC Filings (All).md", "SEC filings", `${n(filed)} documents since 2020, readable in the page`)}<div class="split filed"><div><h3>Most common types</h3><ul class="bars">${types.map(([t, k]) => bar(t, k, types[0][1])).join("")}</ul></div><div>${filings.homeSales()}</div></div></div>
<div class="panel s-money">${head("Earnings Calls.md", "Quarterly reports", "Results, charts and the call for every quarter")}<div class="quarters">${qYears
    .map((y) => `<b>${y}</b>${[1, 2, 3, 4].map((q) => (quarters.has(`${y} Q${q}`) ? `<a href="${to(`Financial/Quarterly Reports/${y} Q${q}.md`)}" aria-label="${y} Q${q}">Q${q}</a>` : "<span></span>")).join("")}`)
    .join("")}</div></div>
<div class="panel s-interviews wide">${head("Interviews.md", "Interviews", `${interviews.length} conversations, ${n(Math.round(words / 1000) * 1000)} words of transcript`)}
<div class="split"><ul class="guests">${guests
    .map(([g, k]) => `<li><a href="${people.has(g) ? href(people.get(g)!.dest) : to("Interviews.md")}">${portrait(g) ? `<img src="${portrait(g)}" alt="">` : ""}<b>${esc(g)}</b><span>${k} ${k === 1 ? "interview" : "interviews"}</span></a></li>`)
    .join("")}</ul><ul class="items">${interviews.slice(0, 4).map((p) => item(p, fileName(p), p.data.date)).join("")}</ul></div></div>
<div class="panel s-news">${head("News.md", "News", `${newsItems.length} releases, linked to their missions`)}<ul class="items">${news.slice(0, 4).map((p) => item(p, newsTitle(p), p.data.published)).join("")}</ul></div>
<div class="panel s-org wide">${head("Partners.md", "Partners", `${inDir("Organization/Partners").length} customers and suppliers. Most flown:`)}<ul class="bars">${customers
    .map(([c, k]) => bar(c, k, customers[0][1], find(`Organization/Partners/${c}.md`) ? to(`Organization/Partners/${c}.md`) : undefined))
    .join("")}</ul></div>
<div class="panel s-hardware">${head("Hardware.md", "Hardware", "What Rocket Lab builds")}<div class="kit">${hw("Rockets", ["Electron", "HASTE", "Neutron"])}${hw("Engines", ["Rutherford", "Curie", "Archimedes"])}${hw("Spacecraft", ["Photon", "Pioneer", "Explorer", "Lightning", "Flatellite"])}${hw("Satellite parts", ["Frontier Radio", "STARRAY", "Motorized Lightband", "12 Nms Reaction Wheel", "ST-16RT2 Star Tracker"])}</div></div>
${missionPanel()}
</section>
`
}

// ---------- write ----------
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(path.join(out, "assets/patches"), { recursive: true })
fs.mkdirSync(cache, { recursive: true })

// ---------- redirects from the old Obsidian Publish addresses ----------
/** Pages renamed or removed since the move: old vault path -> the page that replaced it. */
const MOVED: Record<string, string> = {
  "Missions/Viasat Echo.md": "Missions/Maxwell.md",
  "Organization/Partners/Orora Technlogies.md": "Organization/Partners/OroraTech.md",
  "Organization/Partners/Immersat Government.md": "Organization/Partners/Inmarsat Government.md",
  "Organization/People/Cristophe Mandy.md": "Organization/People/Christophe Mandy.md",
  "Launch/Launches/086 - HASTE 8.md": "Launch/Launches/086 - Bubbles.md",
  "Interviews/Miles 0'Brien - Peter Beck Interview.md": "Interviews/Miles O'Brien - Peter Beck Interview.md",
  "News/Rocket Lab Brings Forward Earth Observation Launch for KAIST, Liftoff Scheduled for Tomorrow 1.md":
    "News/Rocket Lab Brings Forward Earth Observation Launch for KAIST, Liftoff Scheduled for Tomorrow.md",
  "News/Rocket Lab Successfully Launches for iQPS, Ends 2025 with 21 Launches and 100% Mission Succes.md":
    "News/Rocket Lab Successfully Launches for iQPS, Ends 2025 with 21 Launches and 100% Mission Success.md",
  "Filings/2024/8-K/1-04-23 8-K - Material Definitive Agreement.md": "Filings/2024/8-K/1-04-24 8-K - Material Definitive Agreement.md",
  "Filings/2022/13G+13D/11-18-23 SC 13DA - Bessemer Venture Partners.md": "Filings/2022/13G+13D/11-18-22 SC 13DA - Bessemer Venture Partners.md",
  "Filings/2021/Form 3/9-07-22 Form 3 - Bessemer Venture Partners.md": "Filings/2021/Form 3/9-07-21 Form 3 - Bessemer Venture Partners.md",
  "Filings/2024/13G+13D/11-04-24 SC 13GA - The Vanguard Group.md": "Filings/2024/13G+13D/11-12-24 SC 13GA - The Vanguard Group.md",
  "Filings/2025/8-K/01-07-2025 8-K - Preferred Stock Exchange with The Equatorial Trust.md": "Filings/2025/8-K/01-10-25 8-K - Preferred Stock Exchange with The Equatorial Trust.md",
  "Filings/2025/13G + 13D/01-07-25 13D - Preferred Stock Exchange and Ownership Details.md": "Filings/2025/13G + 13D/01-10-25 13D - Preferred Stock Exchange and Ownership Details.md",
  "Filings/2022/Form 4/3-16-22 Form 4 - Bessemer Venture Partners.md": "Filings/2022/Form 4/3-07-22 Form 4 - Bessemer Venture Partners.md",
  "Filings/2023/Form 3/11-02-23 Form 3 - Nina Armagno.md": "Filings/2023/Form 3/11-01-23 Form 3 - Nina Armagno.md",
  "Filings/2023/Form 4/11-02-23 Form 4 - Nina Armagno.md": "Filings/2023/Form 4/11-01-23 Form 4 - Nina Armagno.md",
  "Organization/Partners/Geost.md": "Organization/Subsidiaries/Geost.md",
  "Organization/Partners/Mynaric.md": "Organization/Subsidiaries/Mynaric.md",
}
/** Pages moved since the new website opened: the address they had on it -> the page now. */
const MOVED_HERE: Record<string, string> = {
  "Missions/Viasat Echo.md": "Missions/Maxwell.md",
  "Organization/Partners/Geost.md": "Organization/Subsidiaries/Geost.md",
  "Organization/Partners/Mynaric.md": "Organization/Subsidiaries/Mynaric.md",
  "Organization/Partners/Iridium.md": "Organization/Subsidiaries/Iridium.md",
  "Launch/Launches/105 - BlackSky Gen-3 7.md": "Launch/Launches/105 - The Fast And The Curious.md",
}
/** A page's first address in the vault, from MOVED_HERE. Its short link is worked out from it, so renaming a page keeps the link. */
const RENAMED = Object.entries(MOVED_HERE)
const firstPath = (p: { src: string }) => RENAMED.find(([, to]) => to === p.src)?.[0] ?? p.src
// the folder "Contracts & Vehicles" became "Contracts" on 2026-12-19: every old address forwards
for (const p of pages) {
  if (p.src !== "Contracts.md" && !p.src.startsWith("Contracts/")) continue
  const old = p.src.replace(/^Contracts/, "Contracts & Vehicles")
  MOVED[old] = p.src
  MOVED_HERE[old] = p.src
}
/** The address Obsidian Publish used: spaces become +, and "&" and "," become %26 and %2C. */
const oldUrl = (src: string) =>
  "/" + src.replace(/\.md$/, "").split("/").map((s) => encodeURIComponent(s).replace(/%20/g, "+")).join("/")
const newUrl = (dest: string) => "/" + encodeURI(slug(dest).replace(/(^|\/)index$/, "$1"))
/** Pages that were on Obsidian Publish when the site moved. Newer pages never had an old address, so they need no redirect. */
const oldPages = new Set(fs.readFileSync("old-pages.txt", "utf8").split("\n").filter(Boolean))
const redirects: string[] = []
const redirected = new Set<string>()
const looseRedirects: string[] = [] // the same addresses with a plain "&" or ",", as some apps rewrite them
const redirect = (src: string, to: string) => {
  const from = oldUrl(src)
  // Cloudflare refuses to publish a list that has the same address twice
  if (from === to || redirected.has(from)) return
  redirected.add(from)
  redirects.push(`${from} ${to} 301`)
  const loose = from.replace(/%2C/g, ",").replace(/%26/g, "&")
  if (loose !== from) looseRedirects.push(`${loose} ${to} 301`)
}
for (const [from, to] of Object.entries(MOVED)) {
  const page = pages.find((p) => p.src === to)
  if (page) redirect(from, newUrl(page.dest))
  else console.warn("MOVED points to a page that does not exist:", to)
}

const filings = createFilings(pages, {
  url: newUrl,
  portrait: (name) => portrait(name).replace(/^\./, ""),
  files: files.filter((f) => !f.endsWith(".md")),
  size: (f) => fs.statSync(path.join(vault, f)).size,
})
const launchPages = createLaunches(pages, {
  url: newUrl,
  place: (name) => locations.placeFor(name),
  patches: new Map(launches.filter((l) => l.patch).map((l) => [l.p.src, webpName(l.patch![1])])),
  flights,
  taken: filings.takenCodes,
})
// the shares of every other page (scripts/share.ts). Their short codes come after those of the filings and launches
const shares = createShares(filings.takenCodes)
const lists = createLists({
  pages,
  url: newUrl,
  slug,
  interviews,
  news: newsItems,
  portrait: (name) => portrait(name).replace(/^\./, ""),
  launches,
  filings,
})
const launchLists = createLaunchLists({ url: newUrl, flights, launches, pages, shares })
// The file name of a page's small picture. "+" and Greek letters are spelled out, so ZTJ, ZTJ+ and ZTJ-Ω get a picture each.
const GREEK: Record<string, string> = { α: "alpha", β: "beta", γ: "gamma", δ: "delta", ω: "omega" }
const thumbOwners = new Map<string, string>() // folder/file -> the page that has it
function thumbName(folder: string, p: { src: string }): string {
  const base = fileName(p as any)
    .toLowerCase()
    .replace(/\+/g, "-plus")
    .replace(/[αβγδω]/g, (c) => `-${GREEK[c]}`)
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  for (let n = 1; ; n++) {
    const file = `${base}${n > 1 ? `-${n}` : ""}.webp`
    const owner = thumbOwners.get(`${folder}/${file}`)
    if (!owner || owner === p.src) {
      thumbOwners.set(`${folder}/${file}`, p.src)
      return file
    }
  }
}
const missionPictures = new Map<string, string>() // file in assets/missions -> image in the vault
const missions = createMissions(pages, {
  url: newUrl,
  shares,
  key: firstPath,
  thumb: (p, picture) => {
    const img = imagePath.get(path.basename(picture).toLowerCase())
    if (!img) return ""
    const file = thumbName("missions", p)
    missionPictures.set(file, img)
    return `/assets/missions/${file}`
  },
})
const contracts = createContracts(pages, { url: newUrl, launches, shares, key: firstPath })
const capital = createCapital(pages, { url: newUrl })
const overview = createOverview(pages, { url: newUrl, launches })
// the Satellite tracker: a live globe of the Iridium constellation and of what Rocket Lab has launched, from the launch and mission pages
const tracker = await createTracker(pages, { url: newUrl, launches })
const thumbs = new Map<string, string>() // file in assets/hardware -> image in the vault
const hardware = createHardware(pages, {
  url: newUrl,
  shares,
  clean: (p, body) => clean({ ...p, body }),
  thumb: (p) => {
    const img = imagePath.get(hardwarePictures.get(p.src)?.toLowerCase() ?? "")
    if (!img) return ""
    const file = thumbName("hardware", p)
    thumbs.set(file, img)
    return `/assets/hardware/${file}`
  },
  launches,
  intro: INTRO,
})
const hardwarePictures = new Map(hardware.pictures().map(([p, img]) => [p.src, img]))
// the Neutron build status page, and the banner that leads to it from the Neutron page
const buildStatus = createBuildStatus(pages, { url: newUrl, shares, clean: (p, body) => clean({ ...p, body }) })
// the Electron upgrade simulator, and the banner that leads to it from the Electron page
const upgrade = createUpgrade(pages, { url: newUrl, clean: (p, body) => clean({ ...p, body }) })
const placePictures = new Map<string, string>() // file in assets/locations -> image in the vault
const locations = createLocations(pages, {
  url: newUrl,
  clean: (p, body) => clean({ ...p, body }),
  thumb: (p, picture) => {
    const img = imagePath.get(picture.toLowerCase())
    if (!img) return ""
    const file = thumbName("locations", p)
    placePictures.set(file, img)
    return `/assets/locations/${file}`
  },
  launches,
})
const logos = new Map<string, string>() // file in assets/logos -> image in the vault
const organization = createOrganization(pages, {
  url: newUrl,
  portrait: (name) => portrait(name).replace(/^\./, ""),
  logo: (p) => {
    const img = imagePath.get(imageOf(p)?.toLowerCase() ?? "")
    if (!img) return ""
    const file = fileName(p).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-") + ".webp"
    logos.set(file, img)
    return `/assets/logos/${file}`
  },
  clean: (p, body) => clean({ ...p, body }),
  launches: launches.map((l) => ({ ...l, patch: l.patch ?? true })), // a launch without a patch has a badge in the same place
  interviews,
  news: newsItems,
  filed: filings.filed,
  holdings: filings.holdings,
  fleet: tracker.fleet,
})
/** Addresses on this website that now lead somewhere else: [from, to]. */
const forwards: [string, string][] = []
const searchable: Parameters<typeof searchFiles>[0] = []
for (const p of pages) {
  const dest = path.join(out, p.dest)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  // lists that another page replaces on the website. The notes stay in the vault.
  const replaced = REPLACED.find(([test]) => test.test(p.src))
  if (replaced) {
    const to = "/" + encodeURI(replaced[1](p.src.match(/\d{4}/)?.[0] ?? ""))
    forwards.push([newUrl(p.dest), to])
    if (oldPages.has(p.src)) redirect(p.src, to)
    continue
  }
  if (p.src === "Home.md") {
    fs.writeFileSync(dest, home())
    redirects.push("/Home / 301")
    continue
  }
  let body = organization.applies(p) || launchLists.applies(p) || lists.applies(p) || hardware.applies(p) || buildStatus.applies(p) || upgrade.applies(p) || locations.applies(p) || capital.isList(p) || overview.applies(p) || tracker.applies(p) ? "" : clean(p)
  const data = { ...p.data }
  data.title = String(data.title ?? path.basename(p.src, ".md")).trim()
  if (p.src.startsWith("Launch/Launches/")) {
    body = launchPages.build(p, body, data)
    if (!/^[12]/.test(String(data.launch_date))) delete data.launch_date
    else data.date = String(data.launch_date).slice(0, 10)
  } else if (launchLists.applies(p)) body = launchLists.build(p, data)
  else if (lists.applies(p)) body = lists.build(p)
  else if (earnings.applies(p)) body = earnings.build(p, body, data)
  else if (filings.applies(p)) body = filings.build(p, data)
  else if (organization.applies(p)) {
    body = organization.build(p, data)
    // a company Rocket Lab owns also gets "In the archive": the filings, reports, news and interviews that mention it
    if (p.src.startsWith("Organization/Subsidiaries/")) body = lists.grow(p, body, true)
  }
  else if (p.src.startsWith("Interviews/")) body = interviewPage(p, body)
  else if (p.src.startsWith("News/")) {
    body = neighbours(p, newsItems, newsTitle) + newsPage(p, body)
    if (data.published) data.date = String(data.published).slice(0, 10)
  }
  // the Company overview is drawn from the rest of the archive
  else if (overview.applies(p)) body = overview.build(p, data)
  // the Satellite tracker is drawn from the launch, mission and location pages
  else if (tracker.applies(p)) body = tracker.build(p, data)
  // Acquisitions gets its charts from the pages of the companies, and the raises that paid for them
  else if (p.src === "Acquisitions.md") body = lists.acquisitions(capital.acquisitions(body))
  // a raise page ends with "In the archive" too; the list does not
  else if (capital.applies(p)) body = capital.isList(p) ? capital.build(p, body, data) : lists.grow(p, capital.build(p, body, data))
  // the Neutron build status page is drawn from its note: a part-by-part drawing, with the history of each part
  else if (buildStatus.applies(p)) body = buildStatus.build(p, data)
  // the Electron upgrade simulator is drawn from the numbers in its note
  else if (upgrade.applies(p)) body = upgrade.build(p, data)
  else if (hardware.applies(p)) {
    body = hardware.build(p, data)
    // the Neutron page gets a banner that leads to its build status
    if (buildStatus.isRocket(p)) body = buildStatus.banner(body)
    // the Electron page gets one that leads to the upgrade simulator
    if (upgrade.isRocket(p)) body = upgrade.banner(body)
    // every hardware page ends with "In the archive": the launches, news and filings that link to it
    // a rocket's page already shows its launches as patches
    if (p.src !== "Hardware.md") body = lists.grow(p, body, true, p.src.startsWith("Hardware/Launch Vehicles/") ? ["Launches"] : [])
  }
  else if (locations.applies(p)) {
    body = locations.build(p, data)
    // every location ends with "In the archive". Its launches are already there as patches, and the places near it as cards
    if (locations.isItem(p)) body = lists.grow(p, body, true, ["Launches", "Locations"])
  }
  // a mission page ends with "In the archive" too; the list does not
  else if (missions.applies(p)) body = p.src === "Missions.md" ? missions.build(p, body, data) : lists.grow(p, missions.build(p, body, data))
  // a contract page ends with "In the archive" too; its launches are already there as boxes
  else if (contracts.applies(p)) body = contracts.isList(p) ? contracts.build(p, body, data) : lists.grow(p, contracts.build(p, body, data), false, ["Launches"])
  else body = lists.grow(p, body)
  // beside each satellite's tracker link, a link that opens the Satellite tracker with that satellite chosen
  if (!tracker.applies(p)) body = tracker.link(body)
  // pages without a real date would otherwise show the build date
  if (!/^(\d{4}-|[A-Z][a-z]+ \d)/.test(String(data.date ?? ""))) data.cssclasses = [...list(data.cssclasses), "undated"]
  // keep dates in tables on one line
  body = body.replace(/^\|.*$/gm, (row) => row.replace(/(?<=\| *)(\d{4}-\d\d-\d\d(?: \d\d:\d\d)?|[A-Z][a-z]+ \d{1,2}, \d{4})(?= *\|)/g, '<span class="nw">$1</span>'))
  const when = data.date instanceof Date ? data.date.toISOString() : String(data.date ?? "")
  searchable.push({ slug: slug(p.dest), title: data.title, date: (when.match(/^\d{4}-\d\d-\d\d/) ?? [""])[0], body: p.body })
  fs.writeFileSync(dest, `---\n${YAML.stringify(data)}---\n${fixLinks(body)}`)
  if (oldPages.has(p.src)) redirect(p.src, newUrl(p.dest))
}

for (const [file, title, body] of lists.extra()) {
  if (pages.some((p) => p.dest === file)) continue // a note with this address wins
  searchable.push({ slug: slug(file), title, date: "", body: "" })
  fs.mkdirSync(path.join(out, path.dirname(file)), { recursive: true })
  fs.writeFileSync(path.join(out, file), `---\n${YAML.stringify({ title, cssclasses: ["undated"] })}---\n${body}\n`)
}

for (const f of files.filter((f) => !f.endsWith(".md") && !IMAGE.test(f))) {
  const dest = path.join(out, f)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  try {
    // Cloudflare refuses files over 25 MB; a smaller copy in ./overrides is used instead
    const small = path.join("overrides", path.basename(f))
    fs.linkSync(fs.existsSync(small) ? path.resolve(small) : path.join(vault, f), dest)
  } catch {
    fs.copyFileSync(path.join(vault, f), dest)
  }
}

fs.mkdirSync(path.join(out, "assets/search"), { recursive: true })
for (const [name, data] of Object.entries(searchFiles(searchable))) fs.writeFileSync(path.join(out, "assets/search", name), JSON.stringify(data))

let before = 0
let after = 0
for (const f of images) {
  const src = path.join(vault, f)
  const name = webpName(path.basename(f))
  const cached = path.join(cache, name)
  if (!fs.existsSync(cached)) {
    try {
      await sharp(src, { animated: /\.gif$/i.test(f) })
        .rotate()
        .resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(cached)
    } catch (e) {
      console.warn("could not convert image:", f, String(e).slice(0, 90))
      continue
    }
  }
  const dest = path.join(out, path.dirname(f), name)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(cached, dest)
  before += fs.statSync(src).size
  after += fs.statSync(cached).size
}
for (const l of launches) {
  const svg = l.patch ? "" : emblemSvg(flights.get(l.p)!)
  const cached = path.join(cache, l.patch ? `patch-${l.no}.webp` : `badge-${createHash("md5").update(svg).digest("hex")}.webp`)
  if (!fs.existsSync(cached) && !l.patch) await sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile(cached)
  else if (!fs.existsSync(cached) && l.patch)
    await sharp(path.join(vault, imagePath.get(l.patch[1].toLowerCase())!))
      .ensureAlpha()
      .trim()
      .resize(160, 160, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 84 })
      .toFile(cached)
  fs.copyFileSync(cached, path.join(out, "assets/patches", `${l.no}.webp`))
}
fs.mkdirSync(path.join(out, "assets/people"), { recursive: true })
for (const [name, file] of portraits) {
  const cached = path.join(cache, "photo-" + file)
  if (!fs.existsSync(cached))
    await sharp(path.join(vault, imagePath.get(portraitOf(name)!.toLowerCase())!))
      .resize(420, 420, { fit: "cover", position: "top" })
      .webp({ quality: 82 })
      .toFile(cached)
  fs.copyFileSync(cached, path.join(out, "assets/people", file))
}
// the share pictures of the Form 4 and Form 144 pages, with the person's photo from above,
// of the launch pages, with the mission patch (or badge) from above, and of every other page with a Share button (scripts/share.ts)
{
  const started = Date.now()
  const cards = [...filings.cards(), ...launchPages.cards(), ...shares.cards()]
  for (const c of cards) {
    if (!c.emblem) continue
    const patch = launches.find((l) => l.no === c.emblem)
    const svg = patch && !patch.patch ? emblemSvg(flights.get(patch.p)!) : ""
    const cached = patch && path.join(cache, patch.patch ? `patch-${patch.no}.webp` : `badge-${createHash("md5").update(svg).digest("hex")}.webp`)
    c.emblem = cached && fs.existsSync(cached) ? `data:image/png;base64,${(await sharp(cached).resize(160, 160, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()).toString("base64")}` : undefined
  }
  for (const c of cards) {
    // a mission's photo, cut to the shape of its panel
    const file = c.picture && imagePath.get(c.picture.toLowerCase())
    // a table or a diagram on white paper can't be read at this size, so only photos and renderings are used
    const flat = file && sharp(path.join(vault, file)).flatten({ background: "#fff" }).toColourspace("srgb")
    const corner = flat ? await flat.clone().extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer() : [0]
    const average = flat ? await flat.clone().resize(1, 1, { fit: "fill" }).raw().toBuffer() : [0]
    c.picture = file && Math.min(...corner) < 240 && Math.min(...average) < 200 ? `data:image/jpeg;base64,${(await sharp(path.join(vault, file)).rotate().resize(740, 440, { fit: "cover", position: "attention" }).flatten({ background: "#fff" }).jpeg({ quality: 88 }).toBuffer()).toString("base64")}` : undefined
  }
  const photos = new Map<string, string>() // person -> small photo, made once per person
  for (const c of cards) {
    if (!c.who) continue
    const name = c.who.photo ?? ""
    const file = portraits.get(name)
    if (file && !photos.has(name)) photos.set(name, `data:image/png;base64,${(await sharp(path.join(cache, "photo-" + file)).resize(184, 184).png().toBuffer()).toString("base64")}`)
    c.who.photo = photos.get(name)
  }
  const twice = cards.map((c) => c.file).filter((f, i, all) => all.indexOf(f) !== i)
  if (twice.length) console.warn("two share pictures would have the same name:", twice.join(", "))
  const { made, fetched } = await renderCards(cards, cache, path.join(out, "assets/share"), (s) => createHash("md5").update(s).digest("hex"))
  console.log(`${cards.length} share pictures: ${made} drawn, ${fetched} downloaded, the rest already here, in ${((Date.now() - started) / 1000).toFixed(1)} s`)
}
// the site's own preview picture, for every page without one of its own (Head.tsx):
// the archive's counts and the newest mission patches, drawn fresh on every build
{
  const latest = flown.filter((l) => l.patch).slice(-9)
  const patches: string[] = []
  for (const l of latest) {
    const cached = path.join(cache, `patch-${l.no}.webp`)
    if (fs.existsSync(cached)) patches.push(`data:image/png;base64,${(await sharp(cached).resize(160, 160, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()).toString("base64")}`)
  }
  const n = (x: number) => x.toLocaleString("en-US")
  await renderSiteCard(
    {
      title: "RKLB Wiki",
      lede: "An open archive of Rocket Lab's launches, SEC filings, interviews and news releases.",
      patches,
      tiles: [
        { label: "Launches", value: n(flown.length) },
        { label: "SEC filings", value: n(inDir("Filings").filter((p) => p.src.split("/").length > 3).length) },
        { label: "Interviews", value: n(interviews.length) },
        { label: "News releases", value: n(newsItems.length) },
      ],
    },
    path.join(out, "assets/share/site.png"),
  )
}
fs.mkdirSync(path.join(out, "assets/hardware"), { recursive: true })
for (const [file, img] of thumbs) {
  // the small pictures on the Hardware list: the whole picture, on the color of its own corner
  const cached = path.join(cache, "hardware-" + file)
  if (!fs.existsSync(cached)) {
    const whole = sharp(path.join(vault, img)).rotate().ensureAlpha()
    const px = await whole.clone().raw().toBuffer()
    const [r, g, b, alpha] = [px[0], px[1], px[2], px[3]]
    const background = alpha > 200 ? { r, g, b } : { r: 255, g: 255, b: 255 }
    await whole.flatten({ background }).resize(480, 360, { fit: "contain", background }).webp({ quality: 82 }).toFile(cached)
  }
  fs.copyFileSync(cached, path.join(out, "assets/hardware", file))
}
// what the Satellite tracker downloads when it is opened: the satellites, the coastlines of its globe and its program
tracker.write(path.join(out, "assets/orbits"))
// the program of the Electron upgrade simulator, downloaded when that page is opened
upgrade.write(path.join(out, "assets/upgrade"))
// the coastlines for the maps on the Locations pages: drawn once by scripts/map/make-map.mjs, and copied as they are
fs.mkdirSync(path.join(out, "assets/map"), { recursive: true })
fs.copyFileSync(path.resolve("scripts/map/land.svg"), path.join(out, "assets/map/land.svg"))
fs.mkdirSync(path.join(out, "assets/locations"), { recursive: true })
for (const [file, img] of placePictures) {
  // the small pictures on the Locations list: the middle of the picture, all the same shape
  const cached = path.join(cache, "location-" + createHash("md5").update(img).digest("hex").slice(0, 8) + "-" + file)
  if (!fs.existsSync(cached)) await sharp(path.join(vault, img)).rotate().resize(600, 450, { fit: "cover", position: "attention" }).webp({ quality: 80 }).toFile(cached)
  fs.copyFileSync(cached, path.join(out, "assets/locations", file))
}
fs.mkdirSync(path.join(out, "assets/missions"), { recursive: true })
for (const [file, img] of missionPictures) {
  // the small pictures on the Missions list: the middle of the picture, all the same shape
  const cached = path.join(cache, "mission-" + createHash("md5").update(img).digest("hex").slice(0, 8) + "-" + file)
  if (!fs.existsSync(cached)) await sharp(path.join(vault, img)).rotate().resize(336, 252, { fit: "cover", position: "attention" }).webp({ quality: 80 }).toFile(cached)
  fs.copyFileSync(cached, path.join(out, "assets/missions", file))
}
fs.mkdirSync(path.join(out, "assets/logos"), { recursive: true })
for (const [file, img] of logos) {
  const cached = path.join(cache, "logo-" + file)
  if (!fs.existsSync(cached)) {
    // every logo gets the same shape, and its own background colour is spread to the edges
    const whole = sharp(path.join(vault, img)).rotate().ensureAlpha()
    const { data: px, info } = await whole.clone().raw().toBuffer({ resolveWithObject: true })
    const at = (Math.min(4, info.height - 1) * info.width + Math.min(4, info.width - 1)) * 4
    const [r, g, b, alpha] = [px[at], px[at + 1], px[at + 2], px[at + 3]]
    const background = alpha > 200 ? { r, g, b } : { r: 255, g: 255, b: 255 }
    const flat = await whole.flatten({ background }).png().toBuffer()
    const edge = Math.min(info.width, info.height) > 60 ? 3 : 0 // drops a thin frame drawn round some logos
    const inner = await sharp(flat).extract({ left: edge, top: edge, width: info.width - 2 * edge, height: info.height - 2 * edge }).png().toBuffer()
    const cropped = await sharp(inner).trim({ background, threshold: 12 }).png().toBuffer().catch(() => inner)
    await sharp(cropped)
      .resize(460, 220, { fit: "contain", background })
      .extend({ top: 40, bottom: 40, left: 40, right: 40, background })
      .webp({ quality: 84 })
      .toFile(cached)
  }
  fs.copyFileSync(cached, path.join(out, "assets/logos", file))
}
// Every rule is kept: scripts/redirects.ts later puts the few that must come before a page in _redirects,
// and the rest in redirects.json for the redirect helper (worker/index.ts), which has no limit.
// folders without a page of their own, and tags, lead to the list on the same topic
const withPage = new Set([...pages.map((p) => p.dest), ...lists.extra().map(([file]) => file)].filter((d) => d.endsWith("/index.md")).map((d) => path.dirname(d)))
const parents = new Set<string>()
for (const p of pages) for (let d = path.dirname(p.dest); d !== "."; d = path.dirname(d)) parents.add(d)
for (const d of parents) if (!withPage.has(d)) forwards.push([newUrl(d + "/index.md").replace(/\/$/, ""), "/" + encodeURI(forwardOf(slug(d + "/index.md").replace(/\/index$/, "")))])
for (const [from, to] of Object.entries(MOVED_HERE)) {
  const page = pages.find((p) => p.src === to)
  if (page) forwards.push([newUrl(from), newUrl(page.dest)])
  else console.warn("MOVED_HERE points to a page that does not exist:", to)
}
for (const [tag, to] of Object.entries(TAGS)) forwards.push([`/tags/${tag}`, "/" + encodeURI(to)])
// short links for sharing, such as /s/k7m2xq9 (scripts/filings.ts). /s/ is kept for them: no page may live there.
if (pages.some((p) => /^s\//i.test(p.dest))) console.warn("a page is in a folder named s, which is kept for short links")
for (const [code, to] of [...filings.shortLinks(), ...launchPages.shortLinks(), ...shares.shortLinks()]) forwards.push([`/s/${code}`, to])
const forwarded = forwards.flatMap(([from, to]) => [`${from} ${to} 301`, `${from}/ ${to} 301`])
redirects.push(...forwarded, ...looseRedirects)
// tags without a page of their own lead to News: the redirect helper does that, in place of a rule with a *
fs.writeFileSync("redirects.txt", redirects.join("\n") + "\n")
const mb = (x: number) => (x / 2 ** 20).toFixed(0) + " MB"
console.log(`${pages.length} pages, ${flown.length} flights, ${images.length} images (${mb(before)} -> ${mb(after)}), ${redirects.length} redirects`)
console.log(`${tables.built} Dataview tables built${tables.failed ? `, ${tables.failed} FAILED (see the warnings above)` : ""}`)
