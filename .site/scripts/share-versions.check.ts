/**
 * Tries share-versions.ts on small made-up pages:  npx tsx scripts/share-versions.check.ts  (in .site)
 */
import assert from "node:assert/strict"
import { shareVersions } from "./share-versions"

const version = (f: string) => ({ "launch-105.png": "aaa111", "site.png": "bbb222", "kinéis.png": "ccc333" })[f]

// the link preview and the Share button of one page get the same mark, on the picture and on the short link
{
  const page =
    `<meta property="og:image" content="https://rklb.wiki/assets/share/launch-105.png"/><meta name="twitter:image" content="https://rklb.wiki/assets/share/launch-105.png"/>` +
    `<button type="button" class="share-btn" data-share-link="/s/k7m2xq9" data-share-img="/assets/share/launch-105.png" data-share-name="launch-105.png">Share</button>`
  const [out, changed, missing] = shareVersions(page, version)
  assert.equal(changed, 3)
  assert.deepEqual(missing, [])
  assert.equal(out.match(/launch-105\.png\?v=aaa111"/g)?.length, 3)
  assert.ok(out.includes(`data-share-link="/s/k7m2xq9?v=aaa111"`))
  assert.ok(out.includes(`data-share-name="launch-105.png"`), "the name of the saved file stays plain")
  // running it twice changes nothing more
  assert.deepEqual(shareVersions(out, version), [out, 0, []])
}
// a page without a short link keeps "/s/", which the Share button reads as "use this page's address"
assert.ok(shareVersions(`<button class="share-btn" data-share-link="/s/" data-share-img="/assets/share/site.png">`, version)[0].includes(`data-share-link="/s/" data-share-img="/assets/share/site.png?v=bbb222"`))
// a name with an accent is written %-encoded in the page
assert.ok(shareVersions(`<meta property="og:image" content="https://rklb.wiki/assets/share/kin%C3%A9is.png"/>`, version)[0].includes("kin%C3%A9is.png?v=ccc333"))
// a picture that was not drawn is reported and left alone; scripts and other tags are never touched
{
  const page = `<meta property="og:image" content="https://rklb.wiki/assets/share/gone.png"/><script>x = "/assets/share/site.png"</script><a href="/assets/share/site.png">x</a>`
  assert.deepEqual(shareVersions(page, version), [page, 0, ["gone.png"]])
}
console.log("share-versions.ts: every check passed.")
