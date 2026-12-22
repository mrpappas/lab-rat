/**
 * Builds the launch pages from each page's properties and its details table.
 * Every page in Launch/Launches gets this design. What each property does is listed in CLAUDE.md.
 */
import path from "node:path"
import { flightName, type Flight } from "./emblem"
import { listTitle } from "./sections"
import { shareButton } from "./share"
import type { Card, CardTile } from "./share-card"
import { assignShortCodes } from "./short-links"

type Page = { src: string; data: Record<string, any>; body: string }
type Site = {
  url: (dest: string) => string
  patches: Map<string, string>
  flights: Map<any, Flight>
  /** The town and time zone of a launch site, from its page in Locations. */
  place?: (name: string) => { place: string; zone: string } | undefined
  /** The short link codes the filings already use (scripts/short-links.ts), so a launch never gets one of them. */
  taken?: Map<string, string>
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const list = (v: unknown): string[] => (Array.isArray(v) ? v : v ? [v] : []).map(String)
const fileName = (p: Page) => path.posix.basename(p.src, ".md")
const plain = (v: string) => v.replace(/\[\[([^\]]+)\]\]/g, (_, l) => l.split("|").pop()!.split("#")[0]).trim()
const target = (v: string) => v.match(/\[\[([^\]|#]+)/)?.[1].trim() ?? ""
const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`
const unknown = (v: string) => !v || /^(unknown\*?|n\/a|none)$/i.test(v)
const at = (s: string) => new Date(s.slice(0, 16).replace(" ", "T") + "Z")
const dated = (l: { date: string }) => (isNaN(+at(l.date)) ? "Date not known" : day(at(l.date)))
const day = (d: Date, month: "short" | "long" = "long", year = true) =>
  d.toLocaleDateString("en-US", { month, day: "numeric", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" })

export function createLaunches(pages: Page[], site: Site) {
  const all = pages
    .filter((p) => /^Launch\/Launches\/\d+ - /.test(p.src))
    .sort((a, b) => a.src.localeCompare(b.src))
    .map((p) => {
      const [, no, name] = fileName(p).match(/^(\d+) - (.*)$/)!
      const rows = new Map<string, string>()
      for (const m of p.body.matchAll(/^\| *\**([^|*]+?)\** *\| *(.*?) *\|\s*$/gm))
        rows.set(m[1].toLowerCase(), m[2].replace(/\\\|/g, "|").replace(/&#124;/g, "|"))
      const date = String(p.data.launch_date ?? "")
      return {
        p, rows, name, date,
        no: +no,
        year: date.slice(0, 4),
        flown: /✅|❌/.test(p.data.outcome ?? ""),
        ok: /✅/.test(p.data.outcome ?? ""),
        haste: /HASTE/.test(String(p.data.vehicle)),
        neutron: /Neutron/.test(String(p.data.vehicle)),
        customers: list(p.data.customer),
        patch: site.patches.get(p.src),
      } // prettier-ignore
    })
  type Launch = (typeof all)[0]
  // short links for sharing, such as rklb.wiki/s/k7m2xq9. A launch's code comes from its number, so renaming the page keeps it.
  const shorts = assignShortCodes(all, (l) => `launch ${l.no}`, (l) => l.p.src, site.taken ?? new Map())
  const link = (l: Launch | undefined, text: string) => (l ? `[[${fileName(l.p)}|${text}]]` : "")
  const flight = (l: Launch) => site.flights.get(l.p)!
  /** The patch, or the badge that prepare.ts puts in its place. */
  const emblem = (l: Launch, alt = "") => `<img src="/assets/patches/${String(l.no).padStart(3, "0")}.webp" alt="${esc(alt)}" loading="lazy">`

  // ---------- key facts ----------
  const tile = (name: string, html: string, cls = "") =>
    html ? `<div class="tile-num${cls}"><div class="top"><span>${name}</span></div>\n\n${html}\n\n</div>` : ""
  const big = (text: string, under = "") => `<div class="num">${text}</div>${under ? `<div class="was">${under}</div>` : ""}`
  const notKnown = (text = "Not disclosed") => `<div class="unknown">${text}</div>`

  function when(l: Launch) {
    const t = at(l.date)
    if (isNaN(+t)) return ""
    // the time zone comes from the launch site's own page (`timezone`), so a new site needs no change here
    const nz = /Complex 1\b/.test(String(l.p.data.location))
    const zone = site.place?.(String(l.p.data.location).match(/Launch Complex \d+/)?.[0] ?? "")?.zone || (nz ? "Pacific/Auckland" : "America/New_York")
    const there = t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone }).replace("AM", "am").replace("PM", "pm")
    const thereDay = t.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: zone })
    const same = thereDay === day(t, "long", false)
    return `${l.date.slice(11, 16)} UTC. At the launch site it ${l.flown ? "was" : "will be"} ${there}${same ? "" : ` on ${thereDay}`}.`
  }
  /** The planned liftoff of a launch that has not flown, for the countdown: "2026-12-23T01:45Z". */
  const planned = (l: Launch) => (!l.flown && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(l.date) ? `${l.date.slice(0, 10)}T${l.date.slice(11, 16)}Z` : "")
  function outcome(l: Launch) {
    const unofficial = /unofficial/i.test((l.rows.get("outcome") ?? "") + (l.rows.get("launch date") ?? ""))
    return `<div class="tile-num lead${l.ok ? " won" : l.flown ? " lost" : ""}"><div class="top"><span>Outcome</span>${unofficial ? `<span class="tag">Not confirmed by Rocket Lab</span>` : ""}</div><div class="num">${l.ok ? "Success" : l.flown ? "Failed" : "Not flown yet"}</div><div class="day">${l.flown || isNaN(+at(l.date)) ? dated(l) : `No earlier than ${dated(l)}`}</div><div class="was">${when(l)}${planned(l) ? ` <span class="countdown" data-liftoff="${planned(l)}"></span>` : ""}</div></div>`
  }
  const customer = (l: Launch) => {
    const known = l.customers.filter((c) => c.includes("[["))
    const deal = list(l.p.data.contract)
    return tile(
      l.customers.length > 1 ? "Customers" : "Customer",
      (known.length ? `<div class="names${known.length > 3 ? " many" : ""}">\n\n${known.join(known.length > 3 ? ", " : "\n\n")}\n\n</div>` : l.no === 1 ? `<div class="unknown">None, a test flight</div>` : notKnown()) +
        (deal.length ? `<div class="was">\n\nContract: ${deal.join(", ")}\n\n</div>` : ""),
    )
  }
  type Orbit = { name: string; lo: number; hi: number; tilt: number | null; places?: number }
  const num = (s: string) => +s.replace(/,/g, "")
  function aimed(l: Launch): Orbit | null {
    const m = String(l.p.data.target_orbit ?? "").match(/^\s*([\d,.]+)(?: x ([\d,.]+))? km(?: \| ([\d.]+)°)?\s*$/)
    // `places`: how many decimals the target tilt was published with ("97°" is 0, "97.45°" is 2)
    return m ? { name: "", lo: num(m[1]), hi: num(m[2] ?? m[1]), tilt: m[3] ? +m[3] : null, places: m[3]?.split(".")[1]?.length ?? 0 } : null
  }
  function reached(l: Launch): Orbit[] {
    const raw = l.rows.get("achieved orbit") ?? l.rows.get("achieved orbits") ?? l.rows.get("achieve orbits") ?? ""
    return raw.split(/<br\s*\/?>/).flatMap((s) => {
      const m = s.match(/^(?:\**([^*:]+)\**:\**\s*)?\**\s*([\d,.]+) x ([\d,.]+)(?: km)?(?: \| ([\d.]+)°?)?/)
      return m ? [{ name: m[1]?.trim() ?? "", lo: num(m[2]), hi: num(m[3]), tilt: m[4] ? +m[4] : null }] : []
    })
  }
  const ORBITS: Record<string, string> = { LEO: "Low Earth orbit", SSO: "Sun-synchronous orbit", TLI: "On the way to the Moon" }
  function orbit(l: Launch) {
    if (l.haste) return tile("Path", `<div class="words">Suborbital</div><div class="was">HASTE tests hypersonic technology and is not meant to reach orbit.</div>`)
    const kind = String(l.p.data.orbit_type).match(/LEO|SSO|TLI/)?.[0] ?? ""
    const a = aimed(l)
    const under = [ORBITS[kind], a?.tilt ? `tilted ${a.tilt}°` : ""].filter(Boolean).join(", ")
    if (kind === "TLI") return tile("Target orbit", `<div class="words">The Moon</div><div class="was">By way of a translunar injection</div>`)
    if (a) return tile("Target orbit", big(`${a.lo.toLocaleString("en-US")}${a.hi > a.lo ? `–${a.hi}` : ""} km`, under))
    const raw = String(l.p.data.target_orbit ?? "")
    return tile("Target orbit", unknown(raw) || /classified/i.test(raw) ? notKnown(/classified/i.test(raw) ? "Classified" : undefined) + `<div class="was">${under}</div>` : `<div class="words">${esc(raw.replace(/ \| /g, ", "))}</div><div class="was">${under}</div>`)
  }
  function payload(l: Launch) {
    const v = String(l.p.data.payload_mass ?? "").trim()
    const m = v.match(/^([~<]?) ?(\d[\d.]*) ?kg$/)
    return tile("Payload mass", m ? big(m[2] === "0" ? "None" : `${m[1] === "~" ? "About " : m[1] === "<" ? "Under " : ""}${m[2]} kg`) : /classified/i.test(v) ? notKnown("Classified") : unknown(v) ? notKnown() : `<div class="words">${esc(v)}</div>`)
  }
  function pad(l: Launch) {
    const v = String(l.p.data.location)
    const p = v.match(/Launch Pad (\w+)/)?.[1]
    const complex = v.match(/Launch Complex \d+/)?.[0]
    if (!complex) return tile("Launch site", notKnown("Not known"))
    return tile("Launch site", `<div class="names">\n\n[[${complex}]]\n\n</div><div class="was">${p ? `Pad ${p}, ` : ""}${esc(site.place?.(complex)?.place.replace(/, USA$/, "").replace(/ Peninsula/, "") || (complex.endsWith(" 1") ? "Māhia, New Zealand" : "Wallops Island, Virginia"))}</div>`)
  }
  /** Only shown when a recovery was really tried. Neutron is built to land, so it always gets the panel. */
  function recovery(l: Launch) {
    const v = String(l.p.data.recovery ?? "").trim()
    const tried = !unknown(v) && !/attempt/i.test(v)
    if (!tried && !l.neutron) return ""
    // "Success (Ocean Landing)" -> the method in large letters, the result below
    const [, result, method] = v.match(/^([^(]+?) *(?:\(([^)]+)\))?$/) ?? [, v, ""]
    const sentence = (t: string) => t[0].toUpperCase() + t.slice(1).toLowerCase()
    const words = !tried ? (/attempt/i.test(v) ? "Not attempted" : l.flown ? "Not known" : "Planned") : sentence(method || result!)
    return tile("Booster recovery", `<div class="words">${esc(words)}</div>${tried && method ? `<div class="was">${esc(sentence(result!))}</div>` : ""}`)
  }
  function count(l: Launch) {
    const wide = recovery(l) ? " w2" : " w3"
    if (!l.flown) return tile("Rocket", `<div class="names">\n\n${l.p.data.vehicle || "Not known"}\n\n</div>`, wide)
    const year = all.filter((x) => x.year === l.year && x.flown)
    const i = year.indexOf(l) + 1
    const own = flight(l)
    const overall = all.indexOf(l) + 1
    const dots = year.map((x) => `<a data-no-popover="true" href="${site.url(x.p.src)}" class="${x === l ? "on" : ""}${x.ok ? "" : " lost"}" title="${esc(`${x.no}. ${x.name}`)}" aria-label="${esc(`${x.no}. ${x.name}`)}"></a>`).join("")
    return tile("Rocket", `<div class="names">\n\n${l.p.data.vehicle}\n\n</div><div class="was">${own.rocket && own.n !== overall ? `${ordinal(own.n)} ${own.rocket} flight and ` : ""}${ordinal(overall)} Rocket Lab launch overall</div><div class="dots">${dots}</div><div class="was">${ordinal(i)} of ${year.length} launches in ${l.year}${l.year === all.findLast((x) => x.flown)!.year ? " so far" : ""}</div>`, wide)
  }

  // ---------- the share picture (scripts/share-card.ts): the same facts as the tiles above, as plain words ----------
  const cards: Card[] = []
  /**
   * The payload in a few words, from the page's "## Payload" section: "3 × Hawk Satellite",
   * "Celeste IOD-1 & Celeste IOD-2 Satellites". Pictures and embedded blocks are left out, and links keep only their words.
   */
  function payloadWords(text: string) {
    const words = (t: string) =>
      t
        .replace(/\[\[[^\]|]*\|([^\]]+)\]\]/g, "$1") // [[page|words]]
        .replace(/\[\[[^\]#]*#([^\]]+)\]\]/g, "$1") // [[page#heading]]
        .replace(/\[\[([^\]]+)\]\]/g, "$1") // [[page]]
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // [words](https://...)
        .replace(/ *\([^)]*\)/g, "") // the detail in brackets
        .replace(/[*_`]/g, "")
        .replace(/\s+/g, " ")
        .trim()
    // "- x1 Dove", "x 1 QPS-SAR" and "x3 Hawk" all count something: "Dove", "QPS-SAR", "3 × Hawk"
    const counted = (t: string) => t.replace(/^(?:- *)?x *(\d+) *(?=\S)/i, "$1 × ").replace(/^(?:- *)?1 × /, "").replace(/^- */, "")
    const lines = text.split("\n").map((t) => t.trim()).filter((t) => t && !/^(!|\||#|>|<)/.test(t))
    if (!lines.length || /^Unknown\b|not (said|disclosed|been disclosed)/i.test(lines[0])) return "Not disclosed"
    if (/^None\b/i.test(lines[0])) return "None"
    const tidy = (t: string) =>
      words(counted(t))
        // StriX - "StriX-Alpha", Acadia "Acadia-3": the satellite's own name, after its kind unless it already says it
        .replace(/^(.+?)(?: -)? ["“'‘]([^"”'’]+)["”'’]$/, (_, kind: string, name: string) => (name.startsWith(kind) ? name : `${kind} “${name}”`))
        // only the first sentence, without "including:" at its end
        .split(/(?<![A-Z])\. /)[0]
        .replace(/[,.]? *(?:They include|including|listed under Notes)?:?$/i, "")
    // lines that count something are the payload; otherwise the first line
    const items = lines.filter((t) => /^(?:- *)?x *\d+ *\S|^\d+ ×/i.test(t))
    const said = (items.length ? items : lines.slice(0, 1)).map(tidy).filter(Boolean).map((t) => t[0].toUpperCase() + t.slice(1)).join(" + ")
    return said.length > 80 ? said.slice(0, 78).replace(/[\s,]+\S*$/, "") + "…" : said || "Not disclosed"
  }
  function cardOf(l: Launch, payloadText: string): Card {
    const known = l.customers.filter((c) => c.includes("[[")).map(plain)
    const kind = String(l.p.data.orbit_type).match(/LEO|SSO|TLI/)?.[0] ?? ""
    const a = aimed(l)
    const rawOrbit = String(l.p.data.target_orbit ?? "")
    const orbitTile: CardTile = l.haste
      ? { label: "Path", value: "Suborbital", under: "A hypersonic test, not meant to reach orbit", words: true }
      : kind === "TLI"
        ? { label: "Target orbit", value: "The Moon", under: "By way of a translunar injection", words: true }
        : a
          ? { label: "Target orbit", value: `${a.lo.toLocaleString("en-US")}${a.hi > a.lo ? `–${a.hi}` : ""} km`, under: [ORBITS[kind], a.tilt ? `tilted ${a.tilt}°` : ""].filter(Boolean).join(", ") }
          : { label: "Target orbit", value: /classified/i.test(rawOrbit) ? "Classified" : unknown(rawOrbit) ? "Not disclosed" : rawOrbit.replace(/ \| /g, ", "), under: ORBITS[kind], words: true }
    const mass = String(l.p.data.payload_mass ?? "").trim()
    const m = mass.match(/^([~<]?) ?(\d[\d.]*) ?kg$/)
    const massTile: CardTile = m
      ? { label: "Payload mass", value: m[2] === "0" ? "None" : `${m[1] === "~" ? "About " : m[1] === "<" ? "Under " : ""}${m[2]} kg` }
      : { label: "Payload mass", value: /classified/i.test(mass) ? "Classified" : unknown(mass) ? "Not disclosed" : mass, words: true }
    const loc = String(l.p.data.location)
    const complex = loc.match(/Launch Complex \d+/)?.[0]
    const padName = loc.match(/Launch Pad (\w+)/)?.[1]
    const town = complex ? site.place?.(complex)?.place.replace(/, USA$/, "").replace(/ Peninsula/, "") || (complex.endsWith(" 1") ? "Māhia, New Zealand" : "Wallops Island, Virginia") : ""
    const siteTile: CardTile = complex ? { label: "Launch site", value: complex, under: `${padName ? `Pad ${padName}, ` : ""}${town}`, words: true } : { label: "Launch site", value: "Not known", words: true }
    const t = at(l.date)
    // the fourth tile: the booster recovery when one was tried, as on the page, and otherwise the time of liftoff
    const rec = String(l.p.data.recovery ?? "").trim()
    const [, result, method] = rec.match(/^([^(]+?) *(?:\(([^)]+)\))?$/) ?? [, rec, ""]
    const sentence = (s: string) => s[0].toUpperCase() + s.slice(1).toLowerCase()
    const zone = site.place?.(complex ?? "")?.zone || (complex?.endsWith(" 1") ? "Pacific/Auckland" : "America/New_York")
    const fourth: CardTile | undefined =
      !unknown(rec) && !/attempt/i.test(rec)
        ? { label: "Booster recovery", value: sentence(method || result!), under: method ? sentence(result!) : undefined, words: true }
        : !isNaN(+t)
          ? { label: "Liftoff", value: l.date.slice(11, 16), under: `UTC, ${t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone }).replace("AM", "am").replace("PM", "pm")} local time` }
          : undefined
    return {
      file: `launch-${String(l.no).padStart(3, "0")}`,
      kind: flightName(flight(l)),
      title: l.name,
      lede: "",
      filed: isNaN(+t) ? "date not known" : `${l.flown ? "launched" : "planned for"} ${day(t, "short")}`,
      // prepare.ts swaps this for the picture itself: the patch, or the badge drawn in its place
      emblem: String(l.no).padStart(3, "0"),
      accent: "launch",
      lead: {
        label: "Outcome",
        value: l.ok ? "Success" : l.flown ? "Failed" : "Not flown yet",
        tone: l.ok ? "won" : l.flown ? "lost" : undefined,
        note: p0(l.p.data.headline),
      },
      who: {
        name: known.length ? known.join(", ") : l.no === 1 ? "None, a test flight" : "Not disclosed",
        label: known.length > 1 ? "Customers" : "Customer",
        role: "",
        more: [{ label: "Payload", name: payloadWords(payloadText) }],
      },
      tiles: [orbitTile, massTile, siteTile, ...(fourth ? [fourth] : [])],
    }
  }
  const p0 = (v: unknown) => (v ? String(v).replace(/'/g, "’") : undefined)

  // ---------- orbit ----------
  type Track = { name: string; cat: string; where: string }
  /** The rows of the table under "## Where it is now": `| Celeste IOD-1 | 68408 (2026-065A) | [Track on N2YO](https://...) |`. */
  function tracked(text: string): Track[] {
    return [...text.matchAll(/^\| *([^|]+?) *\| *(\d[^|]*?) *\| *(.*?) *\|\s*$/gm)].map((m) => ({ name: m[1].replace(/\*/g, ""), cat: m[2], where: m[3] }))
  }
  /**
   * One table for the orbit each payload reached, how far that is from the target, and where to follow it now.
   * It is built from `target_orbit`, the "Achieved Orbit" row and the "## Where it is now" section, whichever the page has.
   */
  function accuracy(l: Launch, tracking: string) {
    const a = aimed(l)
    const got = reached(l)
    const tracks = tracked(tracking)
    if (!got.length && !tracks.length) return ""
    // the chart and "From target" need one target altitude to measure against
    const aim = a && a.hi === a.lo && got.length ? a : null
    const lo = aim ? Math.min(aim.lo, ...got.map((o) => o.lo)) : 0
    const hi = aim ? Math.max(aim.lo, ...got.map((o) => o.hi)) : 0
    const gap = Math.max(hi - lo, 4)
    const x = (v: number) => 8 + ((v - lo) / gap) * 224
    const strip = (o: Orbit) =>
      `<svg viewBox="0 0 240 26" aria-hidden="true"><line class="rail" x1="0" x2="240" y1="13" y2="13"/><rect class="band" x="${(x(o.lo) - 4).toFixed(1)}" y="6" width="${(x(o.hi) - x(o.lo) + 8).toFixed(1)}" height="14" rx="4"/><line class="aim" x1="${x(aim!.lo).toFixed(1)}" x2="${x(aim!.lo).toFixed(1)}" y1="0" y2="26"/></svg>`
    // How far from the target: the middle of each orbit against the target altitude, and the tilt against the target tilt.
    // A target tilt in whole degrees is too rough to measure against ("97°" stands for any sun-synchronous tilt near it),
    // so the tilt is only compared when the target was published with a decimal, such as 97.45°.
    const off = got.map((o) => ({ km: aim ? (o.lo + o.hi) / 2 - aim.lo : 0, tilt: aim && aim.places && aim.tilt !== null && o.tilt !== null ? o.tilt - aim.tilt : null }))
    // more than this many km out is not a near miss: the payload was bound elsewhere, or the published target is rough
    const NEAR = 25
    const signed = (v: number, unit: string, places = 0) => (+v.toFixed(places) === 0 ? `0${unit}` : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(places)}${unit}`)

    // each payload's orbit beside its tracker: matched by name, or the only payload with the first row
    const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
    const left = [...tracks]
    const take = (name: string, only: boolean) => {
      const i = name ? left.findIndex((k) => key(k.name) === key(name)) : only ? 0 : -1
      return i < 0 ? undefined : left.splice(i, 1)[0]
    }
    const where = (k?: Track) => {
      if (!k) return ""
      const m = k.where.match(/^\[([^\]]+)\]\((https?:[^)\s]+)\)$/)
      return m ? `<a data-no-popover="true" href="${esc(m[2])}">${esc(m[1])}</a>` : esc(k.where)
    }
    const named = (name: string, k?: Track) => `<th scope="row">${esc(name)}${k ? `<span>${esc(k.cat.replace(/ \(([^)]+)\)$/, " · $1"))}</span>` : ""}</th>`
    const rows = got.map((o, i) => {
      const k = take(o.name, got.length === 1)
      return (
        `<tr>${named(o.name || k?.name || (got.length > 1 ? `Satellite ${i + 1}` : "Payload"), k)}` +
        (aim ? `<td class="wide-only">${strip(o)}</td>` : "") +
        `<td class="nw">${o.lo.toLocaleString("en-US")} to ${o.hi.toLocaleString("en-US")} km</td><td class="r${aim ? " wide-only" : ""}">${o.tilt === null ? "–" : `${o.tilt.toFixed(1)}°`}</td>` +
        (aim ? `<td class="r nw">${Math.abs(off[i].km) > NEAR ? "–" : `${signed(off[i].km, " km")}${off[i].tilt === null ? "" : `<br><span>${signed(off[i].tilt!, "°", 2)}</span>`}`}</td>` : "") +
        (tracks.length ? `<td>${where(k)}</td>` : "") +
        `</tr>`
      )
    })
    // what has no orbit of its own in the table: the kick stage, or everything when the page has no "Achieved Orbit" row
    const empty = (aim ? ["wide-only", "", "wide-only", ""] : got.length ? ["", ""] : []).map((c) => `<td${c ? ` class="${c}"` : ""}></td>`).join("")
    for (const k of left) rows.push(`<tr>${named(k.name, k)}${empty}<td>${where(k)}</td></tr>`)

    const far = aim ? Math.max(...off.map((o) => Math.abs(o.km))) : 0
    const tilts = off.flatMap((o) => (o.tilt === null ? [] : [Math.abs(o.tilt)]))
    const turn = tilts.length ? Math.max(...tilts) : null
    // a row can stand for a group, such as "SpaceBEE (24 satellites)"
    const count = got.reduce((n, o) => n + +(o.name.match(/\((\d+) satellites\)/)?.[1] ?? 1), 0)
    const who = count > 1 ? (count === 2 ? "Both payloads were" : `All ${count} payloads were`) : "The payload was"
    const close = (v: number, unit: string, places: number) => (+v.toFixed(places) === 0 ? `less than ${places ? "0.01" : "1"}${unit}` : `${v.toFixed(places)}${unit}`)
    const km = aim?.lo.toLocaleString("en-US")
    const said = !aim
      ? ""
      : far > NEAR
        ? `<p class="l-miss">${got.length > 1 ? "Not every payload" : "The payload"} ended up near the ${km} km target. A difference this large usually means a payload was bound for a different orbit than the published target, or had moved by the time it was first catalogued, so no distance is given for it.</p>`
        : `<p class="l-miss">${who} placed within <b>${close(far, " km", 0)}</b> of the ${km} km target altitude${far ? ` (${((far / aim.lo) * 100).toFixed(1)}%)` : ""}${turn === null ? "" : ` and within <b>${close(turn, "°", 2)}</b> of the ${aim.tilt}° target tilt`}.</p>`
    const head =
      `<th scope="col">Satellite</th>` +
      (aim ? `<th scope="col" class="wide-only">Against the target</th>` : "") +
      (got.length ? `<th scope="col">Lowest to highest</th><th scope="col" class="r${aim ? " wide-only" : ""}">Tilt</th>` : "") +
      (aim ? `<th scope="col" class="r">From target</th>` : "") +
      (tracks.length ? `<th scope="col">Where it is now</th>` : "")
    // the lines under the vault's table (the whole launch on CelesTrak, the sources) end the small print
    const notes = tracking.split("\n").filter((s) => s.trim() && !s.trim().startsWith("|")).join(" ")
    const small = [
      aim ? `The black line marks the ${km} km target, and “From target” compares the middle of each orbit with it${aim.tilt !== null && turn === null ? " (the target tilt is only published to the nearest degree, so it is not compared)" : ""}.` : "",
      got.length ? `Orbits are the first ones catalogued after deployment.` : "",
    ].filter(Boolean).join(" ") // prettier-ignore
    return `## ${got.length ? "Orbit reached" : "Where it is now"}\n\n${said}<table class="l-orbit"><thead><tr>${head}</tr></thead><tbody>${rows.join("")}</tbody></table>\n\n<div class="l-track">\n\n${small ? `<p>${small}</p>\n\n` : ""}${notes}\n\n</div>\n`
  }

  // ---------- other launches ----------
  function related(l: Launch) {
    const mine = l.customers.map(target).filter(Boolean)
    const who = mine.length === 1 ? mine[0] : ""
    let same = who ? all.filter((x) => x.customers.some((c) => target(c) === who)) : []
    let title = who ? `${plain(l.customers[0])} launches` : ""
    if (l.haste && same.length < 3) {
      same = all.filter((x) => x.haste)
      title = "HASTE flights"
    }
    if (same.length < 2) return ""
    const total = same.length
    const i = same.indexOf(l)
    const from = Math.max(0, Math.min(i - 2, total - 5))
    if (total > 10) same = same.slice(from, from + 5)
    return `## ${title}\n\n<div class="l-row">${same.map((x) => `<a data-no-popover="true" href="${site.url(x.p.src)}"${x === l ? ` aria-current="page"` : ""}${x.flown && !x.ok ? ` class="lost"` : ""}>${emblem(x)}<b>${esc(x.name)}</b><span>${x.flown ? `${x.ok ? "" : "Failed, "}${day(at(x.date), "short")}` : "Not flown yet"}</span></a>`).join("")}</div>${total > same.length ? `<p class="small">Showing ${same.length} of ${total}. \n\n[[Launches|All launches]]\n\n</p>` : ""}\n`
  }

  // ---------- the page ----------
  function build(p: Page, body: string, data: Record<string, any>) {
    const l = all.find((x) => x.p === p)!
    const i = all.indexOf(l)
    data.title = `${l.no}. ${l.name}`
    data.cssclasses = [...list(data.cssclasses), "launch", ...(l.ok || !l.flown ? [] : ["lost"]), ...(l.flown ? [] : ["pending"])] // "pending": the frame then says "Nothing later yet", not "Latest launch"
    // a picture of the key facts, for link previews and the Share button (as on the Form 4 pages)
    const file = `launch-${String(l.no).padStart(3, "0")}`
    data.socialImage = `assets/share/${file}.png`
    if (p.data.headline) data.socialDescription = String(p.data.headline)
    const share = shareButton({ code: shorts.get(l) ?? "", image: data.socialImage, name: file, text: `${l.no}. ${l.name}${p.data.headline ? `. ${String(p.data.headline).replace(/\.$/, "")}` : ""}` })

    const album = body.match(/https:\/\/www\.flickr\.com\/[^)\s]+/)?.[0]
    body = body
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/^\|.*\*\*Mission Name\*\*[^\n]*\n(?:\|.*\n?)+/m, "")
      .replace(/!\[\[[^\]]+\.(?:png|jpe?g|webp)(?:\|[^\]]*)?\]\]/i, l.patch ? "" : "$&")
      .replace(/^>\s*\[!\w+\] *Mission (Success|Failure|Pending).*\n/im, "")
      .replace(/^(#\w[\w-]* *)+$/gm, "")
      .replace(/^.*(Mission Photo Album|Backup Link|No Official Livestream|^No official launch video\.$).*$/gim, "")
    const [intro, ...rest] = body.split(/^## +/m)
    const sections = rest.map((s) => [s.slice(0, s.indexOf("\n")).trim(), s.slice(s.indexOf("\n") + 1).trim()] as [string, string])
    const take = (re: RegExp) => {
      const found = sections.filter(([n]) => re.test(n))
      for (const f of found) sections.splice(sections.indexOf(f), 1)
      return found.map(([, t]) => t).join("\n\n").trim()
    }
    const payloadText = take(/^Payload/i)
      // "x5 [[Kinéis#Kinéis IoT]]" reads as "5 × Kinéis IoT"
      .replace(/^x(\d+) *(?=\S)/gim, "$1 × ")
      .replace(/(?<!!)\[\[([^\]|#]+)#([^\]|]+)\]\]/g, "[[$1#$2|$2]]")
    cards.push(cardOf(l, payloadText))
    const wrong = take(/^What went wrong/i)
    const back = take(/^Return to flight/i)
    const contract = take(/^Contract/i)
    const tracking = take(/^Where it is now/i)
    let video = take(/Launch Video/i)
    let news = take(/^News/i)
    const posts = [...(video + "\n" + news).matchAll(/!\[[^\]]*\]\((https:\/\/(?:x|twitter)\.com\/[^)]+)\)/g)].map((m) => `![](${m[1]})`)
    const noPosts = (s: string) => s.replace(/!\[[^\]]*\]\(https:\/\/(?:x|twitter)\.com\/[^)]+\)/g, "").replace(/^-{3,}$/gm, "").trim()
    video = noPosts(video)
    news = noPosts(news)
    if (!/^\| *\[\[|^https?:|\]\(http/m.test(news)) news = ""
    const releases = [...news.matchAll(/^\| *\[\[([^\]]+)\]\] *\| *(.*?) *\|/gm)].map((m) => {
      const [file] = m[1].replace(/\\\|/g, "|").split("|")
      return `<div class="l-item">\n\n[[${file}|${listTitle(path.posix.basename(file))}]]\n\n<span>${/^\d{4}-/.test(m[2]) ? day(at(m[2].slice(0, 10) + " 00:00"), "short") : m[2].replace(/ 0(\d,)/, " $1")}</span></div>`
    })
    const others = news.replace(/^\|.*$/gm, "").trim()

    const orbits = accuracy(l, tracking)
    const kit = l.rows.get("press kit")?.match(/\((https?:[^)]+)\)/)?.[1]
    const page = String(p.data.mission_link ?? "") || l.rows.get("mission link")?.match(/https?:[^)\s]+/)?.[0]
    const go = [
      video.includes("youtu") ? `<a data-no-popover="true" href="#launch-video">Watch the launch</a>` : "",
      /\]\(https?:/.test(tracking.split("\n").filter((t) => t.startsWith("|")).join("\n")) ? `<a data-no-popover="true" href="#${reached(l).length ? "orbit-reached" : "where-it-is-now"}">Where it is now</a>` : "",
      ...[["Photos", album], ["Press kit", kit], ["Rocket Lab’s page", page]].filter(([, u]) => u).map(([n, u]) => `<a data-no-popover="true" href="${esc(u)}">${n}</a>`),
    ].filter(Boolean).join("") // prettier-ignore
    const steps = [...back.matchAll(/^- (\d{4}-\d\d-\d\d): (.*)$/gm)].map((m) => `<li>\n\n**${day(at(m[1] + " 00:00"))}**\n\n${m[2]}\n\n</li>`)
    const next = all[i + 1]
    const days = next?.flown && !l.ok ? Math.round((+at(next.date) - +at(l.date)) / 864e5) : 0
    const part = (title: string, html: string) => (html.trim() ? `## ${title}\n\n${html}\n` : "")
    const by = l.customers.filter((c) => c.includes("[[")).map(plain)
    const line = `${l.flown ? "" : "Planned "}${plain(String(l.p.data.vehicle ?? "")) || "Rocket Lab"} launch${by.length === 1 ? ` for ${/^(U\.S\.|National|Missile|University)/.test(by[0]) ? "the " : ""}${by[0]}` : by.length ? ` for ${by.length} customers` : ""}, ${l.flown || isNaN(+at(l.date)) ? "" : "no earlier than "}${dated(l)}`
    return (
      [
        `<div class="flown-by"><p>${esc(line)}</p><div class="emblem">${l.patch ? `\n\n![[${l.patch}]]\n\n` : emblem(l, `No mission patch. This badge shows ${flightName(flight(l))}.`)}</div></div>`,
        `<div class="quarter-nav">\n\n${link(all[i - 1], `← ${all[i - 1]?.no}. ${all[i - 1]?.name}`) || "<span>First launch</span>"}\n\n${link(next, `${next?.no}. ${next?.name} →`) || "<span>Latest launch</span>"}\n\n</div>`,
        p.data.headline ? `<p class="lede">${esc(String(p.data.headline).replace(/'/g, "’"))}</p>` : "",
        go ? `<div class="doc-links">${go}</div>` : "",
        `## Key facts\n\n${share}<div class="tiles l-tiles">${[outcome(l), customer(l), orbit(l), payload(l), pad(l), count(l), recovery(l)].join("")}</div>\n`,
        part("What went wrong", wrong ? `<div class="l-cause">\n\n${wrong}\n\n</div>` : ""),
        steps.length ? `## Return to flight\n\n${days ? `<p class="l-gap"><b>${days} days</b> between this launch and the next</p>\n\n` : ""}<ol class="l-steps">${steps.join("")}</ol>\n` : "",
        part("About the mission", intro.trim()),
        orbits,
        part("Payload", /^Unknown\b/.test(payloadText) ? payloadText.replace(/^Unknown\s*/, "") : payloadText),
        part("Launch video", video),
        related(l),
        ...sections.filter(([, t]) => t).map(([n, t]) => part(n, t)),
        contract ? part("Contract", contract) : "",
        part("News", releases.join("") + (others ? `\n\n${others}` : "")),
        part("Posts on X", posts.join("\n\n")),
      ]
        .filter(Boolean)
        .join("\n\n") + "\n"
    )
  }
  return {
    build,
    /** The share pictures to draw, once every page is built (scripts/share-card.ts). */
    cards: () => cards,
    /** The short links: [code, address of the page]. */
    shortLinks: () => [...shorts].map(([l, code]) => [code, site.url(l.p.src)] as [string, string]),
  }
}
