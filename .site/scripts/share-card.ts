/**
 * Draws the share pictures: the "Key facts" block, with the title and the one-sentence summary above it.
 * One picture per Form 4 and Form 144 page, and one per launch page, 1200 × 630 (the size X and others show in a link preview).
 * A launch's picture has its mission patch (or badge) beside its name in the title band, in the launch color.
 * The other shares (scripts/share.ts) use the same layout: quarterly reports, missions and contracts with key facts,
 * and the Electron flight record, the Neutron build status and Launches by year with one large drawing (`figure`).
 *
 * The numbers come from scripts/filings.ts and scripts/launches.ts (`cards()`), worked out by the same code as the page, so the two always agree.
 * The colors are the dark theme's, read from quartz/styles/palette.scss and quartz.config.yaml, so no color is written here.
 * The fonts are plain copies of Archivo made by scripts/share/make-fonts.py, because Satori can't read the website's WOFF2.
 */
import fs from "node:fs"
import { execFileSync } from "node:child_process"
import path from "node:path"
import satori from "satori"
import sharp from "sharp"
import YAML from "yaml"

export type CardTile = { label: string; value: string; under?: string; words?: boolean }
/**
 * A drawing in a picture: shapes as SVG, and words set on top, because only Satori has the fonts.
 * Colors are written as on the website, such as "var(--c-launch)", and read from palette.scss here.
 */
export type Figure = {
  width: number
  height: number
  svg: string
  /** `y` is the top of the line of words, and `anchor` says which part of it stands at `x`. */
  labels: { x: number; y: number; text: string; size: number; bold?: boolean; color?: string; anchor?: "middle" | "end" }[]
}
/** The space for a figure that fills the picture under its title. */
export const FIGURE = { width: 1112, height: 372 }
/** The space for a figure in the panel beside the first number. */
export const PANEL = { width: 322, height: 158 }

export type Card = {
  /** the picture's file name, without ".png" */
  file: string
  kind: string
  title: string
  lede: string
  filed: string
  /** the mission patch or badge, as a data: address, drawn beside the title (launches) */
  emblem?: string
  /** the section color for the stripe and the line above the title: filings and results are green, launches red */
  accent?: "launch" | "missions" | "hardware" | "org"
  /** a drawing in place of the key facts */
  figure?: Figure
  /** a drawing in the panel beside the first number, in place of `who` */
  panel?: { label: string; figure: Figure }
  /** a photo in that panel, as a data: address. scripts/prepare.ts puts it in place of the name of a picture in the vault. `who` then moves to the tiles */
  picture?: string
  lead?: {
    label: string
    value: string
    unit?: string
    change?: { text: string; good: boolean }
    note?: string
    /** colors the tile and its number as a success or a failure, as on a launch page */
    tone?: "won" | "lost"
    bar?: { kept: number; part: number; keptLabel: string; partLabel: string; down: boolean; /** colors for the two parts, when they are not "kept" and "sold" */ colors?: [string, string] }
    /** one dot for each launch of a contract: f flown, x failed, o still to fly, u not known */
    dots?: string[]
  }
  who?: { name: string; label: string; role: string; photo?: string; more?: { label: string; name: string }[] }
  tiles: CardTile[]
}

const W = 1200
const H = 630
const here = path.dirname(new URL(import.meta.url).pathname)

/** The variables in palette.scss, as the dark theme has them. */
function palette() {
  const scss = fs.readFileSync(path.join(here, "../quartz/styles/palette.scss"), "utf8")
  const vars: Record<string, string> = {}
  // every block that sets variables, in the file's order, so the dark theme's blocks (which come after) win
  for (const [, body] of scss.matchAll(/:root(?:\[saved-theme="dark"\])?\s*\{([^}]*)\}/g))
    for (const [, k, v] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[k] = v.trim()
  return vars
}

/** Puts the real colors in place of "var(--c-launch)" and the like. */
function painter() {
  const vars = palette()
  const paint = (s: string): string =>
    s.replace(/var\(--([\w-]+)\)/g, (_, k: string) => {
      if (!vars[k]) throw new Error(`share-card: palette.scss has no color --${k}`)
      return paint(vars[k])
    })
  return paint
}

/** The dark theme's colors: the variables in palette.scss, dark overrides last, plus the page colors from quartz.config.yaml. */
function colors() {
  const vars = palette()
  const dark = YAML.parse(fs.readFileSync(path.join(here, "../quartz.config.yaml"), "utf8")).configuration.theme.colors.darkMode
  const c = (k: string) => {
    const v = vars[k]
    if (!v || !/^#[0-9a-f]{3,8}$/i.test(v)) throw new Error(`share-card: palette.scss has no plain color for --${k}`)
    return v
  }
  return {
    band: c("band"),
    page: dark.light as string,
    text: dark.dark as string,
    soft: dark.darkgray as string,
    gray: c("gray"),
    fill: c("c-money"),
    launch: c("c-launch"),
    missions: c("c-missions"),
    hardware: c("c-hardware"),
    org: c("c-org"),
    wonTint: c("won-tint"),
    lostTint: c("lost-tint"),
    tile: c("tile"),
    lead: c("f-lead"),
    kept: c("f-kept"),
    dotFlown: c("dot-flown"),
    dotRing: c("dot-ring"),
    lost: c("lost"),
    won: c("won"),
  }
}

type Node = { type: string; props: Record<string, unknown> }
const h = (type: string, style: Record<string, unknown>, ...children: (Node | string | null | false | undefined)[]): Node => ({
  type,
  props: { style: { display: "flex", ...style }, children: children.filter((x) => x !== null && x !== false && x !== undefined) },
})
/** A drawing, with its words on top. */
const drawn = (f: Figure, K: ReturnType<typeof colors>): Node =>
  h(
    "div",
    { position: "relative", width: f.width, height: f.height, flexShrink: 0 },
    { type: "img", props: { width: f.width, height: f.height, src: `data:image/svg+xml;utf8,${encodeURIComponent(f.svg)}` } },
    ...f.labels.map((l) =>
      text(
        {
          position: "absolute",
          top: l.y,
          left: l.anchor === "end" ? l.x - 600 : l.anchor === "middle" ? l.x - 300 : l.x,
          ...(l.anchor ? { width: 600, textAlign: l.anchor === "end" ? "right" : "center" } : {}),
          whiteSpace: "nowrap",
          fontFamily: "Archivo",
          fontWeight: l.bold ? 600 : 400,
          fontSize: l.size,
          lineHeight: 1.2,
          color: l.color ?? K.text,
        },
        l.text,
      ),
    ),
  )
/** The small up or down triangle beside a change, as on the page. */
const arrow = (up: boolean, color: string): Node => ({
  type: "img",
  props: { width: 14, height: 14, src: `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 11 11"><path d="${up ? "M5.5 1 10 9H1z" : "M5.5 10 1 2h9z"}" fill="${color}"/></svg>`)}` },
})
/**
 * Archivo has no ā or other letters beyond Western European ones, and Satori leaves out a letter the font lacks,
 * so "Māhia" would come out "Mhia". Such a letter is written without its accent instead.
 * The fonts have no minus sign either: a loss-making margin would lose its sign, so it is written with a dash.
 */
const drawable = (s: string) => s.replace(/\u2212/g, "–").replace(/[\u0100-\u024f]/g, (ch) => ch.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
const text = (style: Record<string, unknown>, s: string) => ({ type: "div", props: { style: { display: "block", ...style }, children: drawable(s) } })

/**
 * The finished pictures are kept between builds as one download on GitHub: the release "share-pictures", made by
 * .github/workflows/share-pictures.yml after every change to main. Cloudflare's build fetches it and only draws
 * what is new or changed, usually nothing. If the download fails, every picture is drawn here, as before.
 * Set SHARE_STASH=off to skip the download, or SHARE_STASH_URL to download from somewhere else (for testing).
 */
const STASH = "https://github.com/mrpappas/lab-rat/releases/download/share-pictures/share-pictures.tar"

/** Downloads the kept pictures into the cache folder. Returns the names of the pictures it held. */
async function fetchStash(dir: string): Promise<string[]> {
  const file = path.join(dir, "share-pictures.tar")
  try {
    const res = await fetch(process.env.SHARE_STASH_URL || STASH, { signal: AbortSignal.timeout(90_000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
    // only plain picture names at the top of the archive are taken out, nothing else
    const entries = execFileSync("tar", ["-tf", file], { encoding: "utf8" }).split("\n").map((n) => n.trim()).filter((n) => /^(\.\/)?card-[0-9a-f]+\.png$/.test(n))
    if (entries.length) execFileSync("tar", ["-xf", file, "-C", dir, ...entries], { stdio: "ignore" })
    return entries.map((n) => path.basename(n))
  } catch (e) {
    console.warn("could not download the kept share pictures, so they are drawn here:", String(e).slice(0, 120))
    return []
  } finally {
    fs.rmSync(file, { force: true })
  }
}

function loadFonts() {
  const font = (f: string) => fs.readFileSync(path.join(here, "share", f))
  return [
    { name: "Archivo", data: font("archivo-450.ttf"), weight: 400 as const, style: "normal" as const },
    { name: "Archivo", data: font("archivo-620.ttf"), weight: 600 as const, style: "normal" as const },
    { name: "Archivo Wide", data: font("archivo-wide-740.ttf"), weight: 700 as const, style: "normal" as const },
    { name: "Archivo Wide", data: font("archivo-wide-800.ttf"), weight: 800 as const, style: "normal" as const },
  ]
}

/** The site's own preview picture: what a link to any page without a picture of its own shows (Head.tsx). */
export type SiteCard = {
  title: string
  lede: string
  /** the newest mission patches (or badges), as data: addresses, oldest first */
  patches: string[]
  /** the archive's counts, such as { label: "Launches", value: "103" } */
  tiles: CardTile[]
}

/** Draws the site's preview picture into `outFile`, 1200 × 630, in the same style and colors as the other share pictures. */
export async function renderSiteCard(site: SiteCard, outFile: string) {
  const svg = await satori(drawSite(site, colors()) as any, { width: W, height: H, fonts: loadFonts() })
  fs.mkdirSync(path.dirname(outFile), { recursive: true })
  await sharp(Buffer.from(svg)).png({ compressionLevel: 6 }).toFile(outFile)
}

function drawSite(s: SiteCard, K: ReturnType<typeof colors>): Node {
  const under = { fontFamily: "Archivo", fontWeight: 400, fontSize: 16, color: K.gray }
  const tile = (t: CardTile) =>
    h(
      "div",
      { flex: 1, flexDirection: "column", background: K.tile, borderRadius: 8, padding: "16px 22px 18px", minWidth: 0 },
      text({ fontFamily: "Archivo", fontWeight: 600, fontSize: 21, color: K.text }, t.label),
      text({ fontFamily: "Archivo Wide", fontWeight: 800, fontSize: 50, color: K.text, letterSpacing: -1, marginTop: 2 }, t.value),
    )
  return h(
    "div",
    { width: W, height: H, flexDirection: "column", background: K.page, fontFamily: "Archivo" },
    // the title band, as on the home page
    h(
      "div",
      { flexDirection: "column", background: K.band, padding: "34px 48px 30px", borderBottom: `7px solid ${K.launch}` },
      text({ fontFamily: "Archivo", fontWeight: 600, fontSize: 22, color: K.launch }, "rklb.wiki"),
      text({ fontFamily: "Archivo Wide", fontWeight: 800, fontSize: 84, color: K.text, letterSpacing: -2, lineHeight: 1.05, marginTop: 8 }, s.title),
      text({ fontFamily: "Archivo", fontWeight: 400, fontSize: 26, color: K.soft, lineHeight: 1.35, marginTop: 12, lineClamp: 2 }, s.lede),
    ),
    // the newest patches, in a row
    h(
      "div",
      { flex: 1, justifyContent: "space-between", alignItems: "center", padding: "0 48px", minHeight: 0 },
      ...s.patches.map((src) => ({ type: "img", props: { src, width: 112, height: 112 } })),
    ),
    // the counts
    h("div", { gap: 12, padding: "0 48px" }, ...s.tiles.slice(0, 4).map(tile)),
    h("div", { justifyContent: "space-between", padding: "14px 48px 16px" },
      text(under, "An independent Rocket Lab archive"),
      text(under, "Not investing advice"),
    ),
  )
}

export async function renderCards(cards: Card[], cacheDir: string, outDir: string, hash: (s: string) => string) {
  const done = { made: 0, fetched: 0 }
  if (!cards.length) return done
  const K = colors()
  const fonts = loadFonts()
  // the name of a picture covers its numbers, the colors, the drawing code and the fonts,
  // so a change to any of them draws that picture again
  const version = hash(fs.readFileSync(new URL(import.meta.url)).toString() + fonts.map((f) => f.data.length).join())
  const paint = painter()
  const named = cards.map((plain) => {
    const card = JSON.parse(paint(JSON.stringify(plain))) as Card
    return { card, name: `card-${hash(JSON.stringify([card, K]) + version)}.png` }
  })
  const missing = () => named.filter((x) => !fs.existsSync(path.join(cacheDir, x.name)))
  let kept: string[] = []
  if (missing().length && process.env.SHARE_STASH !== "off") {
    kept = await fetchStash(cacheDir)
    done.fetched = named.length - missing().length
  }
  for (const { card, name } of missing()) {
    const svg = await satori(draw(card, K) as any, { width: W, height: H, fonts })
    await sharp(Buffer.from(svg)).png({ compressionLevel: 6 }).toFile(path.join(cacheDir, name))
    done.made++
  }
  fs.mkdirSync(outDir, { recursive: true })
  for (const { card, name } of named) fs.copyFileSync(path.join(cacheDir, name), path.join(outDir, `${card.file}.png`))

  // For the GitHub Action: the complete set, to upload as the new download, and a note if it differs from the old one.
  const out = process.env.SHARE_STASH_OUT
  if (out) {
    fs.rmSync(out, { recursive: true, force: true })
    fs.mkdirSync(out, { recursive: true })
    for (const { name } of named) fs.copyFileSync(path.join(cacheDir, name), path.join(out, name))
    const now = new Set(named.map((x) => x.name))
    const same = kept.length === now.size && kept.every((n) => now.has(n))
    if (!same) fs.writeFileSync(`${out}.changed`, "")
  }
  return done
}

function draw(c: Card, K: ReturnType<typeof colors>): Node {
  const long = c.title.length > (c.emblem ? 28 : 34)
  const accent = c.accent ? K[c.accent] : K.fill
  const label = { fontFamily: "Archivo", fontWeight: 600, fontSize: 21, color: K.text }
  const under = { fontFamily: "Archivo", fontWeight: 400, fontSize: 18, color: K.gray, lineHeight: 1.35 }
  // up to four tiles in the bottom row; with four, each is a little narrower, so its number is a little smaller
  const tiles: CardTile[] = c.picture && c.who ? [{ label: c.who.label, value: c.who.name, words: true }, ...c.tiles] : c.tiles
  const four = tiles.length > 3
  const tile = (t: CardTile) =>
    h(
      "div",
      { flex: 1, flexDirection: "column", background: K.tile, borderRadius: 8, padding: four ? "16px 18px" : "16px 22px", minWidth: 0 },
      text(label, t.label),
      text(t.words ? { fontFamily: "Archivo", fontWeight: 600, fontSize: four ? 23 : 25, color: K.text, lineHeight: 1.25, marginTop: 6, lineClamp: 2 } : { fontFamily: "Archivo Wide", fontWeight: 800, fontSize: four ? 40 : 46, color: K.text, letterSpacing: -1, marginTop: 2 }, t.value),
      t.under ? text({ ...under, fontSize: 17, lineHeight: 1.3, marginTop: 4, lineClamp: 2 }, t.under) : null,
    )
  const keyFacts = (L: NonNullable<Card["lead"]>) => {
  const [kept, part] = L.bar?.colors ?? [K.kept, L.bar?.down ? K.lost : K.won]
  const bar = L.bar
    ? h(
        "div",
        { flexDirection: "column", marginTop: 14 },
        h("div", { height: 14, gap: 3, borderRadius: 3, overflow: "hidden" },
          L.bar.kept ? h("div", { flexGrow: L.bar.kept, background: kept }) : null,
          h("div", { flexGrow: L.bar.part, flexBasis: 0, minWidth: 10, background: part }),
        ),
        h("div", { gap: 26, marginTop: 9, alignItems: "center" },
          h("div", { alignItems: "center", gap: 8 }, h("div", { width: 12, height: 12, background: kept }), text({ ...under, color: K.text }, L.bar.keptLabel)),
          h("div", { alignItems: "center", gap: 8 }, h("div", { width: 12, height: 12, background: part }), text({ ...under, color: K.text }, L.bar.partLabel)),
        ),
      )
    : null
  // one dot for each launch, as on the contract's page. They get smaller when there are many, to stay in one row
  const size = Math.min(26, Math.floor(660 / ((L.dots?.length || 1) * 1.34)))
  const dots = L.dots?.length
    ? h(
        "div",
        { flexWrap: "wrap", gap: size / 3, marginTop: 14 },
        ...L.dots.map((d) => {
          const shape = d === "f" ? `<circle cx="10" cy="10" r="10" fill="${K.dotFlown}"/>` : d === "x" ? `<circle cx="10" cy="10" r="8.6" fill="none" stroke="${K.dotFlown}" stroke-width="2.6"/><path d="m5.5 5.5 9 9M14.5 5.5l-9 9" stroke="${K.dotFlown}" stroke-width="2.6"/>` : `<circle cx="10" cy="10" r="8.9" fill="none" stroke="${K.dotRing}" stroke-width="2.2"${d === "u" ? ` stroke-dasharray="4 3"` : ""}/>`
          return { type: "img", props: { width: size, height: size, src: `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">${shape}</svg>`)}` } }
        }),
      )
    : null
  return h(
    "div",
    { flex: 2, flexDirection: "column", background: L.tone === "won" ? K.wonTint : L.tone === "lost" ? K.lostTint : K.lead, borderRadius: 8, padding: "16px 24px", minWidth: 0 },
    text(label, L.label),
    h("div", { alignItems: "baseline", gap: 14, marginTop: 2 },
      text({ fontFamily: "Archivo Wide", fontWeight: 800, fontSize: 68, color: L.tone === "won" ? K.won : L.tone === "lost" ? K.lost : K.text, letterSpacing: -2, lineHeight: 1.05 }, L.value),
      L.unit ? text({ fontFamily: "Archivo Wide", fontWeight: 700, fontSize: 32, color: K.text }, L.unit) : null,
    ),
    L.change
      ? h("div", { alignItems: "center", gap: 8, marginTop: 4 },
          L.change.text.startsWith("First") ? null : arrow(L.change.good, L.change.good ? K.won : K.lost),
          text({ fontFamily: "Archivo", fontWeight: 600, fontSize: 20, color: L.change.good ? K.won : K.lost }, L.change.text),
        )
      : null,
    dots,
    L.note ? text({ ...under, marginTop: 6, lineClamp: L.dots || L.bar ? 2 : 3 }, L.note) : null,
    bar,
  )
  }
  const panel = c.panel
    ? h(
        "div",
        { flex: 1, flexDirection: "column", justifyContent: "space-between", background: K.tile, borderRadius: 8, padding: "16px 22px 14px", minWidth: 0 },
        text(label, c.panel.label),
        drawn(c.panel.figure, K),
      )
    : c.picture
      ? h("div", { flex: 1, borderRadius: 8, minWidth: 0, backgroundImage: `url(${c.picture})`, backgroundSize: "100% 100%" })
      : null
  const who = c.who
    ? h(
        "div",
        { flex: 1, flexDirection: "column", justifyContent: "flex-end", background: K.tile, borderRadius: 8, padding: "20px 22px", minWidth: 0 },
        c.who.photo ? { type: "img", props: { src: c.who.photo, width: 92, height: 92, style: { borderRadius: 46, marginBottom: "auto" } } } : null,
        text({ ...under, marginTop: 10 }, c.who.label),
        text({ fontFamily: "Archivo", fontWeight: 600, fontSize: 28, color: K.text, lineHeight: 1.2, lineClamp: 2 }, c.who.name),
        c.who.role ? text({ fontFamily: "Archivo", fontWeight: 400, fontSize: 19, color: K.text, lineHeight: 1.3, lineClamp: 2 }, c.who.role) : null,
        // more facts under the first, such as a launch's payload under its customer
        ...(c.who.more ?? []).flatMap((m) => [
          text({ ...under, marginTop: 12 }, m.label),
          text({ fontFamily: "Archivo", fontWeight: 600, fontSize: 23, color: K.text, lineHeight: 1.2, lineClamp: 2 }, m.name),
        ]),
      )
    : null
  return h(
    "div",
    { width: W, height: H, flexDirection: "column", background: K.page, fontFamily: "Archivo" },
    // the title band, as on the page, with the mission patch beside the title on a launch's picture
    h(
      "div",
      { alignItems: "center", gap: 28, background: K.band, padding: c.emblem ? "18px 44px 18px 36px" : "22px 44px 20px", borderBottom: `7px solid ${accent}` },
      c.emblem ? { type: "img", props: { src: c.emblem, width: 132, height: 132, style: { flexShrink: 0 } } } : null,
      h(
        "div",
        { flex: 1, flexDirection: "column", minWidth: 0 },
        h("div", { justifyContent: "space-between", alignItems: "center" },
          text({ fontFamily: "Archivo Wide", fontWeight: 800, fontSize: 22, color: K.text }, "RKLB Wiki"),
          text({ fontFamily: "Archivo", fontWeight: 600, fontSize: 19, color: accent }, c.filed ? `${c.kind}, ${c.filed}` : c.kind),
        ),
        text({ fontFamily: "Archivo Wide", fontWeight: 800, fontSize: long ? 42 : 50, color: K.text, letterSpacing: -1, lineHeight: 1.1, marginTop: 10, lineClamp: 2 }, c.title),
        c.lede ? text({ fontFamily: "Archivo", fontWeight: 400, fontSize: 21, color: K.soft, lineHeight: 1.35, marginTop: 8, lineClamp: 2 }, c.lede) : null,
      ),
    ),
    // one large drawing, or the key facts
    c.figure ? h("div", { flex: 1, padding: "14px 44px 0", minHeight: 0 }, drawn(c.figure, K)) : h(
      "div",
      { flex: 1, flexDirection: "column", gap: 12, padding: "16px 44px 0", minHeight: 0, overflow: "hidden" },
      h("div", { flex: 1.4, gap: 12, minHeight: 0 }, c.lead ? keyFacts(c.lead) : null, panel ?? who),
      tiles.length ? h("div", { flex: 1, gap: 12, minHeight: 0 }, ...tiles.slice(0, 4).map(tile)) : null,
    ),
    h("div", { justifyContent: "space-between", padding: "10px 44px 12px" },
      text({ ...under, fontSize: 16 }, "rklb.wiki · an independent Rocket Lab archive"),
      text({ ...under, fontSize: 16 }, "Not investing advice"),
    ),
  )
}
