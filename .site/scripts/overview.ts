/**
 * Builds the Company overview (`Rocket Lab.md`): what Rocket Lab builds, launches and operates, on one page.
 *
 * Nothing on it is typed twice. It is drawn on every build from the rest of the archive:
 * - the key numbers: the launch pages, the newest quarterly reports, the location and subsidiary pages
 * - "How the pieces fit": the groups of `Hardware.md`, the `subsidiary` of each hardware page, the mission and location pages
 * - "Rockets to scale": the `## Specifications` table of Electron, HASTE and Neutron
 * - "Numbers over time": the launch pages and the quarterly report properties
 * - the timeline: the launch pages, the subsidiary pages (`acquired`), the public listing (Financial/Capital Raises),
 *   and the few dated lines under `## Timeline` in `Rocket Lab.md` for what is older than the archive.
 * The note's `headline` is the introduction. The rules are in CLAUDE.md under "Company overview".
 */
import path from "node:path"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Launch = { p: Page; no: string; name: string; date: string; flown: boolean; ok: boolean; vehicle: string }
type Site = { url: (dest: string) => string; launches: Launch[] }

export const OVERVIEW = "Rocket Lab.md"
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const list = (v: unknown): string[] => (v == null || v === "" ? [] : Array.isArray(v) ? v.flat(3).map(String) : [String(v)])
const fileName = (p: Page) => path.basename(p.src, ".md")
const targets = (v: unknown) => list(v).flatMap((s) => [...s.matchAll(/\[\[([^\]|#]+)/g)].map((m) => m[1].trim()))
const plain = (s: string) => s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/\*\*/g, "").replace(/\\\$/g, "$").trim()
const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "").trim().slice(0, 10))
const day = (v: unknown): string => {
  const m = iso(v).match(/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?/)
  if (!m) return iso(v)
  return m[3] ? `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}` : m[2] ? `${MONTHS[+m[2] - 1]} ${m[1]}` : m[1]
}
const short = (v: unknown) => day(v).replace(/, \d{4}$/, "").replace(/ \d{4}$/, "")
const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : null)
const n = (x: number) => Math.round(x).toLocaleString("en-US")
const money = (x: number) => (x >= 1000 ? `$${(x / 1000).toFixed(2)} B` : `$${x.toFixed(x >= 100 ? 0 : 1)} M`)
const many = (k: number, one: string, more = one + "s") => `${n(k)} ${k === 1 ? one : more}`
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

export function createOverview(pages: Page[], site: Site) {
  const byName = new Map(pages.map((p) => [fileName(p).toLowerCase().replace(/\.$/, ""), p]))
  const find = (name: string) => byName.get(name.trim().toLowerCase().replace(/\.$/, ""))
  const a = (p: Page, shown: string, more = "") => `<a href="${esc(site.url(p.dest))}"${more}>${shown}</a>`
  const link = (name: string, shown = name) => (find(name) ? a(find(name)!, esc(shown)) : esc(shown))
  const go = (address: string, text: string) => `<a href="/${encodeURI(address)}">${esc(text)}</a>`
  const inDir = (d: string) => pages.filter((p) => p.src.startsWith(d + "/"))
  const flown = site.launches.filter((l) => l.flown).sort((x, y) => x.date.localeCompare(y.date))
  const quarters = inDir("Financial/Quarterly Reports").filter((p) => /^\d{4} Q\d$/.test(fileName(p)) && num(p.data.revenue_gaap) !== null).sort((x, y) => fileName(x).localeCompare(fileName(y)))
  const bought = inDir("Organization/Subsidiaries").filter((p) => p.data.acquired).sort((x, y) => iso(x.data.acquired).localeCompare(iso(y.data.acquired)))
  const places = inDir("Locations")
  const missions = inDir("Missions")
  const short2 = (p: Page) => fileName(p).replace(/ \(PSC\)$/, "").replace(/ (Inc|Technologies|Corporation|Limited|Interplanetary|Space Systems)\.?$/, "")
  const legend = (items: [string, string][]) => `<p class="k-legend">${items.map(([cls, name]) => `<span><i class="${cls}"></i>${esc(name)}</span>`).join("")}</p>`
  const vehicleOf = (l: Launch) => (/HASTE/i.test(l.vehicle) ? "HASTE" : /Neutron/i.test(l.vehicle) ? "Neutron" : "Electron")

  // ---------- key numbers ----------
  function numbers() {
    const [q] = quarters.slice(-1)
    const last4 = quarters.slice(-4)
    const ttm = last4.reduce((s, p) => s + p.data.revenue_gaap, 0)
    const prior = quarters.slice(-8, -4)
    const before = prior.length === 4 ? prior.reduce((s, p) => s + p.data.revenue_gaap, 0) : 0
    const failed = flown.filter((l) => !l.ok).length
    const yearAgo = new Date(Date.parse(flown.at(-1)!.date.slice(0, 10)) - 365 * 864e5).toISOString().slice(0, 10)
    const recent = flown.filter((l) => l.date.slice(0, 10) > yearAgo).length
    const countries = new Set(places.map((p) => String(p.data.country ?? "")).filter(Boolean))
    const inOrbit = missions.filter((p) => p.data.status === "In orbit").length
    const quarterName = fileName(q).replace(/^(\d{4}) (Q\d)$/, "$2 $1")
    const tile = (href: string, big: string, what: string, under: string) => `<a class="tile-num" data-no-popover="true" href="${esc(href)}"><div class="num">${esc(big)}</div><div class="was">${esc(what)}</div><div class="was">${esc(under)}</div></a>`
    return `<div class="tiles o-tiles c-nums k-nums v-nums n3">${[
      tile("/launches", String(flown.length), "launches flown", `${((1 - failed / flown.length) * 100).toFixed(1)}% reached orbit or target · ${recent} in the last 12 months`),
      tile(site.url(q.dest), money(ttm), "revenue, last four quarters", `${before ? `${ttm >= before ? "+" : ""}${Math.round((ttm / before - 1) * 100)}% on the four before · ` : ""}to ${quarterName}`),
      ...(num(q.data.backlog) ? [tile(site.url(q.dest), money(q.data.backlog), "contracted backlog", `At the end of ${quarterName}`)] : []),
      tile("/missions/", String(missions.length), "spacecraft programs", `${inOrbit} in orbit · ${missions.filter((p) => p.data.status === "In development" || p.data.status === "Awaiting launch").length} being built or awaiting launch`),
      tile("/locations/", String(places.length), "sites", `${[...countries].length} countries · ${places.filter((p) => p.data.site_type === "Launch site").length} launch sites · ${places.filter((p) => p.data.site_type === "Factory").length} factories`),
      tile("/acquisitions", String(bought.length), "companies bought", `${iso(bought[0].data.acquired).slice(0, 4)} to ${iso(bought.at(-1)!.data.acquired).slice(0, 4)} · latest: ${short2(bought.at(-1)!)}`),
    ].join("")}</div>`
  }

  // ---------- how the pieces fit ----------
  /** The groups of Hardware.md: [group, smaller group or "", the pages linked there]. */
  function groups() {
    const note = pages.find((p) => p.src === "Hardware.md")
    const out: { group: string; sub: string; items: Page[] }[] = []
    let group = ""
    let sub = ""
    const tidy = (s: string) => s.replace(/^[^\p{L}\p{N}]+/u, "").trim()
    for (const line of (note?.body ?? "").split("\n")) {
      const h = line.match(/^(#{2,3})\s+(.*)$/)
      if (h) {
        if (h[1].length === 2) [group, sub] = [tidy(h[2]), ""]
        else sub = tidy(h[2])
        continue
      }
      for (const name of targets(line)) {
        const page = find(name)
        if (!page || !group) continue
        let g = out.find((x) => x.group === group && x.sub === sub)
        if (!g) out.push((g = { group, sub, items: [] }))
        if (!g.items.includes(page)) g.items.push(page)
      }
    }
    return out
  }
  function pieces() {
    const gs = groups()
    const of = (group: string) => gs.filter((g) => g.group === group)
    const makerOf = (items: Page[]) => {
      const names = items.flatMap((p) => targets(p.data.subsidiary))
      const top = [...names.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((x, y) => y[1] - x[1])[0]?.[0]
      return top ? find(top) : undefined
    }
    const made = (items: Page[]) => {
      const m = makerOf(items)
      return m ? ` · ${a(m, esc(short2(m)))}, bought ${iso(m.data.acquired).slice(0, 4)}` : ""
    }
    const row = (name: string, href: string, under: string) => `<li><a href="${esc(href)}"><b>${esc(name)}</b></a><span>${under}</span></li>`
    const parts = [
      ...of("Satellite parts").map((g) => row(g.sub || g.group, g.items.length === 1 ? site.url(g.items[0].dest) : `/hardware/#satellite-parts`, `${many(g.items.length, "product")}${made(g.items)}`)),
      ...of("Payloads").map((g) => row("Payloads", "/hardware/#payloads", `${g.items.map((p) => a(p, esc(fileName(p)))).join(", ")}${made(g.items)}`)),
      ...of("Software").map((g) => row("Flight and ground software", "/hardware/#software", `${many(g.items.length, "product")}${made(g.items)}`)),
    ]
    const craft = of("Spacecraft").flatMap((g) => g.items).map((p) => row(fileName(p), site.url(p.dest), esc(String(p.data.headline ?? "").split(". ")[0].replace(/\.$/, ""))))
    const count = (v: string) => flown.filter((l) => vehicleOf(l) === v).length
    const rockets = of("Rockets").flatMap((g) => g.items).map((p) => {
      const k = count(fileName(p))
      return row(fileName(p), site.url(p.dest), k ? `${many(k, "launch", "launches")} since ${flown.find((l) => vehicleOf(l) === fileName(p))!.date.slice(0, 4)}` : esc(String(p.data.first_launch ? `Not flown. First launch: ${String(p.data.first_launch).replace(/^./, (c) => c.toLowerCase())}` : "Not flown")))
    })
    const engines = of("Engines").flatMap((g) => g.items)
    const pads = places
      .filter((p) => p.data.site_type === "Launch site")
      .map((p) => [p, flown.filter((l) => targets(l.p.data.location).some((t) => t.toLowerCase() === fileName(p).toLowerCase())).length] as const)
      .filter(([p, k]) => k > 0 || /^Launch Complex/.test(fileName(p)))
      .sort((x, y) => y[1] - x[1])
    const launch = [
      ...rockets,
      engines.length ? row("Engines", "/hardware/#propulsion", [...new Set(engines)].map((p) => a(p, esc(fileName(p)))).join(", ") + " · built in-house") : "",
      // the landing barge and any later recovery vessels: the "Recovery" group of Hardware.md
      ...of("Recovery").flatMap((g) => g.items).map((p) => row(String(p.data.title ?? fileName(p)), site.url(p.dest), [p.data.status, p.data.in_service && `in service ${String(p.data.in_service).replace(/^./, (c) => c.toLowerCase())}`].filter(Boolean).map((x) => esc(String(x))).join(" · ") || "Recovery")),
      ...pads.map(([p, k]) => row(String(p.data.title ?? fileName(p)), site.url(p.dest), `${esc(String(p.data.place ?? "").split(",").slice(0, 2).join(","))} · ${k ? many(k, "launch", "launches") : p.data.status === "Planned" ? "planned" : "no launch yet"}`)),
    ].filter(Boolean)
    const network = bought.filter((p) => /network|constellation/i.test(String(p.data.headline ?? "")))
    const orbit = missions.filter((p) => p.data.status === "In orbit").sort((x, y) => iso(y.data.launched).localeCompare(iso(x.data.launched)))
    const operate = [
      ...network.map((p) => row(short2(p), site.url(p.dest), `${esc(String(p.data.headline ?? "").split(". ")[0])} · bought ${iso(p.data.acquired).slice(0, 4)}`)),
      ...orbit.slice(0, 5).map((p) => row(String(p.data.title ?? fileName(p)), site.url(p.dest), `${list(p.data.role).map(plain).slice(0, 3).join(", ") || "In orbit"}${p.data.launched ? ` · launched ${iso(p.data.launched).slice(0, 4)}` : ""}`)),
      orbit.length > 5 ? `<li class="more">${go("missions/", `All ${orbit.length} missions in orbit`)}</li>` : "",
    ].filter(Boolean)
    const col = (step: string, name: string, about: string, rows: string[]) => `<section class="v-col"><header><small>${step}</small><h3>${esc(name)}</h3><p>${esc(about)}</p></header><ul>${rows.join("")}</ul></section>`
    return `<div class="v-flow">${[
      col("1", "Parts", "Components and software, most from companies it bought. Sold to other builders and used in its own spacecraft.", parts),
      col("2", "Spacecraft", "Satellite buses built around those parts, for NASA, the Space Development Agency and commercial customers.", craft),
      col("3", "Launch", "Its own rockets, engines and pads.", launch),
      col("4", "Operations", "Spacecraft it flies after launch, and since December 2026 a network of its own.", operate),
    ].join("")}</div>`
  }

  // ---------- rockets to scale ----------
  function rockets() {
    const page = (name: string) => find(name)
    const specs = (p?: Page) => {
      const rows = new Map<string, string>()
      const section = p?.body.match(/^## Specifications\n([\s\S]*?)(?=\n## |$(?![\s\S]))/m)?.[1] ?? ""
      for (const l of section.split("\n")) {
        const cells = l.replace(/\\\|/g, "\u0000").split("|").slice(1, -1).map((c) => plain(c.replace(/\u0000/g, "|")))
        if (cells.length >= 2 && !/^-+$/.test(cells[0]) && !/^spec/i.test(cells[0])) rows.set(cells[0].toLowerCase().replace(/\s+/g, " "), cells[1])
      }
      return rows
    }
    const metric = (v?: string) => (v ?? "").replace(/ \/ [\d.,~ ]*(ft|lbs?|lbf)\b.*$/, "").replace(/(\d)(m|kg|kN)\b/g, "$1 $2").replace(/^x(\d+) /, "$1 × ").trim()
    const meters = (v?: string) => +(metric(v).match(/([\d.]+)\s*m\b/)?.[1] ?? 0)
    const [electron, haste, neutron] = ["Electron", "HASTE", "Neutron"].map(page)
    const [se, sh, sn] = [electron, haste, neutron].map(specs)
    const pick = (s: Map<string, string>, ...names: string[]) => metric(names.map((x) => s.get(x)).find(Boolean))
    const stat = (v: string) => {
      const mine = flown.filter((l) => vehicleOf(l) === v)
      const lost = mine.filter((l) => !l.ok).length
      return mine.length ? `${many(mine.length, "flight")} since ${mine[0].date.slice(0, 4)}${lost ? `, ${lost} failed` : ", none failed"}` : ""
    }
    const cards: { p?: Page; name: string; h: number; d: number; state: string; rows: [string, string][]; note?: string; flown: boolean }[] = [
      {
        p: electron, name: "Electron", h: meters(se.get("height")), d: meters(se.get("diameter")), state: stat("Electron"), flown: true,
        rows: [["Height", pick(se, "height")], ["Diameter", pick(se, "diameter")], ["Lift-off mass", pick(se, "wet mass", "lift-off mass")], ["Payload to LEO", pick(se, "payload to leo")], ["Propellant", pick(se, "propellant")], ["First stage", pick(se, "first stage propulsion")], ["Second stage", pick(se, "second stage propulsion")], ["Structure", pick(se, "structure")]],
      },
      {
        p: haste, name: "HASTE", h: meters(se.get("height")), d: meters(se.get("diameter")), state: stat("HASTE"), flown: true, note: "Electron’s airframe, flown suborbital",
        rows: [["Payload", pick(sh, "payload mass")], ["Separation velocity", pick(sh, "payload separation velocity")], ["Separation altitude", pick(sh, "payload separation altitude")], ["Launch site", pick(sh, "launch site")], ["Lead time", pick(sh, "idea to launch")]],
      },
      {
        p: neutron, name: "Neutron", h: meters(sn.get("height")), d: meters(sn.get("diameter")), state: neutron?.data.first_launch ? `Not flown. First launch: ${String(neutron.data.first_launch).replace(/^./, (c) => c.toLowerCase())}` : String(neutron?.data.status ?? ""), flown: flown.some((l) => vehicleOf(l) === "Neutron"),
        rows: [["Height", pick(sn, "height")], ["Diameter", pick(sn, "diameter")], ["Lift-off mass", pick(sn, "lift-off mass")], ["Payload to LEO", pick(sn, "payload to leo")], ["Propellant", pick(sn, "propellant")], ["First stage", pick(sn, "first stage engines")], ["Second stage", pick(sn, "second stage engine")], ["Reuse", pick(sn, "reuse")]],
      },
    ]
    // the drawing: one scale for all three, in meters
    const tallest = Math.max(...cards.map((c) => c.h), 1)
    const S = 250 / tallest // pixels to a meter
    const ground = 282
    const xs = [150, 250, 400]
    const shape = (c: (typeof cards)[0], x: number) => {
      const h = c.h * S
      const w = Math.max(c.d * S, 3)
      const top = ground - h
      const cls = c.flown ? "v-rocket" : "v-rocket planned"
      if (c.name === "Neutron") {
        // a wide base that narrows to the fairing, with fixed legs at the foot
        const neck = w * 0.72
        return `<g class="${cls}"><path d="M${x - w / 2},${ground} L${x - neck / 2},${top + h * 0.3} Q${x - neck / 2},${top} ${x},${top} Q${x + neck / 2},${top} ${x + neck / 2},${top + h * 0.3} L${x + w / 2},${ground} Z"/><path d="M${x - w / 2},${ground} l${-w * 0.16},0 l${w * 0.2},${-h * 0.14} Z M${x + w / 2},${ground} l${w * 0.16},0 l${-w * 0.2},${-h * 0.14} Z"/><line x1="${x - neck / 2 - 1}" y1="${top + h * 0.3}" x2="${x + neck / 2 + 1}" y2="${top + h * 0.3}"/></g>`
      }
      const nose = Math.min(h * 0.16, 22)
      return `<g class="${cls}"><path d="M${x - w / 2},${ground} L${x - w / 2},${top + nose} Q${x - w / 2},${top + nose * 0.3} ${x},${top} Q${x + w / 2},${top + nose * 0.3} ${x + w / 2},${top + nose} L${x + w / 2},${ground} Z"/><line x1="${x - w / 2 - 1.5}" y1="${ground - h * 0.68}" x2="${x + w / 2 + 1.5}" y2="${ground - h * 0.68}"/></g>`
    }
    const person = 1.8 * S
    const ticks = [...new Set(cards.map((c) => c.h))].map((h) => `<line class="v-guide" x1="64" x2="470" y1="${ground - h * S}" y2="${ground - h * S}"/><text class="v-tick" x="60" y="${ground - h * S + 4}" text-anchor="end">${h} m</text>`).join("")
    const drawing = `<svg class="v-scale" viewBox="0 0 480 312" role="img" aria-label="${esc(cards.map((c) => `${c.name} ${c.h} meters tall`).join(", "))}, drawn to one scale">${ticks}<line class="v-ground" x1="64" x2="470" y1="${ground}" y2="${ground}"/><g class="v-person"><circle cx="96" cy="${ground - person + 1.6}" r="1.6"/><rect x="94.6" y="${ground - person + 3.4}" width="2.8" height="${person - 3.4}" rx="1"/></g><text class="v-tick" x="96" y="${ground + 16}" text-anchor="middle">1.8 m</text>${cards.map((c, i) => shape(c, xs[i])).join("")}${cards.map((c, i) => `<text class="v-name" x="${xs[i]}" y="${ground + 18}" text-anchor="middle">${c.name}</text>`).join("")}</svg>`
    const card = (c: (typeof cards)[0]) =>
      `<div class="v-spec"><h3>${c.p ? a(c.p, esc(c.name)) : esc(c.name)}</h3><p class="v-state">${esc(c.state)}</p>${c.note ? `<p class="v-note">${esc(c.note)}</p>` : ""}<dl>${c.rows.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></div>`
    return `<div class="v-rockets"><figure class="k-chart v-drawing">${drawing}<figcaption><span>Height and diameter to one scale, from each vehicle’s specifications. The outlines are simplified. Neutron is dashed because it has not flown.</span></figcaption></figure><div class="v-specs">${cards.map(card).join("")}</div></div>`
  }

  // ---------- numbers over time ----------
  function charts() {
    const first = +flown[0].date.slice(0, 4)
    const last = +flown.at(-1)!.date.slice(0, 4)
    const years = Array.from({ length: last - first + 1 }, (_, i) => String(first + i))
    const perYear = years.map((y) => {
      const mine = flown.filter((l) => l.date.startsWith(y))
      return { y, electron: mine.filter((l) => vehicleOf(l) === "Electron").length, haste: mine.filter((l) => vehicleOf(l) === "HASTE").length, neutron: mine.filter((l) => vehicleOf(l) === "Neutron").length, lost: mine.filter((l) => !l.ok).length, all: mine.length }
    })
    const most = Math.max(...perYear.map((r) => r.all))
    const hasNeutron = perYear.some((r) => r.neutron)
    const launchCols = perYear
      .map((r) => {
        const words = `${r.y}: ${many(r.all, "launch", "launches")}${r.haste ? `, ${r.haste} HASTE` : ""}${r.neutron ? `, ${r.neutron} Neutron` : ""}${r.lost ? `, ${r.lost} failed` : ""}`
        return `<a class="k-col" data-no-popover="true" href="/launch/launches-by-year" title="${esc(words)}" aria-label="${esc(words)}"><span class="k-sum">${r.all}${r.lost ? `<i class="v-lost" title="${r.lost} failed">${r.lost} lost</i>` : ""}</span><div class="k-stack" style="height:${((r.all / most) * 100).toFixed(2)}%">${r.neutron ? `<i class="kc-4" style="flex:${r.neutron}"></i>` : ""}${r.haste ? `<i class="kc-3" style="flex:${r.haste}"></i>` : ""}${r.electron ? `<i class="kc-2" style="flex:${r.electron}"></i>` : ""}</div><b><span class="wide">${r.y}</span><span class="thin">’${r.y.slice(2)}</span></b></a>`
      })
      .join("")
    const launches = `<figure class="k-chart"><figcaption><b>Launches each year</b><span>${flown.length} flights since ${first}, by vehicle. “Lost” counts the flights that failed. ${last} is the year so far. The columns open the year-by-year list.</span></figcaption>${legend([["kc-2", "Electron"], ["kc-3", "HASTE"], ...(hasNeutron ? [["kc-4", "Neutron"] as [string, string]] : [])])}<div class="k-cols v-launches">${launchCols}</div></figure>`

    const split = quarters.filter((p) => num(p.data.launch_services_revenue) !== null && num(p.data.space_systems_revenue) !== null)
    const top = Math.max(...split.map((p) => p.data.revenue_gaap))
    const revCols = split
      .map((p, i) => {
        const [y, q] = fileName(p).split(" ")
        const total = p.data.revenue_gaap as number
        const words = `${q} ${y}: ${money(total)}, launch ${money(p.data.launch_services_revenue)}, space systems ${money(p.data.space_systems_revenue)}`
        const shown = i === split.length - 1 || i === 0
        return `<a class="k-col" data-no-popover="true" href="${esc(site.url(p.dest))}" title="${esc(words)}" aria-label="${esc(words)}"><span class="k-sum">${shown ? `$${Math.round(total)} M` : ""}</span><div class="k-stack" style="height:${((total / top) * 100).toFixed(2)}%"><i class="kc-1" style="flex:${p.data.space_systems_revenue}"></i><i class="kc-2" style="flex:${p.data.launch_services_revenue}"></i></div><b>${q === "Q1" || i === 0 ? `<span class="wide">${y}</span><span class="thin">’${y.slice(2)}</span>` : "&nbsp;"}</b></a>`
      })
      .join("")
    const [newest] = split.slice(-1)
    const share = newest ? Math.round((newest.data.space_systems_revenue / newest.data.revenue_gaap) * 100) : 0
    const revenue = split.length
      ? `<figure class="k-chart"><figcaption><b>Revenue each quarter, by segment</b><span>GAAP revenue in $ millions since the listing. In ${fileName(newest).replace(/^(\d{4}) (Q\d)$/, "$2 $1")}, space systems was ${share}% and launch ${100 - share}%. Each column opens that quarter’s report.</span></figcaption>${legend([["kc-1", "Space systems"], ["kc-2", "Launch services"]])}<div class="k-cols v-revenue">${revCols}</div></figure>`
      : ""
    return `<div class="v-charts">${launches}${revenue}</div>`
  }

  // ---------- timeline ----------
  function timeline(note: Page) {
    type Event = { date: string; kind: "launch" | "company" | "bought"; html: string }
    const events: Event[] = []
    // what is older than the archive, or not on a page of its own: typed in the note
    const typed = note.body.match(/^## Timeline\n([\s\S]*?)(?=\n## |$(?![\s\S]))/m)?.[1] ?? ""
    for (const m of typed.matchAll(/^- (\d{4}(?:-\d\d){0,2}): (.*)$/gm)) {
      const text = m[2].replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, to: string, shown?: string) => link(to, shown ?? to))
      events.push({ date: m[1], kind: "company", html: text.replace(/\\\$/g, "$") })
    }
    const nameOf = (l: Launch) => a(l.p, `“${esc(l.name)}”`)
    const firstOf = (test: (l: Launch) => boolean) => flown.find(test)
    const [first] = flown
    if (first) events.push({ date: first.date.slice(0, 10), kind: "launch", html: `First Electron launch, ${nameOf(first)}${first.ok ? "" : ". It did not reach orbit"}.` })
    const orbit = firstOf((l) => l.ok)
    if (orbit && orbit !== first) events.push({ date: orbit.date.slice(0, 10), kind: "launch", html: `Electron reached orbit for the first time, on ${nameOf(orbit)}.` })
    for (const p of places.filter((x) => x.data.site_type === "Launch site")) {
      const l = firstOf((x) => targets(x.p.data.location).some((t) => t.toLowerCase() === fileName(p).toLowerCase()))
      if (l && l !== first) events.push({ date: l.date.slice(0, 10), kind: "launch", html: `First launch from ${a(p, esc(String(p.data.title ?? fileName(p))))}, ${nameOf(l)}.` })
    }
    const haste = firstOf((l) => vehicleOf(l) === "HASTE")
    if (haste) events.push({ date: haste.date.slice(0, 10), kind: "launch", html: `First ${link("HASTE")} flight, ${nameOf(haste)}.` })
    const neutron = firstOf((l) => vehicleOf(l) === "Neutron")
    if (neutron) events.push({ date: neutron.date.slice(0, 10), kind: "launch", html: `First ${link("Neutron")} launch, ${nameOf(neutron)}.` })
    for (const k of [25, 50, 75, 100, 150, 200, 250, 300]) if (flown[k - 1]) events.push({ date: flown[k - 1].date.slice(0, 10), kind: "launch", html: `Launch number ${k}, ${nameOf(flown[k - 1])}.` })
    for (const p of bought) events.push({ date: iso(p.data.acquired).replace(/-01$/, ""), kind: "bought", html: `Bought ${a(p, esc(short2(p)))}${p.data.price ? ` for ${esc(String(p.data.price).replace(/^About /, "about "))}` : ""}.` })
    for (const p of inDir("Financial/Capital Raises").filter((x) => x.data.kind === "Public listing")) events.push({ date: iso(p.data.date), kind: "company", html: `Listed on Nasdaq as RKLB through a merger with Vector Acquisition. ${a(p, "How it was done")}.` })
    events.sort((x, y) => x.date.localeCompare(y.date))
    const WORD = { launch: "Launch", company: "Company", bought: "Purchase" }
    const years = [...new Set(events.map((e) => e.date.slice(0, 4)))]
    return `${legend([["v-k launch", "Launch"], ["v-k company", "Company"], ["v-k bought", "Purchase"]])}<ol class="v-time">${years
      .map((y) => `<li><b>${y}</b><ul>${events.filter((e) => e.date.startsWith(y)).map((e) => `<li class="${e.kind}"><i class="v-k ${e.kind}" title="${WORD[e.kind]}"></i><span class="when">${e.date.length > 4 ? short(e.date) : ""}</span><span>${e.html}</span></li>`).join("")}</ul></li>`)
      .join("")}</ol>`
  }

  function build(p: Page, data: Record<string, any>) {
    data.description ??= String(p.data.headline ?? "")
    data.cssclasses = [...list(data.cssclasses), "overview"]
    const card = (href: string, name: string, about: string) => `<a data-no-popover="true" href="${esc(href)}"><b>${esc(name)}</b><span>${esc(about)}</span></a>`
    return [
      `<p class="lede">${esc(String(p.data.headline ?? ""))}</p>`,
      numbers(),
      "## How the pieces fit",
      `<p class="aside">Rocket Lab makes most of what goes into a mission itself, from the solar cells to the rocket. Read left to right: each column feeds the next.</p>`,
      pieces(),
      "## Rockets to scale",
      rockets(),
      "## Numbers over time",
      charts(),
      "## Timeline",
      timeline(p),
      "## Go deeper",
      `<div class="cards">${[
        card("/launches", "Launches", "Every flight, with filters"),
        card("/missions/", "Missions", "Spacecraft it builds, supplies or operates"),
        card("/hardware/", "Hardware", "Every product, with specifications"),
        card("/contracts/", "Contracts", "Launch deals, programs and awards"),
        card("/people", "People", "Executives, board and founders"),
        card("/financial/", "Investors", "Results, filings and capital raises"),
      ].join("")}</div>`,
    ].join("\n\n")
  }

  return { applies: (p: Page) => p.src === OVERVIEW, build: (p: Page, data: Record<string, any>) => build(p, data) + "\n" }
}
