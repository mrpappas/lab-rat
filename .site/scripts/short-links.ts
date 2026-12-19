/**
 * Short links for sharing, such as rklb.wiki/s/k7m2xq9, on the site's own domain (no outside shortener).
 * The code is worked out from something about the page that never changes (a filing's SEC number, a launch's number),
 * so it stays the same if the page is renamed or moved, and nothing needs to be stored.
 * Only letters and digits that can't be mistaken for each other are used.
 * The redirect helper forwards each one to the page (scripts/prepare.ts adds them to its list).
 */
import { createHash } from "node:crypto"

const SHORT_ABC = "23456789abcdefghjkmnpqrstuvwxyz"

export const shortCode = (key: string, length: number) => {
  let n = BigInt("0x" + createHash("sha256").update(key).digest("hex"))
  let code = ""
  for (let i = 0; i < length; i++) {
    code += SHORT_ABC[Number(n % 31n)]
    n /= 31n
  }
  return code
}

/**
 * Gives each item a code. `taken` holds the codes already given out (and their owner's name, for the build log);
 * it is added to, so the next caller sees these codes too.
 * 7 characters make a clash very unlikely (about 1 in 10,000 with 2,000 pages). If two ever clash,
 * the later one gets a longer code and the build log says so.
 */
export function assignShortCodes<T>(items: T[], key: (x: T) => string, name: (x: T) => string, taken: Map<string, string>) {
  const codes = new Map<T, string>()
  for (const x of items) {
    let length = 7
    let code = shortCode(key(x), length)
    while (taken.has(code)) {
      console.warn(`short link ${code} is used by ${taken.get(code)}, so ${name(x)} gets a longer one`)
      code = shortCode(key(x), ++length)
    }
    taken.set(code, name(x))
    codes.set(x, code)
  }
  return codes
}
