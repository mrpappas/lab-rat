/**
 * The program of the Electron upgrade simulator, in the reader's browser. The page downloads it only when it is opened
 * (upgradeScript in scripts/upgrade.ts). It reads the sliders, runs the model (model.ts) and redraws the page (view.ts).
 * The slider positions are kept in the address after "#u=", so a design can be shared as a link.
 */
import { LIMITS, NONE, type Base, type Orbit, type Up } from "./model"
import { PRESETS, render, said } from "./view"

const KEYS = LIMITS.map(([k]) => k)

function start(box: HTMLElement) {
  const b: Base = JSON.parse(box.dataset.base!)
  const up: Up = { ...NONE }
  let orbit: Orbit = "leo"
  const inputs = new Map(KEYS.map((k) => [k, box.querySelector<HTMLInputElement>(`input[data-key="${k}"]`)!]))
  const part = (name: string) => box.querySelector<HTMLElement>(`[data-part="${name}"]`)!
  const clamp = (k: keyof Up, v: number) => {
    const [, least, most, step] = LIMITS.find(([key]) => key === k)!
    return Math.min(most, Math.max(least, Math.round((isFinite(v) ? v : 0) / step) * step))
  }

  // a design from a link: "#u=1.6,0.4,10,10,0,0,0,0,0,leo"
  const fromAddress = () => {
    const m = location.hash.match(/^#u=([\d.,]+)(?:,(leo|sso))?$/)
    if (!m) return
    m[1].split(",").forEach((v, i) => KEYS[i] && (up[KEYS[i]] = clamp(KEYS[i], +v)))
    orbit = (m[2] as Orbit) ?? "leo"
  }
  const toAddress = () => {
    const changed = KEYS.some((k) => up[k]) || orbit !== "leo"
    const hash = changed ? `#u=${KEYS.map((k) => +up[k].toFixed(2)).join(",")},${orbit}` : ""
    history.replaceState(history.state, "", location.pathname + location.search + hash)
  }

  /** A ready-made change counts as on when each of its sliders is at its value. */
  const isOn = (i: number) => Object.entries(PRESETS[i][2]).every(([k, v]) => Math.abs(up[k as keyof Up] - (v as number)) < 1e-9)

  const draw = () => {
    const out = render(b, up, orbit)
    part("drawing").innerHTML = out.drawing
    part("tiles").innerHTML = out.tiles
    part("goals").innerHTML = out.goals
    part("notes").innerHTML = out.notes
    part("table").innerHTML = out.table
    for (const k of KEYS) {
      const input = inputs.get(k)!
      input.value = String(up[k])
      const words = said(b, k, up[k])
      box.querySelector(`output[data-out="${k}"]`)!.textContent = words
      input.setAttribute("aria-valuetext", words)
      input.closest(".eu-slider")!.classList.toggle("on", !!up[k])
    }
    for (const chip of box.querySelectorAll<HTMLElement>("[data-orbit]")) chip.setAttribute("aria-pressed", String(chip.dataset.orbit === orbit))
    for (const chip of box.querySelectorAll<HTMLElement>("[data-preset]")) {
      chip.setAttribute("aria-pressed", String(isOn(+chip.dataset.preset!)))
    }
    const reset = box.querySelector<HTMLButtonElement>("[data-reset]")
    if (reset) reset.disabled = KEYS.every((k) => !up[k])
    toAddress()
  }

  const onInput = (e: Event) => {
    const input = e.target as HTMLInputElement
    const k = input.dataset.key as keyof Up | undefined
    if (!k) return
    up[k] = clamp(k, +input.value)
    draw()
  }
  const onClick = (e: Event) => {
    const chip = (e.target as HTMLElement).closest<HTMLElement>("[data-orbit], [data-preset], [data-reset], [data-copy]")
    if (!chip) return
    if (chip.dataset.orbit) orbit = chip.dataset.orbit as Orbit
    else if (chip.dataset.reset) Object.assign(up, NONE)
    else if (chip.dataset.preset) {
      // a switch: on sets its sliders, off puts those sliders back to the baseline. The others stay where they are
      const set = PRESETS[+chip.dataset.preset][2] as Partial<Up>
      const off = isOn(+chip.dataset.preset)
      for (const k of Object.keys(set) as (keyof Up)[]) up[k] = off ? 0 : set[k]!
    }
    else {
      navigator.clipboard?.writeText(location.href).then(
        () => { chip.textContent = "Link copied"; setTimeout(() => (chip.textContent = "Copy link to this configuration"), 2000) },
        () => { chip.textContent = "Copy the address from the address bar" },
      )
      return
    }
    draw()
  }
  box.addEventListener("input", onInput)
  box.addEventListener("click", onClick)
  for (const input of inputs.values()) input.disabled = false
  fromAddress()
  box.classList.add("live")
  draw()
  return () => {
    box.removeEventListener("input", onInput)
    box.removeEventListener("click", onClick)
  }
}

;(window as any).rklbUpgrade = start
