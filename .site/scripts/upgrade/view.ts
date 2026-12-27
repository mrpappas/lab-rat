/**
 * What the Electron upgrade simulator shows for a set of slider positions: the drawing, the large numbers, the goals,
 * the warnings and the table. Each function returns HTML as text, so the same code draws the page when the site is built
 * (today's Electron, for readers without JavaScript and for link previews) and again in the browser on every change.
 * Colors are classes and `var(--name)` only: the colors themselves are in palette.scss.
 */
import { NONE, run, warnings, type Base, type Orbit, type Result, type Stage, type Up } from "./model"

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const kg = (x: number) => `${Math.round(x).toLocaleString("en-US")} kg`
const m1 = (x: number) => `${x.toFixed(1)} m`
const f = (x: number) => x.toFixed(1)
export const ORBIT: Record<Orbit, string> = { leo: "LEO", sso: "500 km SSO" }

// ---------- the drawing ----------
// Where things are along today's rocket, in metres from the nozzle exits. Rocket Lab publishes the 18 m, the 12.1 m first stage,
// the 2.4 m second stage and the 2.5 m fairing; the rest is read off its cutaway.
const NOZZLE = 0.35 // the nozzles end here
const BAY = 1.3 // the engines, their thrust structure and the battery packs end here
const S1_TOP = 12.1
const INTERSTAGE = 1.0
const S2_LENGTH = 2.4
const NOSE = 1.3 // the curved part of the fairing
const S1_CUT = 6.7 // a stretch is drawn as a new barrel here, between the two tanks
const S2_CUT = 1.2 // and this far up the second stage

type Frame = { width: number; k: number; x0: number; font: number; top: number; gap: number; narrow: boolean }
const WIDE: Frame = { width: 1000, k: 40, x0: 40, font: 17, top: 40, gap: 112, narrow: false }
const NARROW: Frame = { width: 520, k: 21.5, x0: 20, font: 17, top: 36, gap: 92, narrow: true }

/** One rocket, lying on its side with the engines on the left. `ghost` is today's Electron: an outline only. */
function rocket(b: Base, r: Result, base: Result, fr: Frame, yc: number, ghost: boolean, sheen = "") {
  const X = (m: number) => (fr.x0 + m * fr.k).toFixed(1)
  const R = (b.diameter / 2) * fr.k
  const s1 = r.s1.length
  const s2 = r.s2.length
  const s1Top = S1_TOP + s1
  const s2Base = s1Top + INTERSTAGE
  const s2Top = s2Base + S2_LENGTH + s2
  const tip = s2Top + b.height - (S1_TOP + INTERSTAGE + S2_LENGTH)
  const shoulder = tip - NOSE
  const top = (yc - R).toFixed(1)
  const bottom = (yc + R).toFixed(1)
  const hull = `M${X(NOZZLE)} ${top}H${X(shoulder)}Q${X(tip - 0.25)} ${top} ${X(tip)} ${yc}Q${X(tip - 0.25)} ${bottom} ${X(shoulder)} ${bottom}H${X(NOZZLE)}Z`
  const nozzles = [-0.38, 0, 0.38]
    .map((at) => {
      const y = yc + at * fr.k
      return `<path d="M${X(NOZZLE + 0.02)} ${(y - 0.07 * fr.k).toFixed(1)}L${X(0)} ${(y - 0.15 * fr.k).toFixed(1)}V${(y + 0.15 * fr.k).toFixed(1)}L${X(NOZZLE + 0.02)} ${(y + 0.07 * fr.k).toFixed(1)}Z"/>`
    })
    .join("")
  if (ghost) return `<g class="eu-ghost"><path d="${hull}"/><g>${nozzles}</g></g>`
  const seam = (at: number) => `<path class="eu-seam" d="M${X(at)} ${top}V${bottom}"/>`
  const added = (from: number, length: number) =>
    length > 0.001 ? `<rect class="eu-add" x="${X(from)}" y="${top}" width="${(length * fr.k).toFixed(1)}" height="${(2 * R).toFixed(1)}"/><text class="eu-plus" x="${X(from + length / 2)}" y="${(yc - R - 7).toFixed(1)}" text-anchor="middle">+${m1(length)}</text>` : ""
  // the battery packs, as long as they are heavy: 250 kg is drawn 0.7 m long
  const pack = (from: number, stage: Stage, was: Stage, share: number) =>
    `<rect class="eu-cell${Math.abs(stage.battery - was.battery) > 0.5 ? " changed" : ""}" x="${X(from)}" y="${(yc - R * share).toFixed(1)}" width="${Math.max(2, (stage.battery / 250) * 0.7 * fr.k).toFixed(1)}" height="${(2 * R * share).toFixed(1)}" rx="1.5"/>`
  const engines = Math.abs(r.s1.engines - base.s1.engines) > 0.5 || r.s1.thrust !== base.s1.thrust
  return `<g class="eu-rocket">
<path class="eu-hull" fill="url(#${sheen})" d="${hull}"/>
${added(S1_CUT, s1)}${added(s2Base + S2_CUT, s2)}
${seam(BAY)}${seam(s1Top)}${seam(s2Base)}${seam(s2Top)}
${pack(NOZZLE + 0.12, r.s1, base.s1, 0.62)}${pack(s2Base + 0.1, r.s2, base.s2, 0.5)}
<g class="eu-nozzles${engines ? " changed" : ""}">${nozzles}</g>
</g>`
}

function draw(b: Base, r: Result, base: Result, orbit: Orbit, fr: Frame) {
  const X = (m: number) => fr.x0 + m * fr.k
  const R = (b.diameter / 2) * fr.k
  const y1 = fr.top + R
  const y2 = y1 + fr.gap
  const s1Top = S1_TOP + r.s1.length
  const s2Base = s1Top + INTERSTAGE
  const s2Top = s2Base + S2_LENGTH + r.s2.length
  // the parts, named under the lower rocket
  const parts: [number, number, string, string][] = [
    [0, s1Top, "Stage 1", m1(s1Top)],
    [s1Top, s2Base, "", ""], // the interstage: too short for a name
    [s2Base, s2Top, "Stage 2", m1(s2Top - s2Base)],
    [s2Top, r.height, "Fairing", ""],
  ]
  const by = y2 + R + 10
  const brackets = parts
    .map(([from, to, name, length]) => {
      const a = X(from) + 2
      const z = X(to) - 2
      const words = fr.narrow && name === "Fairing" ? "" : [name, length].filter(Boolean).join(" · ")
      return `<path class="eu-bracket" d="M${a.toFixed(1)} ${by}v6H${z.toFixed(1)}v-6"/>${words ? `<text x="${((a + z) / 2).toFixed(1)}" y="${by + 9 + fr.font}" text-anchor="middle">${esc(words)}</text>` : ""}`
    })
    .join("")
  // a ruler along the bottom
  const ry = by + 22 + fr.font * 1.6
  const last = Math.ceil(Math.max(r.height, b.height))
  let ruler = `<path class="eu-rule" d="M${X(0)} ${ry}H${X(last).toFixed(1)}"/>`
  for (let at = 0; at <= last; at++) {
    const big = at % 5 === 0
    ruler += `<path class="eu-rule" d="M${X(at).toFixed(1)} ${ry}v${big ? 8 : 4}"/>`
    if (big) ruler += `<text class="eu-dim" x="${X(at).toFixed(1)}" y="${ry + 10 + fr.font}" text-anchor="middle">${at}${at === 0 ? " m" : ""}</text>`
  }
  const height = ry + 16 + fr.font
  // the name of each rocket sits above it, clear of the "+1.6 m" over a new barrel
  const head = (y: number, name: string, what: string, twr = "") => `<text class="eu-name" x="${fr.x0}" y="${(y - R - (fr.narrow ? 24 : 28)).toFixed(1)}">${esc(name)}<tspan class="eu-dim" dx="10">${esc(what)}</tspan>${twr && !fr.narrow ? `<tspan class="eu-dim" dx="10">${esc(twr)}</tspan>` : ""}</text>`
  const said = `Two side views to the same scale. Baseline Electron: ${m1(b.height)}, ${kg(base.payload)} to ${ORBIT[orbit]}. Modified: ${m1(r.height)}, ${kg(r.payload)}.`
  return `<svg class="eu-draw ${fr.narrow ? "narrow" : "wide"}" viewBox="0 0 ${fr.width} ${height.toFixed(0)}" role="img" aria-label="${esc(said)}" style="font-size:${fr.font}px">
<defs><linearGradient id="eu-sheen-${fr.narrow ? "n" : "w"}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ns-body-1)"/><stop offset="0.3" stop-color="var(--ns-body-2)"/><stop offset="0.62" stop-color="var(--ns-body-3)"/><stop offset="1" stop-color="var(--ns-body-4)"/></linearGradient></defs>
${head(y1, "Baseline", `${m1(b.height)} · ${kg(base.payload)} to ${ORBIT[orbit]}`)}
${rocket(b, base, base, fr, y1, true)}
${head(y2, "Modified", `${m1(r.height)} · ${kg(r.payload)} to ${ORBIT[orbit]}`, `· lift-off T/W ${r.twr.toFixed(2)}`)}
${rocket(b, r, base, fr, y2, false, `eu-sheen-${fr.narrow ? "n" : "w"}`)}
${brackets}
${ruler}
</svg>`
}

/** Both sizes of the drawing: the page shows the one that fits the screen. */
export const drawing = (b: Base, r: Result, base: Result, orbit: Orbit) => draw(b, r, base, orbit, WIDE) + draw(b, r, base, orbit, NARROW)

// ---------- the numbers ----------
const tile = (name: string, value: string, under: string, cls = "") => `<div class="tile-num${cls ? ` ${cls}` : ""}"><div class="top"><span>${esc(name)}</span></div><div class="num">${value}</div><div class="was">${under}</div></div>`
const signed = (x: number, digits = 0) => (Math.abs(x) < 0.5 * 10 ** -digits ? "no change" : `${x > 0 ? "+" : "−"}${Math.abs(x).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`)

export function tiles(b: Base, r: Result, base: Result, orbit: Orbit) {
  const more = r.payload - base.payload
  const gain = Math.abs(more) < 0.5 ? "Baseline" : `${signed(more)} kg (${signed((more / base.payload) * 100)}%) against ${kg(base.payload)}`
  const twr = r.twr < 1.15 ? "bad" : r.twr < 1.25 ? "warn" : ""
  return `<div class="tiles o-tiles hw-tiles n4">${[
    tile(`Payload to ${ORBIT[orbit]}`, kg(r.payload), gain, "eu-main"),
    tile("Lift-off mass", kg(r.liftoff), `Baseline ${kg(base.liftoff)}`),
    tile("Lift-off T/W", r.twr.toFixed(2), `Baseline ${base.twr.toFixed(2)}${twr ? `. ${twr === "bad" ? "Below 1.15" : "Below 1.25"}` : ""}`, twr && `eu-${twr}`),
    tile("Height", m1(r.height), `Baseline ${m1(base.height)}, fineness ratio ${(r.height / b.diameter).toFixed(1)}`),
  ].join("")}</div>`
}

/** Three payload targets: 50, 100 and 200 kg above the baseline. */
export function goals(r: Result, base: Result) {
  return `<p class="eu-goals"><span>Targets</span>${[50, 100, 200]
    .map((more) => {
      const done = r.payload >= base.payload + more - 0.5
      return `<b class="${done ? "done" : ""}"><i aria-hidden="true">${done ? "✓" : ""}</i>${kg(base.payload + more)}<small>${done ? " met" : ""}</small></b>`
    })
    .join("")}</p>`
}

export function notes(b: Base, r: Result) {
  const all = warnings(b, r)
  return all.length ? `<ul class="eu-notes">${all.map((w) => `<li class="${w.bad ? "bad" : "warn"}"><b>${w.bad ? "Outside the model’s range." : "Caution."}</b> ${esc(w.text)}</li>`).join("")}</ul>` : ""
}

export function table(b: Base, r: Result, base: Result, orbit: Orbit) {
  const row = (name: string, was: number, now: number, show: (x: number) => string, digits = 0) => {
    const same = Math.abs(now - was) < 0.5 * 10 ** -digits
    return `<tr${same ? "" : ' class="changed"'}><th scope="row">${esc(name)}</th><td>${show(was)}</td><td>${show(now)}</td></tr>`
  }
  const head = (name: string) => `<tr class="eu-group"><th scope="colgroup" colspan="3">${esc(name)}</th></tr>`
  const s = (x: number) => `${Math.round(x)} s`
  const kn = (x: number) => `${f(x)} kN`
  const ms = (x: number) => `${Math.round(x).toLocaleString("en-US")} m/s`
  const stage = (name: string, was: Stage, now: Stage, engines: string) =>
    [
      head(name),
      row("Propellant", was.prop, now.prop, kg),
      row(engines, was.engines, now.engines, kg),
      row("Batteries", was.battery, now.battery, kg),
      row("Structure and systems", was.structure, now.structure, kg),
      row("Dry mass", was.dry, now.dry, kg),
      row("Thrust", was.thrust, now.thrust, kn, 1),
      row("Specific impulse", was.isp, now.isp, (x) => `${f(x)} s`, 1),
      row("Burn time", was.burn, now.burn, s),
      row("Δv (ideal)", name === "Stage 1" ? base.dv1 : base.dv2, name === "Stage 1" ? r.dv1 : r.dv2, ms),
    ].join("")
  return `<table class="eu-table"><thead><tr><th scope="col">Quantity</th><th scope="col">Baseline</th><th scope="col">Modified</th></tr></thead><tbody>
${stage("Stage 1", base.s1, r.s1, `Engines (${b.engines})`)}
${stage("Stage 2", base.s2, r.s2, "Engine")}
${head("Whole vehicle")}
${row("Kick stage", base.kick, r.kick, kg)}
${row("Fairing", base.fairing, r.fairing, kg)}
${row(`Payload to ${ORBIT[orbit]}`, base.payload, r.payload, kg)}
${row("Lift-off mass", base.liftoff, r.liftoff, kg)}
${row("Height", base.height, r.height, m1, 1)}
${row("Lift-off T/W", base.twr, r.twr, (x) => x.toFixed(2), 2)}
${row("Stage 2 T/W at ignition", base.twr2, r.twr2, (x) => x.toFixed(2), 2)}
${row("Added gravity loss", 0, r.penalty, (x) => (Math.abs(x) < 0.5 ? "0 m/s" : `${signed(x)} m/s`))}
${row("Δv required (calibrated)", base.needed, r.needed, ms)}
</tbody></table>`
}

/** Everything that changes with the sliders, for one set of positions. */
export function render(b: Base, u: Up, orbit: Orbit) {
  const base = run(b, NONE, orbit)
  const r = run(b, u, orbit)
  return { r, base, drawing: drawing(b, r, base, orbit), tiles: tiles(b, r, base, orbit), goals: goals(r, base), notes: notes(b, r), table: table(b, r, base, orbit) }
}

// ---------- the sliders ----------
/** The sliders in their groups: [key, name, what it stands for]. Their limits are LIMITS in model.ts. */
export const SLIDERS: [string, [keyof Up, string, string][]][] = [
  [
    "Tanks",
    [
      ["s1Stretch", "Stage 1 tank stretch", "Added barrel length at 1,150 kg of propellant per metre. Battery mass scales with propellant load: pump energy per kilogram is constant."],
      ["s2Stretch", "Stage 2 tank stretch", "Higher payload sensitivity per metre than stage 1. Lowers T/W at ignition and lengthens the burn on a single engine."],
    ],
  ],
  [
    "Engines",
    [
      ["thrust1", "Stage 1 thrust", "Uprated sea-level Rutherford. Raises lift-off T/W and shortens the burn, which cuts gravity loss. Engine mass grows 0.3% per 1% of thrust."],
      ["thrust2", "Stage 2 thrust", "Uprated vacuum Rutherford. Restores T/W at ignition on a stretched stage."],
      ["isp", "Specific impulse", "Added to both stages: combustion efficiency, chamber pressure or a higher vacuum expansion ratio."],
      ["engine", "Engine mass", "Applied to all ten engines: 315 kg on stage 1, 35 kg on stage 2 at baseline."],
    ],
  ],
  [
    "Mass",
    [
      ["structure", "Structure and systems", "Dry mass other than engines and batteries, on both stages: tanks, interstage, harness, avionics."],
      ["battery", "Battery specific energy", "Pack-level Wh/kg. Battery mass falls in inverse proportion. The 2020 payload increase came mainly from here."],
      ["kick", "Kick stage dry mass", "Carried to orbit, so it trades 1:1 with payload."],
    ],
  ],
]

/** What a slider's position means, in words beside its name. */
export function said(b: Base, key: keyof Up, v: number): string {
  if (!v) return "Baseline"
  const n = (x: number) => Math.round(x).toLocaleString("en-US")
  switch (key) {
    case "s1Stretch":
    case "s2Stretch":
      return `+${v.toFixed(key === "s1Stretch" ? 1 : 2)} m, +${n(v * b.propPerM)} kg of propellant`
    case "thrust1":
      return `+${v}%, ${f(b.thrust1 * (1 + v / 100))} kN at lift-off`
    case "thrust2":
      return `+${v}%, ${f(b.thrust2 * (1 + v / 100))} kN`
    case "isp":
      return `+${v} s`
    case "engine":
      return `−${v}%, ${f(b.engineMass * (1 - v / 100))} kg each`
    case "structure":
      return `−${v}%`
    case "battery":
      return `+${v}%`
    case "kick":
      return `−${v} kg, ${n(b.kick - v)} kg left`
  }
}

/** Ready-made sets of changes: [name, what it tries, the slider positions]. */
export const PRESETS: [string, string, Partial<Up>][] = [
  ["Baseline", "All parameters at today’s values", {}],
  ["Tank stretch", "Stage 1 +1.6 m, stage 2 +0.4 m, no other change", { s1Stretch: 1.6, s2Stretch: 0.4 }],
  ["Mass reduction", "Engines −10%, structure −5%, kick stage −5 kg, Isp +2 s, no stretch", { engine: 10, structure: 5, kick: 5, isp: 2 }],
  ["Battery +30%", "Battery specific energy +30%, no other change", { battery: 30 }],
  ["Stretch and uprate", "The tank stretch with +10% thrust on both stages", { s1Stretch: 1.6, s2Stretch: 0.4, thrust1: 10, thrust2: 10 }],
  ["Combined", "A larger stretch with +15% thrust, Isp +3 s and the mass reductions", { s1Stretch: 2.4, s2Stretch: 0.6, thrust1: 15, thrust2: 15, isp: 3, engine: 10, structure: 5, battery: 30, kick: 5 }],
]
