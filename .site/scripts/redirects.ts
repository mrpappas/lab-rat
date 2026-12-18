/**
 * The last step of the build: decides where each forwarding rule from scripts/prepare.ts goes.
 *
 *   tsx scripts/redirects.ts public
 *
 * Cloudflare reads public/_redirects before it looks for a page, but takes at most 2,000 rules. So only the rules
 * whose old address is also a file of the finished website go there: without the rule, Cloudflare would show
 * that file instead. Every other rule goes to redirects.json, which the redirect helper (worker/index.ts) reads
 * when someone asks for an address that has no page. That list has no limit.
 */
import fs from "node:fs"
import path from "node:path"
import { keyOf } from "../worker/key"

const site = path.resolve(process.argv[2] ?? "public")
const MAX = 2000

const rules = fs
  .readFileSync("redirects.txt", "utf8")
  .split("\n")
  .map((l) => l.trim().split(/\s+/))
  .filter((r) => r.length >= 2 && r[0].startsWith("/"))

/** Cloudflare serves "/a/b" from a/b, a/b.html or a/b/index.html. A "+" in an address is a plus sign. */
function isFile(address: string) {
  let p = address
  try {
    p = decodeURIComponent(address)
  } catch {}
  p = p.replace(/^\/+/, "")
  if (!p) return true
  return [p, p + ".html", path.join(p, "index.html")].some((f) => {
    const full = path.join(site, f)
    return full.startsWith(site) && fs.existsSync(full) && fs.statSync(full).isFile()
  })
}

const first: string[] = []
const helper: Record<string, string> = {}
for (const [from, to] of rules) {
  if (isFile(from)) first.push(`${from} ${to} 301`)
  // the first rule for an address wins, as it did in _redirects
  else helper[keyOf(from)] ??= to
}
if (first.length > MAX) console.warn(`WARNING: ${first.length} rules must go in _redirects, but Cloudflare reads only ${MAX}`)
fs.writeFileSync(path.join(site, "_redirects"), first.join("\n") + "\n")
fs.writeFileSync("redirects.json", JSON.stringify(helper))
console.log(`${rules.length} forwarding rules: ${first.length} in _redirects (Cloudflare allows ${MAX}), ${Object.keys(helper).length} addresses for the redirect helper`)
