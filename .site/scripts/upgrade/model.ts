/**
 * The sums behind the Electron upgrade simulator. The same file runs when the site is built (scripts/upgrade.ts,
 * for the numbers shown before the page's program has loaded) and in the reader's browser (scripts/upgrade/client.ts).
 *
 * It is a what-if model of our own, not Rocket Lab's. The method:
 *   1. Work out how much velocity today's Electron gives its published payload, with the rocket equation.
 *      That number is taken as what the orbit costs, losses included.
 *   2. Change the rocket, add a penalty for the extra time spent fighting gravity, and find the payload
 *      that still reaches the same number.
 * So only differences from today's rocket matter, and an error in the starting masses mostly cancels out.
 * The starting numbers are typed in the note (`## Starting numbers`), not here.
 */

export const G0 = 9.80665

/** Today's Electron, as the model sees it. Masses in kg, lengths in m, thrust in kN, burn times and specific impulse in s. */
export type Base = {
  height: number
  diameter: number
  s1Prop: number
  engines: number
  engineMass: number
  s1Battery: number
  s1Structure: number
  s2Prop: number
  s2Engine: number
  s2Battery: number
  s2Structure: number
  fairing: number
  kick: number
  thrust1: number
  thrust2: number
  isp1: number
  isp2: number
  burn1: number
  burn2: number
  leo: number
  sso: number
  /** propellant in one metre of tank */
  propPerM: number
  /** structure added with one metre of tank, on each stage */
  tank1PerM: number
  tank2PerM: number
  /** share of the first stage's extra burn time that is lost to gravity, and of the second stage's */
  loss1: number
  loss2: number
  /** how much an engine's mass grows for each 1% of extra thrust, in % */
  thrustMass: number
}

/** The sliders. Every one is 0 for today's Electron. */
export type Up = {
  /** metres of tank added to each stage */
  s1Stretch: number
  s2Stretch: number
  /** % more thrust from the first stage engines, and from the vacuum engine */
  thrust1: number
  thrust2: number
  /** seconds of specific impulse added to both stages */
  isp: number
  /** % off the mass of every engine */
  engine: number
  /** % off the structure of both stages */
  structure: number
  /** % more energy in each kilogram of battery */
  battery: number
  /** kg off the kick stage */
  kick: number
}

export const NONE: Up = { s1Stretch: 0, s2Stretch: 0, thrust1: 0, thrust2: 0, isp: 0, engine: 0, structure: 0, battery: 0, kick: 0 }
export type Orbit = "leo" | "sso"

/** The sliders: [key, least, most, step]. */
export const LIMITS: [keyof Up, number, number, number][] = [
  ["s1Stretch", 0, 3, 0.1],
  ["s2Stretch", 0, 1, 0.05],
  ["thrust1", 0, 20, 1],
  ["thrust2", 0, 20, 1],
  ["isp", 0, 6, 0.5],
  ["engine", 0, 20, 1],
  ["structure", 0, 15, 1],
  ["battery", 0, 40, 1],
  ["kick", 0, 10, 1],
]

export type Stage = { prop: number; engines: number; battery: number; structure: number; dry: number; burn: number; thrust: number; isp: number; length: number }
export type Result = {
  payload: number
  liftoff: number
  height: number
  twr: number
  twr2: number
  s1: Stage
  s2: Stage
  kick: number
  fairing: number
  /** velocity each stage gives the payload, in m/s, and the penalty for the longer burns */
  dv1: number
  dv2: number
  penalty: number
  needed: number
}

/** The rocket with the upgrades applied, without a payload yet. */
function vehicle(b: Base, u: Up) {
  const lighter = 1 - u.engine / 100
  const engine1 = b.engineMass * lighter * (1 + (b.thrustMass * u.thrust1) / 100)
  const engine2 = b.s2Engine * lighter * (1 + (b.thrustMass * u.thrust2) / 100)
  const cells = 1 + u.battery / 100
  const frame = 1 - u.structure / 100
  const p1 = b.s1Prop + b.propPerM * u.s1Stretch
  const p2 = b.s2Prop + b.propPerM * u.s2Stretch
  const s1: Stage = {
    prop: p1,
    engines: b.engines * engine1,
    // the pumps use the same energy for each kilogram of propellant, so the batteries grow with the tanks
    battery: (b.s1Battery * (p1 / b.s1Prop)) / cells,
    structure: (b.s1Structure + b.tank1PerM * u.s1Stretch) * frame,
    dry: 0,
    thrust: b.thrust1 * (1 + u.thrust1 / 100),
    isp: b.isp1 + u.isp,
    burn: (b.burn1 * (p1 / b.s1Prop)) / (1 + u.thrust1 / 100),
    length: 0,
  }
  const s2: Stage = {
    prop: p2,
    engines: engine2,
    battery: (b.s2Battery * (p2 / b.s2Prop)) / cells,
    structure: (b.s2Structure + b.tank2PerM * u.s2Stretch) * frame,
    dry: 0,
    thrust: b.thrust2 * (1 + u.thrust2 / 100),
    isp: b.isp2 + u.isp,
    burn: (b.burn2 * (p2 / b.s2Prop)) / (1 + u.thrust2 / 100),
    length: 0,
  }
  s1.dry = s1.engines + s1.battery + s1.structure
  s2.dry = s2.engines + s2.battery + s2.structure
  return { s1, s2, kick: b.kick - u.kick, fairing: b.fairing }
}

/** The velocity the two stages give a payload, in m/s. The second stage drops two of its three battery packs as they run down. */
function velocity(v: ReturnType<typeof vehicle>, payload: number) {
  const upper = v.s2.dry + v.s2.prop + v.kick + payload
  const liftoff = v.s1.dry + v.s1.prop + upper + v.fairing
  const dv1 = v.s1.isp * G0 * Math.log(liftoff / (liftoff - v.s1.prop))
  // the fairing goes early in the second stage's burn: it is counted as gone from the start of it
  let mass = upper
  let dv2 = 0
  for (let pack = 0; pack < 3; pack++) {
    const burned = v.s2.prop / 3
    dv2 += v.s2.isp * G0 * Math.log(mass / (mass - burned))
    mass -= burned
    if (pack < 2) mass -= v.s2.battery / 3
  }
  return { dv1, dv2, liftoff, upper }
}

export function run(b: Base, u: Up, orbit: Orbit = "leo"): Result {
  const today = vehicle(b, NONE)
  const was = velocity(today, orbit === "sso" ? b.sso : b.leo)
  const needed = was.dv1 + was.dv2
  const v = vehicle(b, u)
  // every extra second of burn is a second more of holding the rocket up against gravity
  const penalty = G0 * (b.loss1 * (v.s1.burn - today.s1.burn) + b.loss2 * (v.s2.burn - today.s2.burn))
  let low = 0
  let high = 3000
  for (let i = 0; i < 50; i++) {
    const mid = (low + high) / 2
    const got = velocity(v, mid)
    if (got.dv1 + got.dv2 - penalty >= needed) low = mid
    else high = mid
  }
  const payload = low
  const got = velocity(v, payload)
  v.s1.length = u.s1Stretch
  v.s2.length = u.s2Stretch
  return {
    payload,
    liftoff: got.liftoff,
    height: b.height + u.s1Stretch + u.s2Stretch,
    twr: (v.s1.thrust * 1000) / (got.liftoff * G0),
    twr2: (v.s2.thrust * 1000) / (got.upper * G0),
    s1: v.s1,
    s2: v.s2,
    kick: v.kick,
    fairing: v.fairing,
    dv1: got.dv1,
    dv2: got.dv2,
    penalty,
    needed,
  }
}

/** What to say when a design goes somewhere a real one would struggle. `bad` ones turn the readout red. */
export function warnings(b: Base, r: Result): { bad: boolean; text: string }[] {
  const out: { bad: boolean; text: string }[] = []
  if (r.twr < 1.15) out.push({ bad: true, text: `Lift-off T/W is ${r.twr.toFixed(2)}. Below about 1.15 the initial acceleration is under 0.15 g, and the linear gravity-loss term understates the loss.` })
  else if (r.twr < 1.25) out.push({ bad: false, text: `Lift-off T/W is ${r.twr.toFixed(2)}. Liquid-propellant launch vehicles typically lift off between 1.2 and 1.5. Add first stage thrust or shorten the stretch.` })
  if (r.twr2 < 0.7) out.push({ bad: false, text: `Stage 2 T/W at ignition is ${r.twr2.toFixed(2)}. Below about 0.7 the stage flies a lofted, pitched-up trajectory, and its gravity and steering losses exceed the linear term used here.` })
  if (r.height / b.diameter > 17.5) out.push({ bad: false, text: `Fineness ratio is ${(r.height / b.diameter).toFixed(1)} (${r.height.toFixed(1)} m on a ${b.diameter} m diameter; baseline ${(b.height / b.diameter).toFixed(1)}). Bending loads at max-q and the first bending mode frequency are not modelled.` })
  return out
}
