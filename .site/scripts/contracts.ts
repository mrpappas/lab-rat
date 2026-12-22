/**
 * Builds the Contracts list and every page in Contracts/.
 *
 * A page stays as it was written in the vault. The website adds the progress of each contract, worked out
 * from other pages on every build, so nothing is typed twice:
 * - a launch deal or an award with `launches`: one dot per launch. A launch page that links the contract
 *   (`contract`) fills a dot once it has flown.
 * - a program: one dot per launch ordered so far (`ordered`), filled the same way.
 * - a spacecraft contract (a mission page with `contract_value`): a bar of five steps, from the mission's `status`.
 * Rocket Lab does not always say which deal a launch flew under. The website then counts the launch against
 * the customer's oldest unfinished deal, and marks that count with a star and one line of explanation.
 * This is for the drawing only: `contract` on a launch page is still set only from Rocket Lab's own words.
 * The rules are in CLAUDE.md under "Contract pages".
 */
import path from "node:path"
import { fileOf, type Shares } from "./share"
import type { Card, CardTile } from "./share-card"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Launch = { p: Page; no: string; name: string; date: string; flown: boolean; ok: boolean }
type Site = {
  url: (dest: string) => string
  launches: Launch[]
  shares: Shares
  /** What a page's short link is worked out from: its first path in the vault, which a rename does not change. */
  key: (p: Page) => string
}

const LIST = "Contracts.md"
const DIR = "Contracts/"
const KINDS: [string, string, string, string][] = [
  ["Deal", "deal", "Launch deals", "One card for each customer, the largest first. Each dot is one launch the customer has paid for."],
  ["Program", "program", "Programs", "Contracts that several companies are on. Being on one earns nothing by itself: the customer orders launch by launch. The dots are the launches ordered so far, the most first."],
  ["Award", "award", "Awards", "Government contracts given to Rocket Lab alone for a piece of work that is not a launch, such as developing an engine. The largest first."],
  ["Spacecraft", "spacecraft", "Spacecraft", "Contracts to build satellites or their parts, the largest first. Each has a mission page, and the bar shows where the spacecraft are."],
  ["Funding", "funding", "Funding", "Grants. They pay Rocket Lab to build something for itself, and are not contracts for work."],
]
const STATUS: Record<string, [string, string]> = { Open: ["Taking orders", "running"], Active: ["Running", "running"], Complete: ["Complete", "finished"], Ended: ["Ended", "finished"], Unknown: ["Not confirmed", "unknown"] }
/** The five steps of a spacecraft contract, and the mission status that puts it on each. */
const STEPS = ["Awarded", "Being built", "Awaiting launch", "In orbit", "Finished"]
const STEP_OF: Record<string, number> = { "In development": 2, "Awaiting launch": 3, "In orbit": 4, Completed: 5, Ended: 5 }
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const list = (v: unknown): string[] => (v == null || v === "" ? [] : Array.isArray(v) ? v.flat(3).map(String) : [String(v)])
const fileName = (p: Page) => path.basename(p.src, ".md")
const targets = (v: unknown) => list(v).flatMap((s) => [...s.matchAll(/\[\[([^\]|#]+)/g)].map((m) => m[1].trim()))
const plain = (s: string) => s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").trim()
const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "").trim())
const day = (v: unknown): string => {
  const m = iso(v).match(/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?/)
  if (!m) return iso(v)
  return m[3] ? `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}` : m[2] ? `${MONTHS[+m[2] - 1]} ${m[1]}` : m[1]
}
/** "$1.45 billion" -> 1450, "Up to $36.8 million" -> 36.8, in millions of dollars. Anything else is 0. */
const worth = (v: unknown) => {
  const m = String(v ?? "").match(/([\d.,]+)\s*(billion|million)/i)
  return m ? +m[1].replace(/,/g, "") * (/b/i.test(m[2]) ? 1000 : 1) : 0
}
const many = (n: number, one: string, more = one + "s") => `${n} ${n === 1 ? one : more}`

export function createContracts(pages: Page[], site: Site) {
  const all = pages.filter((p) => p.src.startsWith(DIR))
  const byName = new Map(pages.map((p) => [fileName(p).toLowerCase(), p]))
  const nameOf = (p: Page) => String(p.data.title ?? fileName(p)).trim()
  const statusOf = (p: Page) => (STATUS[String(p.data.status ?? "")] ? String(p.data.status) : "Unknown")
  const anchor = (name: string, shown = name) => {
    const page = byName.get(name.toLowerCase())
    return page ? `<a href="${esc(site.url(page.dest))}">${esc(shown)}</a>` : esc(shown)
  }
  const a = (p: Page, shown: string) => `<a href="${esc(site.url(p.dest))}">${shown}</a>`
  const flown = site.launches.filter((l) => l.flown)
  /** The flown launches whose page links this contract, oldest first. */
  const linked = (p: Page) => flown.filter((l) => targets(l.p.data.contract).some((t) => t.toLowerCase() === fileName(p).toLowerCase()))
  const everLinked = new Set(all.flatMap((p) => linked(p)))

  // ---------- dots ----------
  /** f flown, x flown and failed, g flown but the deal is not stated, o still to fly, u not known */
  const WORD: Record<string, string> = { f: "flown", x: "failed", o: "still to fly", u: "not known" }
  /** The launches counted against a deal without Rocket Lab naming it (finished deals first, then the oldest unfinished one). */
  const given = new Map<Page, Launch[]>()
  type Slot = { c: string; l?: Launch; star?: boolean }
  const byDate = (x: Launch, y: Launch) => x.date.localeCompare(y.date)
  const slot = (l: Launch, star = false): Slot => ({ c: l.ok ? "f" : "x", l, star })
  const blank = (c: string, n: number): Slot[] => Array.from({ length: Math.max(0, n) }, () => ({ c }))
  /** One dot per launch. A dot that stands for a launch in the archive is a link to it. */
  const dots = (slots: Slot[], label: string) =>
    slots.length
      ? `<span class="c-dots" role="group" aria-label="${esc(label)}">${slots
          .map((s) => {
            if (!s.l) return `<i class="d-${s.c}" title="${WORD[s.c]}"></i>`
            const tip = esc(`${s.l.no} - ${s.l.name}, ${s.l.ok ? "flown" : "failed"} ${day(s.l.date.slice(0, 10))}${s.star ? " (deal not stated)" : ""}`)
            return `<a href="${esc(site.url(s.l.p.dest))}" title="${tip}" aria-label="${tip}"><i class="d-${s.c}"></i></a>`
          })
          .join("")}</span>`
      : ""
  /** One contract with a set number of launches: the dots, and the same thing in words. */
  function progress(p: Page) {
    const total = +(p.data.launches ?? p.data.ordered ?? 0) || 0
    const mine = linked(p)
    const status = statusOf(p)
    const rest = Math.max(0, total - mine.length)
    const doubt = Math.min(rest, +(p.data.ordered_unconfirmed ?? 0) || 0)
    // what is not tied to a launch page: flown but not named (a finished deal), not known, or still to fly
    const lent = (given.get(p) ?? []).slice(0, rest)
    const guess = status === "Active" ? lent.length : 0
    const unsure = Math.min(doubt, rest - guess)
    const named = [...mine.map((l) => slot(l)), ...lent.map((l) => slot(l, true))].sort((x, y) => byDate(x.l!, y.l!))
    const tail = status === "Complete" ? blank("f", rest - lent.length) : status === "Unknown" ? blank("u", rest) : [...blank("o", rest - guess - unsure), ...blank("u", unsure)]
    const slots = [...named, ...tail]
    const failed = mine.filter((l) => !l.ok).length
    const done = mine.length + (status === "Complete" ? rest : guess)
    const words = total ? `${done} of ${total} flown${guess ? "*" : ""}${failed ? `, ${failed} failed` : ""}${status !== "Complete" && (doubt || (status === "Unknown" && rest)) ? `, ${status === "Unknown" ? rest : doubt} not confirmed` : ""}` : ""
    const extra = +(p.data.options ?? 0) || 0
    return { total, mine, rest, slots, lent, words, done, guess, html: dots(slots, words) + (extra ? `<span class="c-gap"></span>${dots(blank("u", extra), `${extra} more can be ordered`)}` : ""), extra }
  }

  // ---------- customers of launch deals ----------
  const deals = all.filter((p) => p.data.kind === "Deal").sort((x, y) => iso(y.data.awarded).localeCompare(iso(x.data.awarded)))
  const keyOf = (p: Page) => targets(p.data.customer)[0] ?? fileName(p)
  const customers = [...deals.reduce((m, p) => m.set(keyOf(p), [...(m.get(keyOf(p)) ?? []), p]), new Map<string, Page[]>())].map(([name, own]) => {
    const named = Boolean(targets(own[0].data.customer)[0])
    const parts = own.map((p) => ({ p, ...progress(p) }))
    const total = parts.reduce((n, d) => n + d.total, 0)
    const tied = parts.flatMap((d) => d.mine)
    // launches for this customer that no page ties to a deal: only those flown after the oldest deal that still has room
    const open = own.filter((p, i) => statusOf(p) !== "Unknown" && parts[i].rest > 0)
    const since = open.map((p) => iso(p.data.awarded)).sort()[0]
    const loose = named && since ? flown.filter((l) => !everLinked.has(l) && l.date.slice(0, 10) >= since && targets(l.p.data.customer).some((t) => t.toLowerCase() === name.toLowerCase())) : []
    const room = parts.filter((d) => statusOf(d.p) !== "Unknown").reduce((n, d) => n + d.rest, 0)
    const grey = loose.sort(byDate).slice(0, room)
    const doubt = parts.filter((d) => statusOf(d.p) === "Unknown").reduce((n, d) => n + d.rest, 0)
    // launches of finished deals that no page names have flown too
    const unnamed = parts.filter((d) => statusOf(d.p) === "Complete").reduce((n, d) => n + d.rest, 0)
    // the unnamed launches fill the finished deals first; a finished deal has flown even where the archive has no launch for it
    const extra = Math.max(0, unnamed - grey.length)
    const seq = [...[...tied.map((l) => slot(l)), ...grey.map((l) => slot(l, true))].sort((x, y) => byDate(x.l!, y.l!)), ...blank("f", extra), ...blank("o", room - grey.length - extra), ...blank("u", doubt)]
    const done = tied.length + grey.length + extra
    // each unnamed launch stands for one launch of a deal: the finished deals first, then the oldest running deal
    const oldest = (x: { p: Page }, y: { p: Page }) => iso(x.p.data.awarded).localeCompare(iso(y.p.data.awarded))
    const queue = [...grey]
    for (const d of [...parts.filter((x) => statusOf(x.p) === "Complete" && x.rest > 0).sort(oldest), ...parts.filter((x) => statusOf(x.p) === "Active" && x.rest > 0).sort(oldest)]) {
      const take = queue.splice(0, d.rest)
      if (take.length) given.set(d.p, take)
    }
    const failed = tied.filter((l) => !l.ok).length
    const words = `${done} of ${total} flown${failed ? `, ${failed} failed` : ""}${doubt ? `, ${doubt} not confirmed` : ""}`
    const running = own.some((p) => STATUS[statusOf(p)][1] === "running") ? "running" : own.every((p) => statusOf(p) === "Unknown") ? "unknown" : "finished"
    return { name, named, own, parts, total, grey, seq, words, running, done }
  })
  const customerOf = (p: Page) => customers.find((c) => c.own.includes(p))

  const chip = (p: Page) => `<em class="c-st s-${STATUS[statusOf(p)][1]}">${STATUS[statusOf(p)][0]}</em>`
  const short = (p: Page) => {
    const n = +(p.data.launches ?? 0)
    const rocket = list(p.data.vehicle).map(plain)
    const named = rocket.length > 1 || rocket[0] !== "Electron"
    return `${many(n, "launch", "launches")}${named ? ` on ${rocket.join(" and ")}` : ""}`
  }
  /** One deal as a row: on a customer's card, and under "Other deals" on a deal page. */
  const dealRow = (p: Page, loose: number) => {
    const d = progress(p)
    const unsure = false
    const note = d.words || "Launches not counted"
    return `<div class="c-deal"><div>${a(p, esc(short(p)))}${chip(p)}<span>Signed ${day(p.data.awarded)}${p.data.value ? ` · ${esc(String(p.data.value))}` : ""}</span></div><div>${unsure && !d.mine.length ? "" : d.html}<span>${esc(note)}</span></div></div>`
  }

  // ---------- one page ----------
  const tile = (name: string, value: string, under = "", cls = "") =>
    `<div class="tile-num spec${value.length > 14 ? " long" : ""}${cls}"><div class="top"><span>${esc(name)}</span></div><div class="num">${esc(value)}</div>${under ? `<div class="was">${under}</div>` : ""}</div>`
  const box = (s: Slot) => `<li>${a(s.l!.p, `<img loading="lazy" alt="" src="/assets/patches/${s.l!.no}.webp"><b>${esc(s.l!.name)}</b>`)}<span>${day(s.l!.date.slice(0, 10))}${s.star ? " *" : ""}</span>${s.l!.ok ? "" : "<em>Failed</em>"}</li>`
  const empty = (c: string) => `<li class="c-slot"><i class="none d-${c}"></i><b>${c === "f" ? "Flown" : c === "u" ? "Not known" : "Still to fly"}</b><span>${c === "f" ? "Rocket Lab has not named the launch" : c === "u" ? "Not confirmed" : "No launch page yet"}</span></li>`
  /** The share picture (scripts/share-card.ts): the same facts as the tiles, as plain words. */
  function cardOf(p: Page): Card {
    const d = progress(p)
    const status = STATUS[statusOf(p)][0]
    const program = p.data.kind === "Program"
    const kind = KINDS.find(([k]) => k === p.data.kind)
    const who = list(p.data.customer).map(plain)
    const headline = plain(String(p.data.headline ?? "")).replace(/'/g, "’")
    const amount = String((program ? p.data.ceiling : p.data.value) ?? "Not disclosed")
    const money: CardTile = { label: program ? "Ceiling" : "Value", value: amount, under: program ? "The most all orders can add up to" : undefined, words: true }
    const rocket = list(p.data.vehicle).map(plain).join(", ")
    const [count, ...more] = d.words.split(", ")
    // the star has to be explained in the picture too, because it travels without the page
    const star = d.guess ? "* Includes launches that Rocket Lab has not tied to one deal" : ""
    const extra = d.extra ? `${d.extra} more can be ordered` : ""
    return {
      file: `contract-${fileOf(nameOf(p))}`,
      kind: kind ? kind[2].replace(/s$/, "") : "Contract",
      title: nameOf(p),
      lede: d.total ? headline : "",
      filed: p.data.last_checked ? `checked ${day(p.data.last_checked)}` : "",
      accent: "org",
      lead: d.total
        ? { label: program ? "Launches ordered" : "Progress", value: count, dots: [...d.slots.map((s) => s.c), ...Array.from({ length: d.extra }, () => "u")], note: [more.join(", ").replace(/^./, (ch) => ch.toUpperCase()), extra, star].filter(Boolean).join(". ") || undefined }
        : { label: money.label, value: amount, note: headline },
      who: { label: p.data.kind === "Funding" ? "From" : who.length > 1 ? "Customers" : "Customer", name: who.join(", ") || "Not disclosed", role: "", more: rocket ? [{ label: "Rocket", name: rocket }] : undefined },
      tiles: [
        { label: "Status", value: status, words: true },
        ...(d.total ? [money] : []),
        { label: program ? "Rocket Lab added" : p.data.kind === "Deal" ? "Signed" : "Awarded", value: p.data.awarded ? day(p.data.awarded) : "Not confirmed", under: String(p.data.period ?? "") || undefined, words: true },
      ],
    }
  }
  function item(p: Page, body: string, data: Record<string, any>) {
    const kind = KINDS.find(([k]) => k === p.data.kind)
    data.description ??= plain(String(p.data.headline ?? ""))
    data.cssclasses = [...list(data.cssclasses), "hardware", "org", "mission", "contract"]
    const status = statusOf(p)
    const d = progress(p)
    const who = list(p.data.customer)
    const checked = p.data.last_checked ? `Checked ${day(p.data.last_checked)}` : ""
    const money = p.data.kind === "Program" ? tile("Ceiling", String(p.data.ceiling ?? "Not disclosed"), "The most all orders can add up to") : tile("Value", String(p.data.value ?? "Not disclosed"))
    const since = tile(p.data.kind === "Program" ? "Rocket Lab added" : p.data.kind === "Deal" ? "Signed" : "Awarded", p.data.awarded ? day(p.data.awarded) : "Not confirmed", esc(String(p.data.period ?? "")))
    const count = d.total
      ? tile(p.data.kind === "Program" ? "Launches ordered" : "Progress", d.words.replace(/,.*/, ""), d.html + (d.words.includes(",") ? `<span>${esc(d.words.replace(/^[^,]*, /, ""))}</span>` : "") + (d.extra ? `<span>${d.extra} more can be ordered</span>` : ""), " lead")
      : p.data.kind === "Program"
        ? list(p.data.vehicle).length ? tile("Launches ordered", "None yet", "") : ""
        : ""
    const tiles = [count, tile("Status", STATUS[status][0], checked), money, since].filter(Boolean)
    // the table of launches becomes one box per launch, with its patch
    if (d.total || d.mine.length) {
      const boxes = `<ul class="o-patches c-boxes">${d.slots.map((s) => (s.l ? box(s) : empty(s.c))).join("")}</ul>`
      const section = `## Launches\n\n${boxes}\n`
      body = /^## Launches\n/m.test(body) ? body.replace(/^## Launches\n[\s\S]*?(?=\n## |$(?![\s\S]))/m, section) : body.replace(/^## (News|Links)\n/m, `${section}\n## $1\n`)
    }
    // launches for the same customer that no page ties to a deal
    const c = customerOf(p)
    if (c?.grey.length) {
      const names = c.grey.map((l) => a(l.p, esc(`${l.no} - ${l.name}`))).join(", ")
      body = body.replace(/^## (News|Links)\n/m, `<p class="c-note">* Rocket Lab has not said which ${esc(c.name)} deal ${c.grey.length === 1 ? "this launch belongs" : "these launches belong"} to: ${names}. ${c.grey.length === 1 ? "It is" : "They are"} counted against the oldest unfinished deal first${d.lent.length ? `, so ${d.lent.length} ${d.lent.length === 1 ? "is" : "are"} shown here with a star` : ", so none is shown here"}.</p>\n\n## $1\n`)
    }
    if (c && c.own.length > 1) body = body.replace(/^## (News|Links)\n/m, `## Other deals with ${c.name}\n\n<div class="c-deals">${c.own.filter((o) => o !== p).map((o) => dealRow(o, 0)).join("")}</div>\n\n## $1\n`)
    body = body.replace(/^## Timeline\n([\s\S]*?)(?=\n## |$(?![\s\S]))/m, (whole, text: string) => {
      const rows = text.replace(/^- (\d{4}(?:-\d\d){0,2}): /gm, (_, when: string) => `- <span class="when">${day(when)}</span> `)
      return rows === text ? whole : `## Timeline\n\n<div class="m-timeline">\n\n${rows.trim()}\n\n</div>\n`
    })
    const headline = plain(String(p.data.headline ?? "")).replace(/'/g, "’")
    const share = site.shares.add(p, data, { card: cardOf(p), key: site.key(p), text: `${nameOf(p)}. ${headline}`, description: headline, to: site.url(p.dest), row: true })
    return [
      `<div class="filed-by"><p>${esc(kind ? kind[2].replace(/s$/, "") : "Contract")} · ${esc(STATUS[status][0])}</p></div>`,
      `<div class="o-top hw-top"><div><p class="lede">${esc(plain(String(p.data.headline ?? "")))}</p>${who.length ? `<p class="m-for">${p.data.kind === "Funding" ? "From" : "For"} ${who.map((w) => (targets(w)[0] ? anchor(targets(w)[0], plain(w)) : esc(w))).join(", ")}</p>` : ""}</div></div>`,
      `${share}<div class="tiles o-tiles hw-tiles c-tiles">${tiles.join("")}</div>`,
      body.trim(),
    ].join("\n\n")
  }

  // ---------- the list ----------
  function index() {
    const li = (kind: string, state: string, words: string, html: string, cls = "") => `<li${cls ? ` class="${cls}"` : ""} data-kind="${kind}" data-year="${state}" data-who="" data-words="${esc(words.toLowerCase())}">${html}</li>`
    const cards = customers
      .sort((x, y) => y.total - x.total || y.own.length - x.own.length || iso(y.own[0].data.awarded).localeCompare(iso(x.own[0].data.awarded)))
      .map((c) => {
        const title = c.named ? anchor(c.name) : "Customer not named"
        const one = c.own.length === 1 ? c.own[0] : null
        const under = one ? `${a(one, esc(short(one)))}${chip(one)}</span><span>Signed ${day(one.data.awarded)}${one.data.value ? ` · ${esc(String(one.data.value))}` : ""}` : `${many(c.own.length, "deal")} since ${iso(c.own.at(-1)!.data.awarded).slice(0, 4)}`
        const foot = c.own.some((p) => statusOf(p) === "Active" && given.get(p)?.length) ? `<p class="c-foot">* Rocket Lab does not say which deal ${c.grey.length === 1 ? "1 of these launches" : `${c.grey.length} of these launches`} flew under. ${c.grey.length === 1 ? "It is" : "They are"} counted against the oldest unfinished deal first.</p>` : ""
        const head = `<div class="c-head"><div><h3>${title}</h3><span>${under}</span></div><div><b>${esc(c.words)}</b>${dots(c.seq, c.words)}</div></div>`
        return li("deal", c.running, `${c.name} ${c.own.map(nameOf).join(" ")}`, head + (one ? "" : c.own.map((p) => dealRow(p, c.grey.length)).join("") + foot), `c-card${one ? " one" : ""}`)
      })
    const row = (p: Page, kind: string, right: string) =>
      li(kind, STATUS[statusOf(p)][1], `${nameOf(p)} ${list(p.data.customer).map(plain).join(" ")} ${plain(String(p.data.headline ?? ""))}`, `<div>${a(p, esc(nameOf(p)))}${chip(p)}<span>${[list(p.data.customer).map(plain).join(", "), p.data.ceiling ? `ceiling ${p.data.ceiling}` : p.data.value, p.data.awarded ? `since ${iso(p.data.awarded).slice(0, 4)}` : ""].filter(Boolean).map((s) => esc(String(s))).join(" · ")}</span></div><div>${right}</div>`)
    const newest = (xs: Page[]) => xs.sort((x, y) => iso(y.data.awarded).localeCompare(iso(x.data.awarded)) || nameOf(x).localeCompare(nameOf(y)))
    const launchesOf = (p: Page) => {
      const d = progress(p)
      if (d.total) return `${d.html}<span>${esc(d.words)}${d.extra ? ` · ${d.extra} more can be ordered` : ""}</span>`
      // "no launch ordered" only makes sense for a program that buys launches
      return p.data.kind === "Program" ? `<span>${list(p.data.vehicle).length ? "No launch ordered yet" : "Its orders are for spacecraft and other work, not launches"}</span>` : `<span>${esc(String(p.data.period ?? ""))}</span>`
    }
    const programs = newest(all.filter((p) => p.data.kind === "Program"))
      .sort((x, y) => +(y.data.ordered ?? 0) - +(x.data.ordered ?? 0))
      .map((p) => row(p, "program", launchesOf(p)))
    const awards = newest(all.filter((p) => p.data.kind === "Award"))
      .sort((x, y) => worth(y.data.value) - worth(x.data.value))
      .map((p) => row(p, "award", launchesOf(p)))
    const funding = newest(all.filter((p) => p.data.kind === "Funding")).map((p) => row(p, "funding", `<span>${esc(String(p.data.period ?? ""))}</span>`))
    const craft = pages
      .filter((p) => p.src.startsWith("Missions/") && p.data.contract_value)
      .sort((x, y) => worth(y.data.contract_value) - worth(x.data.contract_value) || iso(y.data.announced).localeCompare(iso(x.data.announced)))
      .map((p) => {
        const s = String(p.data.status ?? "Unknown")
        const n = STEP_OF[s] ?? 0
        const when = p.data.launched ? `launched ${day(p.data.launched)}` : p.data.launch_window ? `launch: ${String(p.data.launch_window).replace(/^./, (ch) => ch.toLowerCase())}` : ""
        const bar = n
          ? `<span class="c-steps" role="img" aria-label="Step ${n} of ${STEPS.length}: ${STEPS[n - 1]}">${STEPS.map((_, i) => `<i${i < n ? ' class="on"' : ""}></i>`).join("")}</span><span><b>${s === "Ended" ? "Ended" : STEPS[n - 1]}</b> · step ${n} of ${STEPS.length}${when ? ` · ${esc(when)}` : ""}</span>`
          : `<span><b>Status not confirmed</b></span>`
        const state = n >= 5 ? "finished" : n ? "running" : "unknown"
        return li("spacecraft", state, `${nameOf(p)} ${list(p.data.customer).map(plain).join(" ")}`, `<div>${a(p, esc(nameOf(p)))}<span>${[list(p.data.customer).map(plain).join(", "), String(p.data.contract_value)].filter(Boolean).map(esc).join(" · ")}</span></div><div>${bar}</div>`)
      })
    const groups: [string, string[]][] = [["deal", cards], ["program", programs], ["award", awards], ["spacecraft", craft], ["funding", funding]]
    const total = groups.reduce((n, [, xs]) => n + xs.length, 0)
    const count = (n: number) => many(n, "entry", "entries")
    const inDeals = customers.reduce((n, c) => n + c.total, 0)
    const flownInDeals = customers.reduce((n, c) => n + c.done, 0)
    const numTile = (n: number, what: string, under: string) => `<div class="tile-num"><div class="num">${n}</div><div class="was">${esc(what)}</div><div class="was">${esc(under)}</div></div>`
    const tiles = [
      numTile(customers.length, "customers with launch deals", `${deals.length} deals, ${deals.filter((p) => statusOf(p) === "Active").length} still running`),
      numTile(inDeals, "launches in those deals", `${flownInDeals} flown, ${inDeals - flownInDeals} to go`),
      numTile(programs.length, "programs it can win orders from", `${all.filter((p) => p.data.kind === "Program" && +(p.data.ordered ?? 0) > 0).length} have ordered launches`),
      numTile(craft.length, "spacecraft contracts with a published value", `${pages.filter((p) => p.src.startsWith("Missions/") && p.data.contract_value && p.data.status === "In orbit").length} in orbit`),
    ]
    const chips = `<div class="f-chips" role="group" aria-label="Show"><button type="button" data-kind="" aria-pressed="true">Everything <small>${total}</small></button>${KINDS.map(([, id, name]) => [id, name, groups.find(([g]) => g === id)![1].length] as const)
      .filter(([, , n]) => n)
      .map(([id, name, n]) => `<button type="button" data-kind="${id}" aria-pressed="false">${name} <small>${n}</small></button>`)
      .join("")}</div>`
    const picks =
      `<div class="f-pick"><label class="find">Find<input type="search" data-by="words" placeholder="A customer or a program" autocomplete="off"></label>` +
      `<label>Status<select data-by="year"><option value="">Any status</option><option value="running">Still running</option><option value="finished">Finished</option><option value="unknown">Not confirmed</option></select></label>` +
      `<p class="f-count" aria-live="polite"><span>${count(total)}</span><button type="button" class="f-clear" hidden>Clear filters</button></p></div>`
    const legend = `<p class="c-legend">${(["f", "x", "o", "u"] as const).map((c) => `<span><i class="d-${c}"></i>${WORD[c].replace(/^./, (ch) => ch.toUpperCase())}</span>`).join("")}</p>`
    const sections = groups
      .filter(([, xs]) => xs.length)
      .map(([id, xs]) => {
        const [, , name, about] = KINDS.find(([, k]) => k === id)!
        return `<section><h2>${esc(name)} <small>${count(xs.length)}</small></h2><p class="c-about">${esc(about)}</p><ul class="a-rows c-rows">${xs.join("")}</ul></section>`
      })
      .join("")
    return [
      `<p class="lede">Every deal Rocket Lab has signed for more than one launch, every government program it can win orders from, and every spacecraft it has been paid to build, with how far along each one is.</p>`,
      `<div class="tiles o-tiles c-nums">${tiles.join("")}</div>`,
      `<div class="a-list c-list" data-shown="200" data-unit="entry|entries">${chips}${picks}${legend}${sections}<p class="a-none" hidden>Nothing matches. Try fewer words, or clear the filters.</p><button type="button" class="f-more" hidden>Show more</button></div>`,
    ].join("\n\n")
  }

  return {
    /** The list, and every contract page that has a headline and a kind. */
    applies: (p: Page) => p.src === LIST || (p.src.startsWith(DIR) && Boolean(p.data.headline && p.data.kind)),
    isList: (p: Page) => p.src === LIST,
    build: (p: Page, body: string, data: Record<string, any>) => (p.src === LIST ? index() + "\n" : item(p, body, data) + "\n"),
  }
}
