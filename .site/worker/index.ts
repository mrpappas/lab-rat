/**
 * The redirect helper. Cloudflare runs it only when no page of the website matches the address that was asked for.
 * It looks the address up in redirects.json, which scripts/redirects.ts writes on every build, and sends the
 * visitor to the page that replaced it. Anything it does not know gets the website's usual "page not found".
 *
 * Addresses are compared without their percent-encoding and without a slash at the end, so "/a%2Cb/" and "/a,b" are
 * the same address. Old tag pages that have no page of their own lead to News.
 *
 * It also receives the email sent to alerts@rklb.wiki (see mail.ts): every email is forwarded to the owner,
 * and an alert from Rocket Lab opens an issue for the automation.
 */
import rules from "../redirects.json"
import { keyOf } from "./key"
import { handleMail, type Mail, type MailEnv } from "./mail"

type Env = { ASSETS: { fetch: (request: Request) => Promise<Response> } } & MailEnv

const table = rules as Record<string, string>

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const key = keyOf(url.pathname)
    // short links (/s/k7m2xq9) are all lowercase, so a retyped or auto-capitalised one still works
    let to = table[key] ?? (/^\/s\//i.test(key) ? table[key.toLowerCase()] : undefined)
    // every tag worth a page of its own is in the table; the rest were only used on press releases
    if (!to && key.startsWith("/tags/")) to = "/news/"
    if (to) {
      const where = new URL(to, url)
      // keep a question mark part such as ?year=2025, unless the new address brings its own
      if (!where.search && url.search) where.search = url.search
      return Response.redirect(where.toString(), 301)
    }
    return env.ASSETS.fetch(request)
  },

  /** Email for alerts@rklb.wiki. What it did is written to the worker's log. */
  async email(message: Mail, env: Env): Promise<void> {
    console.log(`Email from ${message.from}: ${await handleMail(message, env)}`)
  },
}
