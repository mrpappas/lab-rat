/**
 * Draws a badge for a launch that has no mission patch: the rocket, its name and its own flight number,
 * such as "HASTE 10". prepare.ts saves it where the patch would be, so every page can use it like one.
 */
import fs from "node:fs"

export type Rocket = "Electron" | "HASTE" | "Neutron"
export type Flight = { rocket: Rocket | ""; n: number }

/** Rocket Lab counts HASTE flights as Electron launches too, so "Electron 103" includes them. "HASTE 10" counts only HASTE. */
export function flightNumbers<T>(launches: T[], vehicle: (l: T) => string): Map<T, Flight> {
  const of = (l: T): Rocket | "" => (["HASTE", "Neutron", "Electron"] as const).find((r) => vehicle(l).includes(r)) ?? ""
  const seen = { Electron: 0, HASTE: 0, Neutron: 0 }
  return new Map(
    launches.map((l, i) => {
      const rocket = of(l)
      if (rocket) seen[rocket]++
      if (rocket === "HASTE") seen.Electron++
      return [l, { rocket, n: rocket ? seen[rocket] : i + 1 }]
    }),
  )
}
export const flightName = (f: Flight) => (f.rocket ? `${f.rocket} flight ${f.n}` : `Launch ${f.n}`)

// ---------- letters ----------
/** Archivo, the site's typeface, as shapes, because the computer that builds the site may not have the font: [width, outline]. */
const LETTERS: Record<string, [number, string]> = {
  "0": [73, "M37 1Q28 1 22 -1Q15 -4 12 -8Q8 -13 6 -19Q4 -26 4 -34Q4 -43 6 -49Q8 -56 12 -61Q15 -65 22 -68Q28 -70 37 -70Q46 -70 52 -68Q58 -65 62 -61Q66 -56 67 -49Q69 -43 69 -34Q69 -26 67 -19Q66 -13 62 -8Q58 -4 52 -1Q46 1 37 1ZM37 -11Q42 -11 45 -14Q48 -16 49 -20Q50 -25 50 -32V-37Q50 -44 49 -49Q48 -53 45 -55Q42 -57 37 -57Q32 -57 29 -55Q26 -53 25 -49Q23 -44 23 -37V-32Q23 -25 25 -20Q26 -16 29 -14Q32 -11 37 -11Z"],
  "1": [68, "M8 0V-14H28V-48H8V-59Q13 -59 19 -60Q25 -62 30 -64Q36 -66 40 -69H47V-14H65V0Z"],
  "2": [73, "M5 0V-4Q5 -9 7 -13Q9 -17 13 -20Q17 -24 21 -27Q25 -29 30 -32Q34 -35 39 -38Q43 -40 46 -43Q48 -46 48 -49Q48 -51 47 -53Q46 -55 43 -56Q41 -57 36 -57Q32 -57 29 -56Q26 -54 25 -52Q23 -50 23 -47V-45H6Q5 -45 5 -46Q5 -46 5 -47Q5 -54 9 -59Q13 -64 20 -67Q28 -70 38 -70Q45 -70 51 -69Q56 -67 60 -64Q64 -62 66 -58Q68 -54 68 -50Q68 -45 65 -41Q63 -37 59 -34Q56 -30 51 -28Q47 -25 42 -22Q39 -21 37 -20Q35 -19 33 -17Q31 -16 30 -15H68V0Z"],
  "3": [74, "M37 1Q26 1 19 -1Q11 -4 8 -9Q4 -13 4 -19V-21H22V-19Q22 -16 25 -14Q29 -11 36 -11Q43 -11 47 -14Q50 -17 50 -21Q50 -24 48 -26Q47 -27 45 -28Q42 -29 39 -29H30V-41H38Q41 -41 43 -42Q45 -43 47 -44Q48 -46 48 -49Q48 -51 47 -53Q45 -55 43 -56Q40 -57 36 -57Q33 -57 30 -56Q27 -55 25 -54Q24 -52 24 -50V-49H7V-51Q7 -56 10 -61Q14 -65 21 -67Q28 -70 37 -70Q47 -70 53 -68Q60 -65 63 -61Q67 -57 67 -51Q67 -47 65 -44Q64 -41 61 -39Q58 -37 55 -36V-36Q62 -34 65 -30Q69 -26 69 -19Q69 -13 65 -9Q62 -4 55 -1Q48 1 37 1Z"],
  "4": [73, "M41 0V-14H2V-28Q6 -34 11 -40Q15 -47 18 -55Q22 -62 24 -70H44Q43 -66 41 -62Q39 -57 36 -52Q33 -47 30 -43Q27 -38 23 -34Q20 -31 17 -28H41V-44Q42 -45 44 -48Q45 -50 47 -53Q48 -56 49 -58Q51 -61 51 -63H59V-28H71V-14H59V0Z"],
  "5": [74, "M38 1Q27 1 19 -2Q12 -5 8 -10Q4 -15 4 -22H22Q22 -19 24 -16Q26 -14 29 -13Q32 -11 36 -11Q40 -11 43 -13Q46 -14 48 -17Q50 -19 50 -23Q50 -26 48 -29Q47 -31 44 -33Q41 -34 36 -34Q33 -34 31 -33Q28 -32 26 -31Q24 -30 23 -28L8 -30L11 -69H64V-53H25L24 -41Q25 -42 28 -43Q30 -44 34 -45Q38 -46 42 -46Q50 -46 56 -43Q62 -40 66 -35Q69 -30 69 -23Q69 -16 65 -10Q61 -5 54 -2Q47 1 38 1Z"],
  "6": [74, "M38 1Q29 1 23 -1Q17 -3 13 -7Q9 -11 7 -17Q5 -24 5 -33Q5 -43 7 -50Q9 -57 13 -61Q17 -66 23 -68Q30 -70 38 -70Q47 -70 54 -67Q60 -65 64 -60Q68 -54 68 -47H50Q50 -51 48 -53Q47 -55 44 -56Q41 -57 38 -57Q32 -57 29 -55Q26 -53 25 -49Q24 -44 24 -38Q26 -40 29 -41Q32 -43 36 -43Q39 -44 42 -44Q50 -44 57 -42Q63 -39 66 -34Q70 -29 70 -23Q70 -15 66 -10Q62 -4 55 -2Q47 1 38 1ZM37 -11Q42 -11 45 -13Q48 -14 49 -16Q51 -19 51 -22Q51 -25 49 -28Q48 -30 45 -31Q42 -33 38 -33Q33 -33 30 -31Q27 -30 26 -28Q24 -25 24 -22Q24 -19 26 -16Q27 -14 30 -13Q33 -11 37 -11Z"],
  "7": [70, "M17 0Q17 -8 19 -15Q21 -22 24 -29Q28 -36 33 -42Q38 -48 43 -53H3V-69H67V-60Q63 -55 59 -50Q54 -45 51 -40Q47 -35 44 -29Q41 -24 40 -18Q38 -12 38 -6V0Z"],
  "8": [74, "M37 1Q27 1 19 -1Q12 -4 8 -8Q4 -12 4 -19Q4 -25 8 -29Q11 -33 17 -35Q11 -38 9 -42Q7 -46 7 -50Q7 -56 11 -61Q15 -65 22 -68Q28 -70 37 -70Q46 -70 53 -68Q60 -65 64 -61Q68 -56 68 -50Q68 -46 65 -42Q63 -38 57 -35Q63 -33 67 -29Q70 -25 70 -19Q70 -12 66 -8Q62 -4 55 -1Q48 1 37 1ZM37 -11Q44 -11 48 -14Q51 -16 51 -20Q51 -24 48 -27Q44 -29 37 -29Q31 -29 27 -27Q23 -24 23 -20Q23 -16 27 -14Q31 -11 37 -11ZM37 -41Q44 -41 47 -43Q51 -45 51 -49Q51 -53 47 -55Q44 -57 37 -57Q31 -57 27 -55Q24 -53 24 -49Q24 -45 27 -43Q31 -41 37 -41Z"],
  "9": [74, "M36 1Q27 1 20 -1Q13 -4 10 -9Q6 -14 6 -22H24Q24 -18 25 -16Q27 -14 30 -12Q32 -11 36 -11Q42 -11 45 -14Q48 -16 49 -20Q50 -24 50 -31Q48 -29 45 -27Q41 -26 38 -25Q35 -25 31 -25Q23 -25 17 -27Q11 -30 7 -35Q4 -39 4 -46Q4 -54 8 -59Q12 -64 19 -67Q26 -70 36 -70Q44 -70 50 -68Q57 -66 61 -62Q65 -58 67 -51Q69 -45 69 -36Q69 -26 67 -19Q65 -12 61 -7Q57 -3 50 -1Q44 1 36 1ZM36 -36Q41 -36 44 -37Q47 -39 48 -41Q50 -43 50 -47Q50 -50 48 -52Q47 -55 44 -56Q41 -57 36 -57Q32 -57 29 -56Q26 -55 24 -52Q23 -50 23 -47Q23 -43 24 -41Q26 -39 29 -37Q32 -36 36 -36Z"],
  "E": [80, "M8 0V-69H75V-54H28V-42H69V-28H28V-15H76V0Z"],
  "L": [71, "M8 0V-69H28V-16H69V0Z"],
  "C": [88, "M45 1Q32 1 23 -3Q14 -7 10 -15Q5 -23 5 -34Q5 -52 15 -61Q26 -70 45 -70Q56 -70 65 -67Q73 -63 78 -57Q83 -50 83 -41H63Q63 -45 61 -48Q58 -52 54 -53Q51 -55 45 -55Q39 -55 34 -52Q30 -50 28 -46Q26 -42 26 -36V-33Q26 -27 28 -23Q30 -19 34 -16Q39 -14 45 -14Q51 -14 55 -16Q59 -17 61 -20Q63 -23 63 -27H83Q83 -18 78 -12Q74 -6 65 -2Q57 1 45 1Z"],
  "T": [79, "M29 0V-52H2V-69H77V-52H50V0Z"],
  "R": [87, "M8 0V-69H59Q67 -69 72 -66Q77 -63 80 -58Q82 -53 82 -47Q82 -40 79 -35Q76 -29 70 -26L84 0H61L50 -23H28V0ZM28 -38H54Q57 -38 59 -40Q61 -42 61 -46Q61 -48 60 -50Q59 -52 58 -53Q56 -54 54 -54H28Z"],
  "O": [94, "M47 1Q34 1 25 -3Q15 -7 10 -15Q5 -23 5 -34Q5 -46 10 -54Q15 -62 25 -66Q34 -70 47 -70Q60 -70 70 -66Q79 -62 84 -54Q89 -46 89 -34Q89 -23 84 -15Q79 -7 70 -3Q60 1 47 1ZM47 -14Q52 -14 56 -15Q60 -17 62 -19Q65 -21 67 -25Q68 -28 68 -33V-36Q68 -40 67 -44Q65 -47 62 -50Q60 -52 56 -54Q52 -55 47 -55Q42 -55 38 -54Q34 -52 32 -50Q29 -47 27 -44Q26 -40 26 -36V-33Q26 -28 27 -25Q29 -21 32 -19Q34 -17 38 -15Q42 -14 47 -14Z"],
  "N": [92, "M8 0V-69H26L57 -38Q58 -37 59 -35Q61 -34 62 -33Q63 -31 64 -30L65 -30Q65 -32 65 -34Q65 -37 65 -39V-69H84V0H66L35 -31Q33 -33 31 -35Q29 -37 28 -39L27 -39Q27 -37 27 -35Q27 -33 27 -30V0Z"],
  "H": [92, "M8 0V-69H28V-43H64V-69H84V0H64V-27H28V0Z"],
  "A": [87, "M1 0 32 -69H55L86 0H64L59 -11H27L22 0ZM33 -26H53L48 -39Q48 -40 47 -42Q46 -44 46 -45Q45 -47 44 -49Q44 -51 43 -52H43Q42 -50 41 -48Q40 -45 40 -43Q39 -41 38 -39Z"],
  "S": [81, "M42 1Q34 1 28 0Q21 -1 16 -3Q11 -6 8 -10Q5 -15 5 -22Q5 -22 5 -22Q5 -23 5 -23H25Q25 -23 24 -22Q24 -22 24 -21Q24 -18 26 -16Q28 -15 32 -14Q36 -13 41 -13Q43 -13 45 -13Q47 -13 49 -14Q51 -14 53 -15Q54 -16 55 -17Q56 -18 56 -19Q56 -21 54 -22Q52 -24 48 -25Q45 -25 40 -26Q36 -27 31 -28Q26 -28 22 -30Q17 -31 14 -34Q10 -36 8 -40Q6 -44 6 -49Q6 -54 9 -58Q11 -62 16 -65Q21 -68 27 -69Q34 -70 41 -70Q48 -70 54 -69Q60 -67 65 -65Q70 -62 72 -59Q75 -55 75 -49V-48H55V-49Q55 -51 53 -52Q52 -54 49 -55Q46 -56 42 -56Q37 -56 33 -55Q30 -55 29 -53Q27 -52 27 -51Q27 -49 29 -47Q31 -46 35 -45Q38 -45 43 -44Q47 -43 52 -42Q57 -42 61 -40Q66 -39 69 -36Q73 -34 75 -31Q77 -27 77 -22Q77 -14 72 -9Q68 -3 60 -1Q52 1 42 1Z"],
  "U": [91, "M45 1Q33 1 25 -2Q16 -6 12 -13Q8 -20 8 -30V-69H28V-31Q28 -23 33 -19Q37 -14 45 -14Q54 -14 58 -19Q63 -23 63 -31V-69H83V-30Q83 -20 79 -13Q75 -6 66 -2Q58 1 45 1Z"],
}
function write(text: string, x: number, y: number, size: number, fill: string, spacing = 0) {
  const widths = [...text].map((c) => LETTERS[c][0] + spacing)
  const k = size / 100
  let at = x - ((widths.reduce((a, b) => a + b, 0) - spacing) * k) / 2
  return [...text]
    .map((c, i) => {
      const shape = `<path transform="translate(${at.toFixed(1)} ${y}) scale(${k.toFixed(3)})" d="${LETTERS[c][1]}" fill="${fill}"/>`
      at += widths[i] * k
      return shape
    })
    .join("")
}

// ---------- rockets, drawn on a 400 x 400 badge ----------
/** The site's colors are set in one place, quartz/styles/palette.scss. */
const palette = fs.readFileSync("quartz/styles/palette.scss", "utf8") // run from .site, like prepare.ts
const color = (name: string) => palette.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))![1]
const INK = color("ink")
const RED = color("c-launch")
const BRASS = color("c-interviews")
const BLUE = color("c-news")
const WHITE = "#f6f3ee"
const FLAME = (x: number, y: number, w: number, h: number) =>
  `<path d="M${x - w} ${y}h${2 * w}q0 ${h * 0.5}-${w} ${h}q-${w}-${h * 0.5}-${w}-${h}z" fill="${BRASS}"/>`
const SHAPES: Record<Rocket, { colour: string; art: string }> = {
  // tall and thin, with the ring of an orbit around it
  Electron: {
    colour: RED,
    art:
      `<ellipse cx="200" cy="120" rx="118" ry="30" fill="none" stroke="${RED}" stroke-width="7" transform="rotate(-20 200 120)"/>` +
      FLAME(200, 190, 10, 30) +
      `<path d="M185 190V74q0-30 15-46q15 16 15 46V190z" fill="${WHITE}" stroke="${INK}" stroke-width="6"/><path d="M185 96h30M185 168h30" stroke="${INK}" stroke-width="5"/>` +
      `<path d="M89 159A118 30-20 0 0 311 80" fill="none" stroke="${RED}" stroke-width="7"/>`,
  },
  // the same rocket, tipped over on a path that comes back down
  HASTE: {
    colour: BRASS,
    art:
      `<path d="M78 204Q130 48 218 62Q300 76 326 204" fill="none" stroke="${BRASS}" stroke-width="7" stroke-dasharray="15 11"/>` +
      `<g transform="rotate(52 200 120)">` +
      FLAME(200, 190, 10, 34) +
      `<path d="M185 190V84q0-34 15-58q15 24 15 58V190z" fill="${WHITE}" stroke="${INK}" stroke-width="6"/><path d="M185 100h30M185 168h30" stroke="${INK}" stroke-width="5"/></g>`,
  },
  // short and wide, with landing legs
  Neutron: {
    colour: BLUE,
    art:
      FLAME(200, 186, 20, 34) +
      `<path d="M166 150L134 196h28l14-26zM234 150l32 46h-28l-14-26z" fill="${BLUE}" stroke="${INK}" stroke-width="5"/>` +
      `<path d="M160 186L170 92q4-42 30-62q26 20 30 62L240 186z" fill="${WHITE}" stroke="${INK}" stroke-width="6"/><path d="M169 100h62" stroke="${INK}" stroke-width="5"/>`,
  },
}

export function emblemSvg(f: Flight) {
  const shape = f.rocket ? SHAPES[f.rocket] : { colour: "#d2d2d8", art: "" }
  const digits = String(f.n)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 400 400"><circle cx="200" cy="200" r="198" fill="${WHITE}"/><circle cx="200" cy="200" r="190" fill="${INK}"/><circle cx="200" cy="200" r="177" fill="none" stroke="${shape.colour}" stroke-width="10"/>` +
    shape.art +
    (f.rocket ? write(f.rocket.toUpperCase(), 200, 254, f.rocket === "HASTE" ? 48 : 41, shape.colour, 3) : "") +
    write(digits, 200, f.rocket ? (digits.length > 2 ? 338 : 344) : 245, f.rocket ? (digits.length > 2 ? 88 : 108) : 130, WHITE) +
    `</svg>`
  )
}
