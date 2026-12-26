/**
 * Runs in the reader's browser, on the Satellite tracker page only: draws the globe and moves the satellites.
 * scripts/tracker.ts bundles it, with the SGP4 library, into assets/orbits/tracker.js, and builds the page around it.
 *
 * Every color is read from the page (the --trk-... names in palette.scss), so it follows light and dark mode.
 */
// The library's front door also pulls in a WebAssembly build that a page can't bundle, so the three parts used here are named one by one.
import { json2satrec } from "../../node_modules/satellite.js/dist/io.js"
import { gstime, propagate } from "../../node_modules/satellite.js/dist/propagation.js"
import type { SatRec } from "../../node_modules/satellite.js/dist/propagation/SatRec.js"
import { eciToGeodetic } from "../../node_modules/satellite.js/dist/transforms.js"

type Meta = { id: string; name: string; cospar: string; group: string; from: string; url: string; no?: string; date?: string; customer?: string; ops?: boolean; plane?: number; e: Record<string, any> }
type Place = { name: string; short: string; lat: number; lon: number; place?: string; planned: boolean; url: string; ground?: boolean; role?: string }
type Sat = Meta & { rec: SatRec; period: number; inc: number; lat: number; lon: number; alt: number; vel: number; ok: boolean; sx: number; sy: number; shown: boolean; li: HTMLElement | null }

const D2R = Math.PI / 180
const R2D = 180 / Math.PI
const TAU = Math.PI * 2
const RE = 6371
/** The lowest angle above the horizon at which an Iridium phone can use a satellite: it sets the size of the coverage circle. */
const MASK = 8.2 * D2R
const wrap = (a: number) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const thousands = (x: number) => Math.round(x).toLocaleString("en-US")
const day = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })

async function tracker(box: HTMLElement, stopped: { now: boolean }) {
  const stage = box.querySelector<HTMLElement>(".trk-stage")!
  const cv = stage.querySelector("canvas")!
  const ctx = cv.getContext("2d")!
  const info = box.querySelector<HTMLElement>(".trk-info")!
  const statsBox = box.querySelector<HTMLElement>(".trk-stats")!
  const stat = (k: string) => box.querySelector<HTMLElement>(`.trk-stats [data-s="${k}"]`)!
  const words = box.querySelector<HTMLInputElement>(".trk-find input")!
  const shownCount = box.querySelector<HTMLElement>(".trk-count span")!
  const hint = info.innerHTML

  const [data, land] = await Promise.all([
    fetch("/assets/orbits/tracker.json").then((r) => r.json()) as Promise<{ fetched: string; sats: Meta[]; sites: Place[]; ground?: Place[] }>,
    fetch("/assets/orbits/land.json").then((r) => r.json()).catch(() => []) as Promise<number[][]>,
  ])
  if (stopped.now) return

  const items = new Map([...box.querySelectorAll<HTMLElement>(".trk-list li")].map((li) => [li.dataset.id!, li]))
  const sats: Sat[] = []
  for (const m of data.sats) {
    try {
      const rec = json2satrec(m.e as any)
      const perDay = (rec.no * 1440) / TAU
      sats.push({ ...m, rec, period: 1440 / perDay, inc: rec.inclo * R2D, lat: 0, lon: 0, alt: 0, vel: 0, ok: false, sx: 0, sy: 0, shown: false, li: items.get(m.id) ?? null })
    } catch {
      // a record the library can't read is left off the globe; it stays in the list
    }
  }
  const byId = new Map(sats.map((s) => [s.id, s]))

  // ---------- what the reader has chosen ----------
  const on = new Set<string>(["iridium"])
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
  const opts = { cover: false, names: false, planes: true, spin: !calm, ground: false }
  const stations = data.ground ?? []
  /** How many Iridium satellites each ground station can see now, for the panel. */
  const inView = new Map<Place, number>()
  for (const b of box.querySelectorAll<HTMLElement>("[data-opt]")) b.setAttribute("aria-pressed", String(opts[b.dataset.opt as keyof typeof opts]))
  /** The rings the Iridium planes follow, worked out every few seconds: one satellite at mission altitude stands for its plane. */
  let rings: { at: number; pts: number[][] }[] = []
  let ringsAt = -1e12
  let chosen: Sat | null = null
  let place: Place | null = null
  let lon0 = -75 * D2R
  let lat0 = 22 * D2R
  let zoom = 1
  let warp = 1
  let simMs = Date.now()
  let last = performance.now()
  let dragging = false
  let track: number[][] | null = null
  let trackAt = 0
  let textAt = 0
  let frame = 0
  let raf = 0

  // ---------- colors, from palette.scss ----------
  let C: Record<string, string> = {}
  const readColors = () => {
    const css = getComputedStyle(box)
    for (const k of ["sea", "land", "coast", "grid", "limb", "iridium", "spare", "launched", "other", "kick", "site", "pick", "sun", "ground", "text", "dim", "back"]) C[k] = css.getPropertyValue(`--trk-${k}`).trim() || "#888"
  }
  readColors()

  // ---------- the globe ----------
  let W = 0, H = 0, cx = 0, cy = 0, Rp = 1, cl = 1, sl = 0, cp = 1, sp = 0
  const resize = () => {
    const r = cv.getBoundingClientRect()
    const d = Math.min(2, window.devicePixelRatio || 1)
    W = r.width
    H = r.height
    cv.width = Math.round(W * d)
    cv.height = Math.round(H * d)
    ctx.setTransform(d, 0, 0, d, 0, 0)
  }
  const watcher = new ResizeObserver(resize)
  watcher.observe(cv)
  resize()

  /** A point given as a direction from the Earth's centre, `rr` Earth radii out: where it is on the screen, how far toward the reader, and whether the Earth hides it. */
  const pv = (x: number, y: number, z: number, rr: number): [number, number, number, boolean] => {
    const x1 = x * cl + y * sl
    const y1 = -x * sl + y * cl
    const x2 = x1 * cp + z * sp
    const z2 = -x1 * sp + z * cp
    const u = y1 * rr
    const v = z2 * rr
    const dep = x2 * rr
    return [cx + u * Rp, cy - v * Rp, dep, dep < 0 && u * u + v * v < 1]
  }
  const vec = (lat: number, lon: number): [number, number, number] => {
    const c = Math.cos(lat)
    return [c * Math.cos(lon), c * Math.sin(lon), Math.sin(lat)]
  }
  const pg = (lat: number, lon: number, rr: number) => pv(...vec(lat, lon), rr)
  const stroke = (pts: [number, number, number, boolean][], high = false) => {
    ctx.beginPath()
    let pen = false
    for (const p of pts) {
      if (high ? !p[3] : p[2] > 0) {
        pen ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])
        pen = true
      } else pen = false
    }
    ctx.stroke()
  }
  const grid: [number, number, number][][] = []
  for (let lo = -180; lo < 180; lo += 30) grid.push(Array.from({ length: 37 }, (_, i) => vec((-90 + i * 5) * D2R, lo * D2R)))
  for (let la = -60; la <= 60; la += 30) grid.push(Array.from({ length: 73 }, (_, i) => vec(la * D2R, (-180 + i * 5) * D2R)))
  const coast = land.map((r) => {
    const a: [number, number, number][] = []
    for (let i = 0; i < r.length; i += 2) a.push(vec(r[i + 1] * D2R, r[i] * D2R))
    return a
  })
  /** A circle on the ground, `ang` wide as seen from the Earth's centre. */
  const circle = (lat: number, lon: number, ang: number, k: number) => {
    const out: [number, number, number, boolean][] = []
    const sa = Math.sin(ang), ca = Math.cos(ang), sL = Math.sin(lat), cL = Math.cos(lat)
    for (let i = 0; i <= k; i++) {
      const b = (i / k) * TAU
      const la = Math.asin(sL * ca + cL * sa * Math.cos(b))
      out.push(pg(la, lon + Math.atan2(Math.sin(b) * sa * cL, ca - sL * Math.sin(la)), 1))
    }
    return out
  }
  /** Where the sun is overhead, for the line between day and night. Good to a fraction of a degree. */
  const sunOver = (ms: number, gmst: number) => {
    const n = ms / 864e5 + 2440587.5 - 2451545
    const g = (357.528 + 0.9856003 * n) * D2R
    const lam = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D2R
    const e = (23.439 - 4e-7 * n) * D2R
    return { lat: Math.asin(Math.sin(e) * Math.sin(lam)), lon: wrap(Math.atan2(Math.cos(e) * Math.sin(lam), Math.cos(lam)) - gmst) }
  }
  const footprint = (alt: number) => Math.acos((RE / (RE + alt)) * Math.cos(MASK)) - MASK

  const locate = (rec: SatRec, date: Date, gmst: number) => {
    const r = propagate(rec, date)
    if (!r || !r.position || typeof r.position === "boolean" || isNaN(r.position.x)) return null
    const g = eciToGeodetic(r.position, gmst)
    const v = r.velocity as { x: number; y: number; z: number }
    return { lat: g.latitude, lon: wrap(g.longitude), alt: g.height, vel: Math.hypot(v.x, v.y, v.z) }
  }

  // ---------- the panel and the list ----------
  const visible = (s: Sat) => on.has(s.group)
  const match = (li: HTMLElement) => !words.value.trim() || (li.textContent + " " + li.dataset.id).toLowerCase().includes(words.value.trim().toLowerCase())
  const refreshList = () => {
    let k = 0
    for (const [, li] of items) {
      li.hidden = !(on.has(li.dataset.g!) && match(li))
      if (!li.hidden) k++
    }
    shownCount.textContent = String(k)
  }
  const row = (label: string, id: string, big = false, wide = false) => `<div${wide ? ' class="wide"' : ""}><dt>${label}</dt><dd data-f="${id}"${big ? ' class="big"' : ""}></dd></div>`
  const showInfo = () => {
    for (const [, li] of items) li.classList.toggle("on", !!chosen && li.dataset.id === chosen.id)
    if (place) {
      info.innerHTML = place.ground
        ? `<h3>${esc(place.name)}</h3><p class="trk-what">Iridium ground station. ${esc(place.role)}.</p><dl><div class="wide"><dt>Iridium satellites in view</dt><dd class="big" data-f="inview"></dd></div></dl><p class="trk-links"><a class="internal" href="${esc(place.url)}">Iridium's ground segment</a></p>`
        : `<h3>${esc(place.name)}</h3><p class="trk-what">${place.planned ? "Planned launch site" : "Launch site"}${place.place ? `, ${esc(place.place)}` : ""}</p><p class="trk-links"><a class="internal" href="${esc(place.url)}">Open its page</a></p>`
      numbers()
      return
    }
    if (!chosen) {
      info.innerHTML = hint
      return
    }
    const s = chosen
    const what =
      s.group === "iridium"
        ? `<a class="internal" href="${esc(s.url)}">Iridium</a> constellation${s.plane ? `, plane ${s.plane}` : ""}. ${s.ops ? "At mission altitude." : "Off mission altitude: a spare, or being moved."}`
        : s.no
          ? `${s.group === "kick" ? "Electron kick stage from" : "Launched on"} <a class="internal" href="${esc(s.url)}">${esc(s.from)}</a>${s.date ? `, ${day(s.date)}` : ""}${s.customer && s.group !== "kick" ? `, for ${esc(s.customer)}` : ""}`
          : `From the mission <a class="internal" href="${esc(s.url)}">${esc(s.from)}</a>`
    info.innerHTML = `${s.no ? `<img src="/assets/patches/${esc(s.no)}.webp" alt="" width="64" height="64">` : ""}<h3>${esc(s.name)}</h3><p class="trk-what">${what}</p><dl>${row("Latitude", "lat", true)}${row("Longitude", "lon", true)}${row("Altitude", "alt", true)}${row("Speed", "vel", true)}${row("One orbit", "per")}${row("Inclination", "inc")}${row("Catalog number", "id", false, true)}</dl><p class="trk-links"><a href="https://www.n2yo.com/?s=${esc(s.id)}">Track on N2YO</a></p>`
    set("per", `${s.period.toFixed(1)} min`)
    set("inc", `${s.inc.toFixed(2)}°`)
    set("id", `${s.id} (${s.cospar})`)
    numbers()
  }
  const set = (f: string, text: string) => {
    const el = info.querySelector(`[data-f="${f}"]`)
    if (el && el.textContent !== text) el.textContent = text
  }
  const numbers = () => {
    if (place?.ground) return set("inview", String(inView.get(place) ?? 0))
    if (!chosen || place) return
    if (!chosen.ok) return set("lat", "No position")
    const deg = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(2)}° ${v >= 0 ? pos : neg}`
    set("lat", deg(chosen.lat * R2D, "N", "S"))
    set("lon", deg(chosen.lon * R2D, "E", "W"))
    set("alt", `${thousands(chosen.alt)} km`)
    set("vel", `${thousands(chosen.vel * 3600)} km/h`)
  }
  /** A satellite named in the address (`#sat-68408`, from a link on a launch or mission page) is brought to the middle once its position is known. */
  let bringToMiddle: Sat | null = null
  const pick = (s: Sat | null, p: Place | null = null) => {
    chosen = s
    place = p
    track = null
    // the address follows the choice, so the page can be shared with a satellite chosen
    try {
      history.replaceState(history.state, "", s ? `${location.pathname}#sat-${s.id}` : location.pathname)
    } catch {
      // some browsers refuse this in a private window: the page works without it
    }
    if (s && !on.has(s.group)) press(s.group, true)
    showInfo()
  }
  const press = (g: string, to: boolean) => {
    to ? on.add(g) : on.delete(g)
    box.querySelector(`.trk-show [data-g="${g}"]`)?.setAttribute("aria-pressed", String(to))
    if (chosen && !on.has(chosen.group)) pick(null)
    refreshList()
  }

  // ---------- listening ----------
  const click = (e: Event) => {
    const t = e.target as HTMLElement
    const b = t.closest<HTMLElement>("button")
    if (!b || !box.contains(b)) return
    if (b.dataset.g && b.closest(".trk-show")) press(b.dataset.g, b.getAttribute("aria-pressed") !== "true")
    else if (b.dataset.opt) {
      const k = b.dataset.opt as keyof typeof opts
      opts[k] = !opts[k]
      b.setAttribute("aria-pressed", String(opts[k]))
    } else if (b.dataset.warp) {
      warp = +b.dataset.warp
      if (warp === 1) simMs = Date.now()
      for (const x of box.querySelectorAll(".trk-time button")) x.setAttribute("aria-pressed", String(x === b))
      track = null
    } else if (b.dataset.zoom) zoom = Math.min(4, Math.max(0.7, zoom * (b.dataset.zoom === "in" ? 1.3 : 1 / 1.3)))
    else if (b.closest(".trk-list")) {
      const s = byId.get(b.closest<HTMLElement>("li")!.dataset.id!)
      if (!s) return
      pick(s)
      // bring it to the middle of the globe
      if (s.ok) {
        lon0 = s.lon
        lat0 = Math.max(-70 * D2R, Math.min(70 * D2R, s.lat))
      }
    }
  }
  box.addEventListener("click", click)
  words.addEventListener("input", refreshList)
  let px = 0, py = 0, moved = 0
  const down = (e: PointerEvent) => {
    dragging = true
    moved = 0
    px = e.clientX
    py = e.clientY
    cv.setPointerCapture(e.pointerId)
    stage.classList.add("dragging")
  }
  const move = (e: PointerEvent) => {
    if (!dragging) return
    const dx = e.clientX - px, dy = e.clientY - py
    px = e.clientX
    py = e.clientY
    moved += Math.abs(dx) + Math.abs(dy)
    if (moved > 4) {
      lon0 = wrap(lon0 - dx / Rp)
      lat0 = Math.max(-85 * D2R, Math.min(85 * D2R, lat0 + dy / Rp))
    }
  }
  const up = (e: PointerEvent) => {
    if (!dragging) return
    dragging = false
    stage.classList.remove("dragging")
    if (moved > 4) return
    const r = cv.getBoundingClientRect()
    const mx = e.clientX - r.left, my = e.clientY - r.top
    let best: Sat | null = null
    let near = 18 * 18
    for (const s of sats) {
      if (!s.shown) continue
      const d = (s.sx - mx) ** 2 + (s.sy - my) ** 2
      if (d < near) {
        near = d
        best = s
      }
    }
    if (best) return pick(best)
    for (const p of [...data.sites, ...(opts.ground ? stations : [])]) {
      const q = pg(p.lat * D2R, p.lon * D2R, 1)
      if (q[2] > 0 && (q[0] - mx) ** 2 + (q[1] - my) ** 2 < 16 * 16) return pick(null, p)
    }
    pick(null)
  }
  const cancel = () => {
    dragging = false
    stage.classList.remove("dragging")
  }
  cv.addEventListener("pointerdown", down)
  cv.addEventListener("pointermove", move)
  cv.addEventListener("pointerup", up)
  cv.addEventListener("pointercancel", cancel)

  // ---------- one picture ----------
  const mark = (s: Sat, x: number, y: number, far: boolean) => {
    const spare = s.group === "iridium" && s.ops === false
    const col = spare ? C.spare : C[s.group]
    ctx.fillStyle = col
    ctx.strokeStyle = col
    ctx.lineWidth = 1.5
    ctx.globalAlpha = far ? 0.45 : 1
    ctx.beginPath()
    if (spare) {
      ctx.strokeRect(x - 3.5, y - 3.5, 7, 7)
      ctx.globalAlpha = 1
      return
    }
    if (s.group === "iridium") ctx.arc(x, y, 3.6, 0, TAU)
    else if (s.group === "launched") {
      ctx.moveTo(x, y - 5)
      ctx.lineTo(x + 5, y)
      ctx.lineTo(x, y + 5)
      ctx.lineTo(x - 5, y)
      ctx.closePath()
    } else if (s.group === "other") ctx.rect(x - 3.8, y - 3.8, 7.6, 7.6)
    else ctx.arc(x, y, 3, 0, TAU)
    s.group === "kick" ? ctx.stroke() : ctx.fill()
    ctx.globalAlpha = 1
  }
  const label = (text: string, x: number, y: number, color: string, bold = false) => {
    ctx.font = `${bold ? 700 : 500} 12px Archivo, system-ui, sans-serif`
    ctx.textBaseline = "middle"
    const right = x < W - ctx.measureText(text).width - 24
    ctx.textAlign = right ? "left" : "right"
    const tx = x + (right ? 10 : -10)
    ctx.lineWidth = 3
    ctx.lineJoin = "round"
    ctx.strokeStyle = C.back
    ctx.strokeText(text, tx, y)
    ctx.fillStyle = color
    ctx.fillText(text, tx, y)
    ctx.textAlign = "left"
  }
  const tick = (now: number) => {
    if (stopped.now) return
    raf = requestAnimationFrame(tick)
    const dt = Math.min(250, now - last)
    last = now
    frame++
    if (frame % 45 === 1) readColors()
    simMs = warp === 1 ? Date.now() : simMs + dt * warp
    const date = new Date(simMs)
    const gmst = gstime(date)
    for (const s of sats) {
      if (!visible(s)) {
        s.shown = false
        continue
      }
      const g = locate(s.rec, date, gmst)
      s.ok = !!g
      if (g) Object.assign(s, g)
    }

    if (opts.spin && !dragging) lon0 = wrap(lon0 + dt * 0.00002)
    if (bringToMiddle?.ok) {
      lon0 = bringToMiddle.lon
      lat0 = Math.max(-70 * D2R, Math.min(70 * D2R, bringToMiddle.lat))
      bringToMiddle = null
    }
    cx = W / 2
    // the globe sits under the readouts at the top
    const top = statsBox.offsetHeight
    cy = top + (H - top) / 2
    Rp = Math.min(W, H - top) * 0.4 * zoom
    cl = Math.cos(lon0)
    sl = Math.sin(lon0)
    cp = Math.cos(lat0)
    sp = Math.sin(lat0)
    ctx.clearRect(0, 0, W, H)

    ctx.fillStyle = C.sea
    ctx.beginPath()
    ctx.arc(cx, cy, Rp, 0, TAU)
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = C.grid
    for (const g of grid) stroke(g.map((v) => pv(v[0], v[1], v[2], 1)))
    // land: each outline is cut off at the edge of the globe, and closed along that edge
    ctx.fillStyle = C.land
    for (const c of coast) {
      const pts = c.map((v) => pv(v[0], v[1], v[2], 1))
      const k = pts.length
      let first = pts.findIndex((p, i) => p[2] > 0 && pts[(i + k - 1) % k][2] <= 0)
      if (first < 0) {
        if (pts[0][2] <= 0) continue // all of it is on the far side
        first = 0
      }
      /** Where the outline crosses the edge between a point in view and one out of view, as an angle round the globe. */
      const edge = (inside: (typeof pts)[0], outside: (typeof pts)[0]) => {
        const t = inside[2] / (inside[2] - outside[2])
        return Math.atan2(inside[1] + (outside[1] - inside[1]) * t - cy, inside[0] + (outside[0] - inside[0]) * t - cx)
      }
      ctx.beginPath()
      let left: number | null = null // the angle at which the outline last went out of view
      for (let i = 0; i <= k; i++) {
        const p = pts[(first + i) % k]
        const before = pts[(first + i + k - 1) % k]
        if (p[2] > 0) {
          if (before[2] <= 0) {
            const back = edge(p, before)
            // round the edge, the short way, from where it left to where it comes back
            if (left !== null) ctx.arc(cx, cy, Rp, left, back, wrap(back - left) < 0)
            else ctx.moveTo(cx + Rp * Math.cos(back), cy + Rp * Math.sin(back))
            left = null
          }
          ctx.lineTo(p[0], p[1])
        } else if (before[2] > 0) {
          left = edge(before, p)
          ctx.lineTo(cx + Rp * Math.cos(left), cy + Rp * Math.sin(left))
        }
      }
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = C.coast
      ctx.lineWidth = 1
      ctx.stroke()
    }
    // the line between day and night
    const sun = sunOver(simMs, gmst)
    ctx.strokeStyle = C.sun
    ctx.globalAlpha = 0.55
    ctx.setLineDash([2, 6])
    stroke(circle(sun.lat, sun.lon, Math.PI / 2, 120))
    ctx.setLineDash([])
    ctx.globalAlpha = 1
    ctx.strokeStyle = C.limb
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(cx, cy, Rp, 0, TAU)
    ctx.stroke()
    if (on.has("iridium")) {
      // Iridium's mission altitude, as a dotted ring, and the six planes its satellites travel along
      ctx.lineWidth = 1
      ctx.strokeStyle = C.iridium
      ctx.globalAlpha = 0.3
      ctx.setLineDash([1, 5])
      ctx.beginPath()
      ctx.arc(cx, cy, Rp * (1 + 780 / RE), 0, TAU)
      ctx.stroke()
      ctx.setLineDash([])
      if (opts.planes) {
        if (Math.abs(simMs - ringsAt) > 4000) {
          ringsAt = simMs
          const leads = new Map<number, Sat>()
          for (const x of sats) if (x.group === "iridium" && x.ops && x.plane && !leads.has(x.plane)) leads.set(x.plane, x)
          rings = [...leads.values()].map((lead) => {
            const pts: number[][] = []
            for (let k = 0; k <= 90; k++) {
              // every point is turned by the same angle, so the ring keeps its shape in space
              const g = locate(lead.rec, new Date(simMs + (k / 90) * lead.period * 6e4), gmst)
              if (g) pts.push([g.lat, g.lon, g.alt])
            }
            return { at: gmst, pts }
          })
        }
        for (const r of rings) stroke(r.pts.map((q) => pg(q[0], q[1] - (gmst - r.at), 1 + q[2] / RE)), true)
      }
      ctx.globalAlpha = 1
    }

    // launch sites: a pin with its short name. Sites that share a spot share a label
    const drawn: { x: number; y: number; names: string[]; planned: boolean }[] = []
    for (const p of data.sites) {
      const q = pg(p.lat * D2R, p.lon * D2R, 1)
      if (q[2] <= 0) continue
      const same = drawn.find((d) => Math.hypot(d.x - q[0], d.y - q[1]) < 10)
      if (same) same.names.push(p.short.replace(/^LC-/, ""))
      else drawn.push({ x: q[0], y: q[1], names: [p.short], planned: p.planned })
    }
    for (const d of drawn) {
      ctx.strokeStyle = C.site
      ctx.fillStyle = d.planned ? C.back : C.site
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(d.x, d.y)
      ctx.lineTo(d.x, d.y - 9)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(d.x, d.y - 12, 4, 0, TAU)
      ctx.fill()
      ctx.stroke()
      label(d.names.join(" · "), d.x + 2, d.y - 12, C.text, true)
    }

    // Iridium's ground stations, each joined to the satellites above its horizon. What is in view, not live traffic
    if (opts.ground) {
      const marks: { x: number; y: number; names: string[] }[] = []
      const least = Math.sin(MASK)
      for (const g of stations) {
        const [gx, gy, gz] = vec(g.lat * D2R, g.lon * D2R)
        const q = pv(gx, gy, gz, 1)
        let seen = 0
        ctx.strokeStyle = C.ground
        ctx.lineWidth = 1
        ctx.globalAlpha = 0.75
        if (on.has("iridium"))
          for (const s of sats) {
            if (s.group !== "iridium" || !s.ops || !s.ok) continue
            const rr = 1 + s.alt / RE
            const [sx, sy, sz] = vec(s.lat, s.lon)
            const dx = sx * rr - gx, dy = sy * rr - gy, dz = sz * rr - gz
            // the satellite's height above the station's horizon
            if ((dx * gx + dy * gy + dz * gz) / Math.hypot(dx, dy, dz) < least) continue
            seen++
            const p = pv(sx, sy, sz, rr)
            if (q[2] <= 0 || p[3]) continue
            ctx.beginPath()
            ctx.moveTo(q[0], q[1])
            ctx.lineTo(p[0], p[1])
            ctx.stroke()
          }
        ctx.globalAlpha = 1
        inView.set(g, seen)
        if (q[2] <= 0) continue
        const same = marks.find((m) => Math.hypot(m.x - q[0], m.y - q[1]) < 10)
        if (same) same.names.push(g.short)
        else marks.push({ x: q[0], y: q[1], names: [g.short] })
      }
      for (const m of marks) {
        ctx.fillStyle = C.ground
        ctx.strokeStyle = C.back
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(m.x, m.y - 6)
        ctx.lineTo(m.x + 5.5, m.y + 4.5)
        ctx.lineTo(m.x - 5.5, m.y + 4.5)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        label(m.names.join(" · "), m.x + 2, m.y, C.ground, true)
      }
    }

    if (opts.cover && on.has("iridium")) {
      ctx.strokeStyle = C.iridium
      ctx.lineWidth = 1
      ctx.globalAlpha = 0.35
      for (const s of sats) if (s.group === "iridium" && s.ok && s !== chosen) stroke(circle(s.lat, s.lon, footprint(s.alt), 48))
      ctx.globalAlpha = 1
    }
    if (chosen?.ok && visible(chosen)) {
      // where the chosen satellite passes over during its next orbit, and the ground it can see now
      if (!track || Math.abs(simMs - trackAt) > 3000) {
        trackAt = simMs
        track = []
        for (let k = 0; k <= 120; k++) {
          const d = new Date(simMs + (k / 120) * chosen.period * 6e4)
          const g = locate(chosen.rec, d, gstime(d))
          if (g) track.push(vec(g.lat, g.lon))
        }
      }
      ctx.strokeStyle = C.pick
      ctx.lineWidth = 1.5
      ctx.setLineDash([5, 5])
      stroke(track.map((v) => pv(v[0], v[1], v[2], 1)))
      ctx.setLineDash([])
      stroke(circle(chosen.lat, chosen.lon, footprint(chosen.alt), 72))
    }

    for (const s of sats) {
      s.shown = false
      if (!visible(s) || !s.ok) continue
      const p = pg(s.lat, s.lon, 1 + s.alt / RE)
      s.sx = p[0]
      s.sy = p[1]
      if (p[3]) continue
      s.shown = true
      mark(s, p[0], p[1], p[2] < 0)
      if (opts.names && s !== chosen && p[2] > 0) label(s.group === "iridium" ? s.name.replace(/^Iridium /, "") : s.name, p[0], p[1], C.dim)
    }
    if (chosen?.shown) {
      const g = pg(chosen.lat, chosen.lon, 1)
      ctx.strokeStyle = C.pick
      ctx.lineWidth = 1
      if (g[2] > 0) {
        ctx.setLineDash([2, 3])
        ctx.beginPath()
        ctx.moveTo(chosen.sx, chosen.sy)
        ctx.lineTo(g[0], g[1])
        ctx.stroke()
        ctx.setLineDash([])
      }
      // a target mark of four arcs, and a line out to the name
      const x = chosen.sx, y = chosen.sy
      const r = 13 + (calm ? 0 : 2 * Math.sin(now / 300))
      ctx.lineWidth = 1.5
      for (let q = 0; q < 4; q++) {
        ctx.beginPath()
        ctx.arc(x, y, r, (q * Math.PI) / 2 + 0.3, ((q + 1) * Math.PI) / 2 - 0.3)
        ctx.stroke()
      }
      ctx.font = "700 13px Archivo, system-ui, sans-serif"
      const wide = Math.max(120, ctx.measureText(chosen.name).width + 8)
      const right = x < W - wide - 50
      const ex = x + (right ? 30 : -30), ey = y - 28
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x + (right ? 10 : -10), y - 10)
      ctx.lineTo(ex, ey)
      ctx.lineTo(ex + (right ? wide : -wide), ey)
      ctx.stroke()
      ctx.textBaseline = "middle"
      ctx.textAlign = right ? "left" : "right"
      const tx = ex + (right ? 6 : -6)
      ctx.lineJoin = "round"
      ctx.lineWidth = 3
      ctx.strokeStyle = C.back
      ctx.strokeText(chosen.name, tx, ey - 10)
      ctx.fillStyle = C.text
      ctx.fillText(chosen.name, tx, ey - 10)
      ctx.font = "500 11px Archivo, system-ui, sans-serif"
      const sub = `${thousands(chosen.alt)} km · ${chosen.vel.toFixed(2)} km/s`
      ctx.strokeText(sub, tx, ey + 9)
      ctx.fillStyle = C.dim
      ctx.fillText(sub, tx, ey + 9)
      ctx.textAlign = "left"
    }

    if (now - textAt > 250) {
      textAt = now
      stat("utc").textContent = date.toISOString().slice(11, 19)
      stat("shown").textContent = String(sats.filter(visible).length)
      const mode = stat("mode")
      const words = warp === 1 ? "Live" : `${warp === 60 ? "1 min" : "10 min"} a second`
      if (mode.textContent !== words) mode.textContent = words
      mode.classList.toggle("sim", warp !== 1)
      numbers()
    }
  }
  box.classList.add("live")
  const asked = byId.get(location.hash.match(/^#sat-(\d+)$/)?.[1] ?? "")
  if (asked) {
    pick(asked)
    bringToMiddle = asked
    // the globe stays still, so the chosen satellite is easy to follow
    opts.spin = false
    box.querySelector('[data-opt="spin"]')?.setAttribute("aria-pressed", "false")
    // arriving from far down another page, the reader starts at the top, where the globe is
    window.scrollTo(0, 0)
  }
  refreshList()
  // its row is brought into view in the list, without moving the page
  const rows = asked?.li?.parentElement
  if (asked?.li && rows) rows.scrollTop = asked.li.offsetTop - rows.offsetTop
  raf = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(raf)
    watcher.disconnect()
    box.removeEventListener("click", click)
  }
}

/** Called by the small script on every page (scripts/tracker.ts) when the tracker page is open. Returns what to do when the reader leaves it. */
;(window as any).rklbTracker = (box: HTMLElement) => {
  const stopped = { now: false }
  const running = tracker(box, stopped).catch((e) => {
    const wait = box.querySelector(".trk-wait")
    if (wait) wait.textContent = "The globe could not be loaded. Reload the page to try again. Every satellite is in the list."
    console.warn("satellite tracker:", e)
  })
  return () => {
    stopped.now = true
    running.then((stop) => stop?.())
  }
}
