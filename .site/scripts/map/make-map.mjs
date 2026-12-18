/**
 * Draws the coastlines and borders for the maps on the Locations pages, and writes them to land.svg in this folder.
 * The website copies that file as it is, so this script is NOT part of the build. Coastlines don't change:
 * run it again only to add detail for a new part of the world (add a line to DETAIL below).
 *
 *   cd .site && npm install --no-save world-atlas us-atlas topojson-client topojson-simplify d3-geo
 *   node scripts/map/make-map.mjs
 *
 * The data is Natural Earth (public domain), through the world-atlas and us-atlas packages.
 * Every shape uses one coordinate system, the same as mapX and mapY in scripts/locations.ts:
 * a Mercator map 1000 wide, with longitude -180 at x = 0 and the equator at y = 500.
 */
import fs from "node:fs"
import { createRequire } from "node:module"
import { geoIdentity, geoMercator, geoPath } from "d3-geo"
import { feature, mesh } from "topojson-client"
import { presimplify, simplify, quantile } from "topojson-simplify"

const require = createRequire(import.meta.url)
const read = (f) => JSON.parse(fs.readFileSync(require.resolve(f), "utf8"))
const W = 1000
const projection = () => geoMercator().scale(W / (2 * Math.PI)).translate([W / 2, W / 2])
const xy = ([lon, lat]) => projection()([lon, lat])

/** The part of the world shown at first: from 72° north to 56° south. */
const WORLD = [[-180, 72], [180, -56]]
/** Where more detail is drawn once a reader zooms in: [name, west, north, east, south, data]. Each one covers the places Rocket Lab is. */
const DETAIL = [
  ["united-states", -128, 51, -64, 23, "50m"],
  ["europe", -1, 56, 21, 43, "50m"],
  ["new-zealand", 165, -33, 180, -48, "50m"],
  ["mid-atlantic", -78.6, 40.2, -74.4, 36.4, "10m"],
  ["california", -119.6, 34.9, -116.9, 32.9, "10m"],
  ["gulf-coast", -90.8, 31.2, -88.2, 29.4, "10m"],
  ["kodiak", -155, 58.8, -150.8, 56.4, "10m"],
  ["north-island", 173.6, -35.8, 178.8, -40],
]
const digitsOf = { "110m": 1, "50m": 2, "10m": 3 }

const land = { "110m": read("world-atlas/land-110m.json"), "50m": read("world-atlas/land-50m.json"), "10m": read("world-atlas/land-10m.json") }
const countries = { "110m": read("world-atlas/countries-110m.json"), "50m": read("world-atlas/countries-50m.json"), "10m": read("world-atlas/countries-50m.json") }
const borders = (res) => mesh(countries[res], countries[res].objects.countries, (a, b) => a !== b)
const usa = read("us-atlas/states-10m.json")
const rough = simplify(presimplify(usa), quantile(presimplify(usa), 0.2))
const stateLines = { "50m": mesh(rough, rough.objects.states, (a, b) => a !== b), "10m": mesh(usa, usa.objects.states, (a, b) => a !== b) }

/** The whole world is drawn on the globe, so shapes that cross the date line come out right. */
function draw(shape, [[w, n], [e, s]], digits) {
  const p = projection().clipExtent([xy([w, n]), xy([e, s])])
  return geoPath(p).digits(digits)(shape) ?? ""
}
/** A small part is drawn flat: its points are placed on the map first, then cut to the box. Cutting the detailed coast on the globe fills the box with land. */
const flat = (c) => (typeof c[0] === "number" ? xy(c) : c.map(flat))
const place = (g) => (g.type === "GeometryCollection" ? { ...g, geometries: g.geometries.map(place) } : g.type === "Feature" ? { ...g, geometry: place(g.geometry) } : g.type === "FeatureCollection" ? { ...g, features: g.features.map(place) } : { ...g, coordinates: flat(g.coordinates) })
function drawFlat(shape, [[w, n], [e, s]], digits) {
  return geoPath(geoIdentity().clipExtent([xy([w, n]), xy([e, s])])).digits(digits)(place(shape)) ?? ""
}
const box = ([[w, n], [e, s]]) => {
  const [x0, y0] = xy([w, n])
  const [x1, y1] = xy([e, s])
  return { x: +x0.toFixed(3), y: +y0.toFixed(3), w: +(x1 - x0).toFixed(3), h: +(y1 - y0).toFixed(3) }
}

const parts = []
const sizes = {}
const add = (id, d, cls) => {
  sizes[id] = d.length
  parts.push(`<path id="${id}" class="${cls}" d="${d}"/>`)
}
add("land", draw(feature(land["110m"], land["110m"].objects.land), WORLD, 1), "land")
add("borders", draw(borders("110m"), WORLD, 1), "line")
for (const [name, w, n, e, s, res = "10m"] of DETAIL) {
  const b = [[w, n], [e, s]]
  const r = box(b)
  // the sea is painted first, so the detailed coast replaces the rough one under it
  parts.push(`<g id="${name}"><rect class="sea" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>`)
  add(`${name}-land`, drawFlat(feature(land[res], land[res].objects.land), b, digitsOf[res]), "land")
  add(`${name}-borders`, drawFlat(borders(res), b, digitsOf[res]), "line")
  if (w < -60) add(`${name}-states`, drawFlat(stateLines[res], b, digitsOf[res]), "line state")
  parts.push(`</g>`)
}
const world = box(WORLD)
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${world.x} ${world.y} ${world.w} ${world.h}">
<!-- Made by scripts/map/make-map.mjs from Natural Earth data (public domain). Do not edit by hand. -->
<style>.land{fill:var(--map-land,#d8d8dc)}.sea{fill:var(--map-sea,#fff)}.line{fill:none;stroke:var(--map-line,#fff);stroke-width:var(--map-stroke,0.4);vector-effect:non-scaling-stroke}</style>
${parts.join("\n")}
</svg>
`
const here = new URL(".", import.meta.url).pathname
fs.writeFileSync(here + "land.svg", svg)
fs.writeFileSync(here + "frames.json", JSON.stringify({ width: W, world, detail: Object.fromEntries(DETAIL.map(([name, w, n, e, s]) => [name, { ...box([[w, n], [e, s]]), west: w, north: n, east: e, south: s }])) }, null, 1) + "\n")
console.log(`land.svg: ${(svg.length / 1024).toFixed(0)} KB`, sizes)
