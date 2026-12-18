/**
 * Last step of the build: every link to another website opens in a new tab,
 * with rel="noopener noreferrer" so the other site cannot reach back into our tab.
 *
 * It runs over the finished pages, so it covers every link wherever it came from:
 * notes, buttons, backup links on interview pages, and the footer.
 *
 *   tsx scripts/external-links.ts public
 */
import fs from "node:fs"
import path from "node:path"

/** Hosts that are this website. A link to them stays in the same tab. */
const OURS = /^https?:\/\/(www\.)?rklb\.wiki(?=[/?#]|$)/i
const REL = "noopener noreferrer"

/** Adds the two attributes to every outside link in one page. Returns the page and how many links it changed. */
export function externalLinks(html: string): [string, number] {
  let changed = 0
  // scripts and styles can hold text that looks like a link; leave them alone
  const out = html.replace(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>)|<a\b[^>]*>/gi, (tag, skip) => {
    if (skip) return tag
    const href = tag.match(/\shref="(https?:\/\/[^"]*)"/i)?.[1]
    if (!href || OURS.test(href)) return tag
    const rel = new Set([...(tag.match(/\srel="([^"]*)"/i)?.[1] ?? "").split(/\s+/).filter(Boolean), ...REL.split(" ")])
    const fixed = tag
      .replace(/\s(?:target|rel)="[^"]*"/gi, "")
      .replace(/\s*\/?>$/, ` target="_blank" rel="${[...rel].join(" ")}">`)
    if (fixed !== tag) changed++
    return fixed
  })
  return [out, changed]
}

const root = process.argv[2]
if (root) {
  let pages = 0
  let links = 0
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, e.name)
      if (e.isDirectory()) walk(file)
      else if (e.name.endsWith(".html")) {
        const [html, n] = externalLinks(fs.readFileSync(file, "utf8"))
        if (n) {
          fs.writeFileSync(file, html)
          pages++
          links += n
        }
      }
    }
  }
  walk(root)
  console.log(`${links} links to other websites open in a new tab (${pages} pages)`)
}
