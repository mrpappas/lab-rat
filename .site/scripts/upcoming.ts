/**
 * Reads the table in `Launch/Upcoming Launches.md`: the launches Rocket Lab has announced but not flown yet.
 * The Upcoming tab (lists.ts) and the line at the top of the Launches page (launch-lists.ts) both use it.
 *
 * The Date column is written as Rocket Lab writes it, and read like this:
 *   "2027-02-12 03:00" or "2027-02-12"  -> that day (UTC)
 *   "NET June 2027", "June 2027"        -> no earlier than June 1, 2027
 *   "NET Q2 2027"                       -> no earlier than April 1, 2027
 *   "NET 2027", "2027"                  -> no earlier than January 1, 2027
 *   "TBC", "Undisclosed", empty         -> no date: listed last
 * The website sorts by the earliest day the words allow. Anything else is shown as written, listed last, and named in the build log.
 */
export const UPCOMING = "Launch/Upcoming Launches.md"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
export type Upcoming = {
  mission: string
  /** the mission's page, if the cell links to one */
  missionPage?: Page
  customers: { name: string; page?: Page }[]
  rocket: string
  site: { name: string; page?: Page }
  /** the Date cell, as written */
  written: string
  /** the earliest moment the words allow, "YYYY-MM-DD HH:MM" in UTC, or "" */
  earliest: string
  /** the words to show for the date */
  when: string
  source: string
  checked: string
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const SHORT = MONTHS.map((m) => m.slice(0, 3))
const month = (s: string) => MONTHS.findIndex((m) => m.slice(0, 3).toLowerCase() === s.slice(0, 3).toLowerCase())
const pad = (n: number) => String(n).padStart(2, "0")

/** The earliest moment a date cell allows, and the words to show for it. */
export function readDate(written: string): { earliest: string; when: string; ok: boolean } {
  const s = written.trim()
  let m: RegExpMatchArray | null
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/))) {
    const [, y, mo, d, h, mi] = m
    const day = `${SHORT[+mo - 1]} ${+d}, ${y}`
    return { earliest: `${y}-${mo}-${d} ${h ?? "00"}:${mi ?? "00"}`, when: h ? `${day}, ${h}:${mi} UTC` : day, ok: true }
  }
  const net = /^NET\s+/i.test(s)
  const rest = s.replace(/^NET\s+/i, "")
  const say = (words: string) => (net ? `No earlier than ${words}` : words)
  if ((m = rest.match(/^([A-Za-z]+)\.?\s+(\d{4})$/)) && month(m[1]) >= 0 && m[1].length >= 3)
    return { earliest: `${m[2]}-${pad(month(m[1]) + 1)}-01 00:00`, when: say(`${MONTHS[month(m[1])]} ${m[2]}`), ok: true }
  if ((m = rest.match(/^Q([1-4])\s+(\d{4})$/i))) return { earliest: `${m[2]}-${pad((+m[1] - 1) * 3 + 1)}-01 00:00`, when: say(`Q${m[1]} ${m[2]}`), ok: true }
  if ((m = rest.match(/^(\d{4})$/))) return { earliest: `${m[1]}-01-01 00:00`, when: say(m[1]), ok: true }
  if (/^(tbc|tbd|to be confirmed)?$/i.test(s)) return { earliest: "", when: "Date not announced", ok: true }
  if (/^undisclosed$/i.test(s)) return { earliest: "", when: "Date not disclosed", ok: true }
  return { earliest: "", when: s, ok: false }
}

/** Splits a table row on "|", but not on "\|" or a "|" inside [[...]]. */
const cells = (line: string) => {
  const out: string[] = []
  let cur = "", depth = 0 // prettier-ignore
  const s = line.trim().replace(/^\||\|$/g, "")
  for (let i = 0; i < s.length; i++) {
    if (s.startsWith("[[", i)) depth++
    if (s.startsWith("]]", i)) depth = Math.max(0, depth - 1)
    if (s[i] === "|" && s[i - 1] !== "\\" && !depth) (out.push(cur.trim()), (cur = ""))
    else cur += s[i]
  }
  return [...out, cur.trim()]
}

export function readUpcoming(pages: Page[]): Upcoming[] {
  const note = pages.find((p) => p.src === UPCOMING)
  if (!note) return []
  const byName = new Map(pages.map((p) => [p.src.split("/").pop()!.replace(/\.md$/, "").toLowerCase(), p]))
  /** "[[NASA]]" or "[[NASA|the agency]]" -> its words and page. Plain words have no page. */
  const link = (s: string) => {
    const m = s.match(/^\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]$/)
    return m ? { name: (m[2] ?? m[1]).trim(), page: byName.get(m[1].trim().toLowerCase()) } : { name: s.replace(/\\\|/g, "|").trim() }
  }
  const lines = note.body.split("\n").filter((l) => /^\s*\|/.test(l))
  if (lines.length < 3) return []
  const head = cells(lines[0]).map((h) => h.toLowerCase())
  const col = (row: string[], name: string) => row[head.findIndex((h) => h.startsWith(name))] ?? ""
  const out: Upcoming[] = []
  for (const line of lines.slice(2)) {
    const row = cells(line)
    const mission = link(col(row, "mission"))
    if (!mission.name) continue
    const written = col(row, "date")
    const date = readDate(written)
    if (!date.ok) console.warn(`  Upcoming launches: could not read the date "${written}" for ${mission.name}. It is shown as written and listed last.`)
    out.push({
      mission: mission.name,
      missionPage: mission.page,
      customers: col(row, "customer").split(/,\s*|\s+and\s+|\s*&\s*/).filter(Boolean).map(link),
      rocket: link(col(row, "rocket")).name,
      site: link(col(row, "launch site")),
      written,
      ...date,
      source: col(row, "source").match(/\((https?:[^)\s]+)\)|^(https?:\S+)$/)?.slice(1).find(Boolean) ?? "",
      checked: col(row, "checked"),
    })
  }
  // soonest first; launches with no date keep the order of the table, after the rest
  return out.map((u, i) => [u, i] as const).sort(([a, i], [b, j]) => (a.earliest || "9").localeCompare(b.earliest || "9") || i - j).map(([u]) => u)
}

/** "HASTE" for a mission named only after its rocket reads as "HASTE for Lockheed Martin". */
export const missionName = (u: Upcoming) => (u.mission === u.rocket && u.customers.length ? `${u.mission} for ${u.customers.map((c) => c.name).join(" and ")}` : u.mission)
