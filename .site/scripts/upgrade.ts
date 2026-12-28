/**
 * The Electron upgrade simulator (`Hardware/Launch Vehicles/Electron Upgrade Simulator.md`): sliders for the changes
 * that could give Electron more payload, a side view that grows with the tanks, and the numbers that result.
 * Also the banner on the Electron page that leads to it.
 *
 * The numbers are our own estimates, and the box at the top says so: Rocket Lab has published no configuration for an upgrade.
 *
 * In the vault the note stays a plain note. The website reads it like this:
 * - "## Summary": the paragraph in the box at the top ("About this model", which starts folded on a phone)
 * - "## Starting numbers": a table of `Quantity | Value | Source`. The first number in each value is what the model starts from,
 *   so a figure corrected in the note is corrected in the simulator. The names in the first column are the ones in ROWS below
 * - every other section is shown under the simulator as it is written
 * The sums are in scripts/upgrade/model.ts, what is drawn in scripts/upgrade/view.ts, and the program that runs in the
 * reader's browser in scripts/upgrade/client.ts. The rules are in CLAUDE.md under "Electron upgrade simulator".
 */
import { buildSync } from "esbuild"
import fs from "node:fs"
import path from "node:path"
import { LIMITS, NONE, type Base } from "./upgrade/model"
import { ORBIT, PRESETS, SLIDERS, render, said } from "./upgrade/view"

type Page = { src: string; dest: string; data: Record<string, any>; body: string }
type Site = {
  url: (dest: string) => string
  /** Cleans text that stays as it was written. */
  clean: (p: Page, body: string) => string
}

export const UPGRADE = "Hardware/Launch Vehicles/Electron Upgrade Simulator.md"
const ROCKET = "Hardware/Launch Vehicles/Electron.md"
const here = path.resolve("scripts/upgrade")

/** The rows of "Starting numbers", by name, and the number used if a row is missing (the build log then says so). */
export const ROWS: Record<string, number> = {
  Height: 18,
  Diameter: 1.2,
  "Payload to LEO": 300,
  "Payload to 500 km SSO": 200,
  "Lift-off thrust": 190,
  "Second stage thrust": 25.8,
  "First stage specific impulse": 300,
  "Second stage specific impulse": 343,
  "First stage burn time": 150,
  "Second stage burn time": 300,
  "First stage engines": 9,
  "Engine mass": 35,
  "First stage propellant": 9250,
  "First stage dry mass": 950,
  "First stage batteries": 250,
  "Second stage propellant": 2150,
  "Second stage dry mass": 250,
  "Second stage batteries": 60,
  Fairing: 44,
  "Kick stage dry mass": 40,
  "Propellant per metre of tank": 1150,
  "First stage structure per metre of tank": 25,
  "Second stage structure per metre of tank": 20,
  "First stage gravity loss": 0.5,
  "Second stage gravity loss": 0.08,
  "Engine mass per thrust": 0.3,
}

/** The sliders as they are laid out, three to a row: tanks and specific impulse, thrust and engine mass, then the other masses. */
const GRID = ["s1Stretch", "s2Stretch", "isp", "thrust1", "thrust2", "engine", "structure", "battery", "kick"]

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const plain = (v: unknown) =>
  String(v ?? "")
    .replace(/\[\[([^\]]+)\]\]/g, (_, l: string) => l.split("|").pop()!.split("#")[0])
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|\*|<[^>]+>/g, "")
    .trim()

/** The sections of the note: [heading, text]. */
const sectionsOf = (body: string) => [...body.matchAll(/^## (.+)\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)].map((m) => [m[1].trim(), m[2].trim()] as [string, string])

/** The numbers typed under "Starting numbers": the first number of each row's value. `missing` names the rows that are not there. */
export function readStart(body: string) {
  const text = sectionsOf(body).find(([name]) => /^starting numbers$/i.test(name))?.[1] ?? ""
  const typed = new Map<string, number>()
  for (const line of text.split("\n")) {
    if (!line.trim().startsWith("|")) continue
    const cells = line.replace(/\\\|/g, "\u0000").split("|").slice(1, -1).map((c) => c.replace(/\u0000/g, "|").trim())
    const number = cells[1]?.match(/-?\d[\d,]*(?:\.\d+)?/)?.[0]
    if (cells[0] && number) typed.set(cells[0].toLowerCase(), +number.replace(/,/g, ""))
  }
  const missing: string[] = []
  const v = (name: string) => typed.get(name.toLowerCase()) ?? (missing.push(name), ROWS[name])
  const base: Base = {
    height: v("Height"),
    diameter: v("Diameter"),
    leo: v("Payload to LEO"),
    sso: v("Payload to 500 km SSO"),
    thrust1: v("Lift-off thrust"),
    thrust2: v("Second stage thrust"),
    isp1: v("First stage specific impulse"),
    isp2: v("Second stage specific impulse"),
    burn1: v("First stage burn time"),
    burn2: v("Second stage burn time"),
    engines: v("First stage engines"),
    engineMass: v("Engine mass"),
    s2Engine: v("Engine mass"),
    s1Prop: v("First stage propellant"),
    s1Battery: v("First stage batteries"),
    s1Structure: 0,
    s2Prop: v("Second stage propellant"),
    s2Battery: v("Second stage batteries"),
    s2Structure: 0,
    fairing: v("Fairing"),
    kick: v("Kick stage dry mass"),
    propPerM: v("Propellant per metre of tank"),
    tank1PerM: v("First stage structure per metre of tank"),
    tank2PerM: v("Second stage structure per metre of tank"),
    loss1: v("First stage gravity loss"),
    loss2: v("Second stage gravity loss"),
    thrustMass: v("Engine mass per thrust"),
  }
  // what is left of each stage's dry mass once the engines and the batteries are taken off: tanks, interstage, wiring, avionics
  base.s1Structure = v("First stage dry mass") - base.engines * base.engineMass - base.s1Battery
  base.s2Structure = v("Second stage dry mass") - base.s2Engine - base.s2Battery
  return { base, missing: [...new Set(missing)], found: typed.size }
}

export function createUpgrade(pages: Page[], site: Site) {
  const note = pages.find((p) => p.src === UPGRADE)
  const rocket = pages.find((p) => p.src === ROCKET)
  const { base, missing } = readStart(note?.body ?? "")
  if (note && missing.length) console.warn(`Electron upgrade simulator: "Starting numbers" has no row named ${missing.map((m) => `"${m}"`).join(", ")}. The number in scripts/upgrade.ts is used instead.`)
  if (note && (base.s1Structure <= 0 || base.s2Structure <= 0)) console.warn("Electron upgrade simulator: the engines and batteries weigh more than a stage's dry mass. Check the rows of \"Starting numbers\".")

  const slider = ([key, name, hint]: (typeof SLIDERS)[number][1][number]) => {
    const [, least, most, step] = LIMITS.find(([k]) => k === key)!
    return `<label class="eu-slider" title="${esc(hint)}"><b>${esc(name)}</b><output data-out="${key}">${esc(said(base, key, 0))}</output><input type="range" data-key="${key}" min="${least}" max="${most}" step="${step}" value="0" disabled></label>`
  }

  function build(p: Page, data: Record<string, any>) {
    data.title = String(p.data.title ?? "Electron upgrade simulator").trim()
    data.description ??= plain(p.data.headline)
    data.cssclasses = [...(Array.isArray(data.cssclasses) ? data.cssclasses : []), "upgrade"]
    const sections = sectionsOf(p.body)
    const [summary] = (sections.find(([name]) => /^summary$/i.test(name))?.[1] ?? "").split(/\n\s*\n/)
    const today = render(base, NONE, "leo")
    const checked = String(p.data.last_checked instanceof Date ? p.data.last_checked.toISOString() : (p.data.last_checked ?? "")).slice(0, 10)
    const day = checked && new Date(checked + "T00:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
    // one block of HTML: a blank line inside it would end it
    const widget = `<div class="eu" data-base="${esc(JSON.stringify(base))}">
<p class="eu-wait">The sliders need JavaScript. Without it this page shows the baseline vehicle.</p>
<div class="eu-bar">
<div class="f-chips eu-presets" role="group" aria-label="Ready-made changes, which can be combined">${PRESETS.map(([name, what], i) => `<button type="button" data-preset="${i}" aria-pressed="false" title="${esc(what)}">${esc(name)}</button>`).join("")}<button type="button" class="eu-reset" data-reset="1" disabled>Reset</button></div>
<div class="f-chips eu-orbits" role="group" aria-label="Orbit">${(Object.keys(ORBIT) as (keyof typeof ORBIT)[]).map((o) => `<button type="button" data-orbit="${o}" aria-pressed="${o === "leo"}">${esc(ORBIT[o])}</button>`).join("")}</div>
</div>
<div class="eu-stage"><div data-part="drawing">${today.drawing}</div><p class="eu-key"><span><i class="k-add"></i>Tank added</span><span><i class="k-cell"></i>Battery packs, length proportional to mass</span><span>To scale. A simplified side view of our own.</span></p></div>
<div data-part="tiles">${today.tiles}</div>
<div class="eu-controls" role="group" aria-label="Parameters">
${GRID.map((key) => slider(SLIDERS.flatMap(([, sliders]) => sliders).find(([k]) => k === key)!)).join("\n")}
</div>
<div class="eu-after"><div data-part="goals">${today.goals}</div><button type="button" class="eu-copy" data-copy="1">Copy link to this configuration</button></div>
<div data-part="notes" aria-live="polite">${today.notes}</div>
<details class="eu-more"><summary>What each parameter changes</summary><dl>${SLIDERS.flatMap(([, sliders]) => sliders).map(([, name, hint]) => `<dt>${esc(name)}</dt><dd>${esc(hint)}</dd>`).join("")}</dl></details>
<details class="eu-more"><summary>Mass and performance breakdown</summary><div class="eu-results"><div data-part="table">${today.table}</div><p class="f-fresh">Rows in bold differ from the baseline. All values are outputs of the model described below.</p></div></details>
</div>`.replace(/\n\s*\n/g, "\n")
    return [
      `<div class="filed-by"><p>${rocket ? `<a class="internal" href="${esc(site.url(rocket.dest))}">Electron</a> · ` : ""}${esc(["Our own estimates", day && `Checked ${day}`].filter(Boolean).join(" · "))}</p></div>`,
      `<p class="lede">${esc(plain(p.data.headline))}</p>`,
      // folded on a phone by upgradeScript, so the simulator starts on the first screen; open everywhere else, and without JavaScript
      summary ? `<details class="eu-gate" open><summary>About this model</summary>\n\n${site.clean(p, summary)}\n\n</details>` : "",
      widget,
      ...sections.filter(([name]) => !/^summary$/i.test(name)).map(([name, text]) => `## ${name}\n\n${site.clean(p, text)}`),
    ]
      .filter(Boolean)
      .join("\n\n")
  }

  /** Writes the program the page downloads when it is opened. It is not named after its folder: Quartz would turn "upgrade/upgrade.js" into "upgrade/index.js". */
  function write(dir: string) {
    if (!note) return
    fs.mkdirSync(dir, { recursive: true })
    buildSync({ entryPoints: [path.join(here, "client.ts")], outfile: path.join(dir, "simulator.js"), bundle: true, minify: true, format: "iife", target: "es2020", logLevel: "warning" })
    const today = render(base, NONE, "leo").r
    console.log(`Electron upgrade simulator: starts from ${Math.round(today.liftoff).toLocaleString("en-US")} kg at lift-off, thrust-to-weight ${today.twr.toFixed(2)}, ${Math.round(today.dv1 + today.dv2).toLocaleString("en-US")} m/s to LEO`)
  }

  /** The banner on the Electron page, at the end of "Performance": a small drawing and the way to the simulator. */
  function banner(body: string) {
    if (!note) return body
    const mini = `<svg class="eu-mini" viewBox="0 0 150 56" aria-hidden="true"><path class="g" d="M6 8h92q10 0 14 6q-4 6-14 6H6z"/><path class="r" d="M6 36h112q10 0 14 6q-4 6-14 6H6z"/><path class="a" d="M52 36h20v12H52z"/></svg>`
    const html = `<div class="ns-banner-box"><a class="ns-banner eu-banner" data-no-popover="true" href="${esc(site.url(note.dest))}">${mini}<span class="ns-b-text"><small>Upgrade simulator</small><b>Payload against tank stretch, thrust, Isp and dry mass</b><span class="ns-b-note">A parametric model calibrated to the published payload. The estimates are our own.</span></span><span class="ns-b-go">Open the simulator<i aria-hidden="true">→</i></span></a></div>`
    const at = body.search(/^## Kick Stage\s*$/m)
    if (at < 0) console.warn('Electron upgrade simulator: the Electron page has no "## Kick Stage" heading, so the banner that leads to the simulator is left off.')
    return at < 0 ? body : `${body.slice(0, at)}${html}\n\n${body.slice(at)}`
  }

  return { applies: (p: Page) => p === note, build: (p: Page, data: Record<string, any>) => build(p, data) + "\n", isRocket: (p: Page) => p.src === ROCKET, banner, write }
}

/** Runs in the reader's browser, on every page: on the simulator's page it fetches the program that runs the sliders. Other pages download nothing. */
export const upgradeScript = `document.addEventListener("nav", () => {
  const box = document.querySelector("article .eu")
  if (!box) return
  // on a phone the box that explains the model starts folded, so the simulator is on the first screen
  const about = document.querySelector("article details.eu-gate")
  if (about && matchMedia("(max-width: 700px)").matches) about.open = false
  const start = () => { const stop = window.rklbUpgrade?.(box); if (stop) window.addCleanup(stop) }
  if (window.rklbUpgrade) return start()
  const s = Object.assign(document.createElement("script"), { src: "/assets/upgrade/simulator.js", onload: start })
  document.head.append(s)
})`
