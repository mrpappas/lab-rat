/**
 * Tries mail.ts with made-up emails, without Cloudflare or GitHub:  npx tsx worker/mail.check.ts  (in .site)
 * GitHub is replaced by a stand-in that remembers what it was asked.
 */
import assert from "node:assert/strict"
import { bodyOf, domainOf, handleMail, isAlertSender, readLinks, readSubject, titleOf } from "./mail"

const asked: { url: string; method: string; body?: any }[] = []
let existing: { title: string }[] = []
globalThis.fetch = (async (url: any, init: any = {}) => {
  asked.push({ url: String(url), method: init.method ?? "GET", body: init.body ? JSON.parse(init.body) : undefined })
  return new Response(JSON.stringify(init.method === "POST" ? {} : existing), { status: init.method === "POST" ? 201 : 200 })
}) as typeof fetch

const mail = (headers: Record<string, string>, raw: string, forward = async () => {}) => {
  const forwarded: string[] = []
  return {
    forwarded,
    message: { from: "bounce@mailer.example", to: "alerts@rklb.wiki", headers: new Headers(headers), raw: new Response(raw).body!, rawSize: raw.length, forward: async (to: string) => (forwarded.push(to), forward()) },
  }
}
const env = { FORWARD_TO: "owner@example.com", GITHUB_TOKEN: "t" }
const QP = `Content-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n<a href=3D"https://rocketlabcorp.com/updates/rocket-lab-launches-first-missi=\r\non-under-record-266m-contract-with-u-s-space-force/">Read</a> <a href=3D"https://evil.example/x">x</a> <a href=3D"https://investors.rocketlabcorp.com/email-alerts/unsubscribe">u</a>`

// subjects
assert.equal(readSubject("=?UTF-8?B?Um9ja2V0IExhYuKAmXMgTmV3cw==?="), "Rocket Lab’s News")
assert.equal(readSubject("=?utf-8?Q?Mission_Success=3A_Rocket_Lab?= =?utf-8?Q?_Launches?="), "Mission Success: Rocket Lab Launches")
assert.equal(readSubject("Hi @someone [x](http://a) <b>\r\n second line"), "Hi at someone x(http://a) b second line")
// senders
assert.equal(domainOf("Rocket Lab <news@mail.rocketlabcorp.com>"), "mail.rocketlabcorp.com")
assert.ok(isAlertSender("mail.rocketlabcorp.com") && isAlertSender("globenewswire.com"))
assert.ok(!isAlertSender("notrocketlabcorp.com") && !isAlertSender("gmail.com") && !isAlertSender(""))
// links: only Rocket Lab's sites, joined across a broken line, no unsubscribe link
assert.deepEqual(readLinks(QP), ["https://rocketlabcorp.com/updates/rocket-lab-launches-first-mission-under-record-266m-contract-with-u-s-space-force/"])
const b64 = Buffer.from("See https://investors.rocketlabcorp.com/news-releases/news-release-details/some-release today.").toString("base64")
assert.deepEqual(readLinks(`Content-Type: text/plain\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64}\r\n`), ["https://investors.rocketlabcorp.com/news-releases/news-release-details/some-release"])
assert.ok(bodyOf("A | B", "x.com", "", []).includes("No link to Rocket Lab's site"))

// an alert: forwarded, and one issue opened with the three labels
let m = mail({ from: "Rocket Lab <news@rocketlabcorp.com>", subject: "Rocket Lab Launches First Mission", date: "Fri, 18 Dec 2026 09:00:00 -0500" }, QP)
assert.equal(await handleMail(m.message, env), "forwarded; issue opened")
assert.deepEqual(m.forwarded, ["owner@example.com"])
const opened = asked.filter((a) => a.method === "POST" && a.url.endsWith("/issues"))
assert.equal(opened.length, 1)
assert.equal(opened[0].body.title, titleOf("Rocket Lab Launches First Mission"))
assert.deepEqual(opened[0].body.labels, ["inbox", "news", "tip"])
assert.ok(opened[0].body.body.includes("/updates/rocket-lab-launches-first-mission") && !opened[0].body.body.includes("evil.example"))

// the same alert again: forwarded, no second issue
existing = [{ title: titleOf("Rocket Lab Launches First Mission") }]
asked.length = 0
m = mail({ from: "news@rocketlabcorp.com", subject: "Rocket Lab Launches First Mission" }, QP)
assert.equal(await handleMail(m.message, env), "forwarded; an issue with this title exists already")
assert.equal(asked.filter((a) => a.method === "POST").length, 0)

// a stranger, a sign-up email, and no token: all forwarded, GitHub never asked
existing = []
for (const [headers, e, why] of [
  [{ from: "Someone <x@gmail.com>", subject: "Hello" }, env, "not on the list"],
  [{ from: "news@rocketlabcorp.com", subject: "Please confirm your subscription" }, env, "about the sign-up"],
  [{ from: "news@rocketlabcorp.com", subject: "A release" }, { FORWARD_TO: "owner@example.com" }, "GITHUB_TOKEN is not set"],
] as const) {
  asked.length = 0
  m = mail(headers, QP)
  const said = await handleMail(m.message, e)
  assert.ok(said.startsWith("forwarded; no issue") && said.includes(why), said)
  assert.deepEqual(m.forwarded, ["owner@example.com"])
  assert.equal(asked.length, 0)
}

// GitHub down: the email is still forwarded
globalThis.fetch = (async () => { throw new Error("network down") }) as typeof fetch // prettier-ignore
m = mail({ from: "news@rocketlabcorp.com", subject: "Another release" }, QP)
assert.match(await handleMail(m.message, env), /^forwarded; no issue, because of an error/)
assert.deepEqual(m.forwarded, ["owner@example.com"])

// no address to forward to, or forwarding fails: it says so loudly (Cloudflare then reports the email as failed)
const refuse = async () => { throw new Error("not allowed to be forwarded") } // prettier-ignore
await assert.rejects(handleMail(mail({ from: "a@b.c", subject: "x" }, "").message, {}), /FORWARD_TO is not set/)
await assert.rejects(handleMail(mail({ from: "a@b.c", subject: "x" }, "", refuse).message, env), /NOT forwarded \(not allowed to be forwarded\)/)
// a sign-up email from the alert sender that can't be forwarded also fails, so the sender tries again
await assert.rejects(handleMail(mail({ from: "no-reply@alert.gcs-web.com", subject: "Please confirm your email alert subscriptions for Rocket Lab Corporation" }, "", refuse).message, env), /NOT forwarded.*about the sign-up/)

// a news alert that can't be forwarded still opens its issue, and is then not reported as failed
const posted: any[] = []
globalThis.fetch = (async (url: any, init: any = {}) => {
  if (init.method === "POST" && String(url).endsWith("/issues")) posted.push(JSON.parse(init.body))
  return new Response(JSON.stringify(init.method === "POST" ? {} : []), { status: init.method === "POST" ? 201 : 200 })
}) as typeof fetch
assert.ok(isAlertSender("alert.gcs-web.com"))
assert.equal(await handleMail(mail({ from: "Rocket Lab <no-reply@alert.gcs-web.com>", subject: "Rocket Lab Announces Something" }, QP, refuse).message, env), "NOT forwarded (not allowed to be forwarded); issue opened")
assert.equal(posted.length, 1)

console.log("mail.ts: every check passed.")
