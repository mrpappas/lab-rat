/**
 * One of the last steps of the build: every share picture's address, and the short link that shares it,
 * gets a mark of the picture's version, such as "?v=3fa2c1".
 *
 * Why: a share picture keeps its address (assets/share/launches-in-12-months.png) while what it shows changes,
 * for instance when a launch flies. X, Messages and other apps remember the preview of a link they have seen
 * before, for days, so a link shared again kept showing the old picture (24 launches when the page said 26).
 * They remember it by address. With the mark, a picture that has changed has a new address, and so has the
 * link that shares it, so the apps fetch the preview again. A picture that has not changed keeps its mark.
 *
 * The mark is worked out from the finished picture itself, so nothing is typed and nothing can be forgotten:
 * whatever changes a picture changes its mark. It is added to
 *   - the link preview's picture (og:image, twitter:image), on every page, the site's own picture included
 *   - the Share button's picture (data-share-img) and its short link (data-share-link): /s/3xh8yf9?v=3fa2c1
 * The redirect helper (worker/index.ts) carries the "?v=" on to the page, where it does nothing.
 * Links shared before, without a mark, keep working.
 *
 *   tsx scripts/share-versions.ts public
 */
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"

/**
 * Adds the marks to one page. `version` gives the mark of a picture by its file name ("launch-105.png"),
 * or nothing if there is no such picture. Returns the page, how many addresses it changed, and the pictures it names that don't exist.
 */
export function shareVersions(html: string, version: (file: string) => string | undefined): [string, number, string[]] {
  let changed = 0
  const missing: string[] = []
  const mark = (file: string) => {
    const v = version(decodeURIComponent(file))
    if (!v) missing.push(file)
    return v
  }
  // scripts and styles can hold text that looks like an address; leave them alone
  const out = html.replace(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>)|<(?:meta|button)\b[^>]*>/gi, (tag, skip) => {
    if (skip) return tag
    const file = tag.match(/\/assets\/share\/([^"?#/]+\.png)"/)?.[1]
    if (!file) return tag
    const v = mark(file)
    if (!v) return tag
    const fixed = tag
      .replace(/(\/assets\/share\/[^"?#/]+\.png)"/g, `$1?v=${v}"`)
      // the short link of the same button; "/s/" alone means the page has no short link
      .replace(/(\sdata-share-link="\/s\/[^"?#/]+)"/, `$1?v=${v}"`)
    if (fixed !== tag) changed++
    return fixed
  })
  return [out, changed, missing]
}

const root = process.argv[2]
if (root) {
  const dir = path.join(root, "assets/share")
  const versions = new Map<string, string>()
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : [])
    if (f.endsWith(".png")) versions.set(f, createHash("md5").update(fs.readFileSync(path.join(dir, f))).digest("hex").slice(0, 6))
  let pages = 0
  let marks = 0
  const lost = new Set<string>()
  const walk = (folder: string) => {
    for (const e of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, e.name)
      if (e.isDirectory()) walk(file)
      else if (e.name.endsWith(".html")) {
        const [html, n, missing] = shareVersions(fs.readFileSync(file, "utf8"), (f) => versions.get(f))
        for (const m of missing) lost.add(m)
        if (n) {
          fs.writeFileSync(file, html)
          pages++
          marks += n
        }
      }
    }
  }
  walk(root)
  console.log(`${versions.size} share pictures: their addresses and short links carry the picture's version on ${pages} pages (${marks} places)`)
  if (lost.size) console.warn(`pages name share pictures that were not drawn: ${[...lost].slice(0, 10).join(", ")}${lost.size > 10 ? ` and ${lost.size - 10} more` : ""}`)
}
