/**
 * News by email. Rocket Lab's website turns scripts away, but it sends email alerts to anyone who signs up.
 * The address alerts@rklb.wiki is signed up, and Cloudflare hands every email for it to this code, which:
 *
 *   1. forwards the email to the owner's own inbox, always and first, so nothing is ever lost here
 *   2. if it comes from one of the senders below, opens a GitHub issue (labels "inbox", "news" and "tip")
 *      with the subject and the links to Rocket Lab's own pages. That issue is what the agent works from.
 *
 * It keeps nothing, and the issue never carries the body of the email: only the subject, the sender,
 * the date and links to the sites named in LINK_HOSTS. Anyone can write to a public address, so the
 * issue is a tip. Whoever works it reads the release on Rocket Lab's own site.
 *
 * Two secrets are set in Cloudflare (Workers > rklb-wiki > Settings > Variables and Secrets), never in this repo:
 *   FORWARD_TO     the owner's own email address (a verified destination in Email Routing)
 *   GITHUB_TOKEN   a GitHub token that can only read and write issues of this one repository
 */
export const REPO = "mrpappas/lab-rat"
/** Email from these domains (or their subdomains) is treated as an alert from Rocket Lab. Add a sender here once its first email has arrived. */
// alert.gcs-web.com is the service that sends the alerts of investors.rocketlabcorp.com (seen on 2026-12-18)
export const ALERT_SENDERS = ["gcs-web.com", "rocketlabcorp.com", "rocketlabusa.com", "globenewswire.com", "notified.com", "q4inc.com"]
/** Only links to these sites are copied into the issue. */
export const LINK_HOSTS = ["rocketlabcorp.com", "investors.rocketlabcorp.com", "www.rocketlabcorp.com", "www.globenewswire.com", "globenewswire.com"]
/** Emails about the sign-up itself are forwarded but open no issue. */
const NOT_NEWS = /\b(confirm|verify|verification|subscri|welcome|unsubscribe|password|preferences)/i
const MAX_BODY = 2 * 1024 * 1024 // bytes of the email that are looked through for links

export type MailEnv = { FORWARD_TO?: string; GITHUB_TOKEN?: string }
export type Mail = { from: string; to: string; headers: Headers; raw: ReadableStream; rawSize: number; forward: (to: string) => Promise<unknown> }

const bytesToText = (bytes: Uint8Array, charset = "utf-8") => {
  try {
    return new TextDecoder(charset).decode(bytes)
  } catch {
    return new TextDecoder().decode(bytes)
  }
}
const fromBase64 = (s: string) => Uint8Array.from(atob(s.replace(/\s+/g, "")), (c) => c.charCodeAt(0))
const fromQuoted = (s: string) => {
  const out: number[] = []
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(s.slice(i + 1, i + 3))) (out.push(parseInt(s.slice(i + 1, i + 3), 16)), (i += 2))
    else out.push(s.charCodeAt(i) & 255)
  }
  return Uint8Array.from(out)
}

/** A subject as people read it: "=?UTF-8?B?...?=" and "=?UTF-8?Q?...?=" are decoded, and it is kept to one plain line. */
export function readSubject(raw: string | null): string {
  const decoded = (raw ?? "")
    .replace(/\?=\s+=\?/g, "?==?")
    .replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (whole, charset, kind, text) => {
      try {
        return bytesToText(/b/i.test(kind) ? fromBase64(text) : fromQuoted(text.replace(/_/g, " ")), charset)
      } catch {
        return whole
      }
    })
  // one line, no markup, and nothing that would notify someone or link somewhere in the issue
  return decoded.replace(/[\r\n\t]+/g, " ").replace(/[<>`\[\]|]/g, "").replace(/@/g, " at ").replace(/\s+/g, " ").trim().slice(0, 200) // prettier-ignore
}

/** "Rocket Lab <news@rocketlabcorp.com>" -> "rocketlabcorp.com" */
export const domainOf = (from: string | null) => ((from ?? "").match(/@([A-Za-z0-9.-]+)\s*>?\s*$/)?.[1] ?? "").toLowerCase()
export const isAlertSender = (domain: string) => !!domain && ALERT_SENDERS.some((d) => domain === d || domain.endsWith("." + d))

/** The links to Rocket Lab's own sites found anywhere in the email, at most five. */
export function readLinks(raw: string): string[] {
  // the text may be written plainly, in "quoted-printable" (=3D for =, lines ending in =) or in base64
  const plain = raw.replace(/=\r?\n/g, "")
  const texts = [plain, bytesToText(fromQuoted(plain))]
  for (const block of raw.matchAll(/Content-Transfer-Encoding:\s*base64[^\n]*\r?\n(?:[^\n]+\r?\n)*?\r?\n([A-Za-z0-9+/=\r\n]+)/gi)) {
    try {
      texts.push(bytesToText(fromBase64(block[1])))
    } catch {
      // not text after all
    }
  }
  const found: string[] = []
  for (const text of texts)
    for (const m of text.matchAll(/https?:\/\/[^\s"'<>)\]]+/g)) {
      try {
        const url = new URL(m[0].replace(/&amp;/g, "&").replace(/[.,;]+$/, ""))
        if (!LINK_HOSTS.includes(url.hostname.toLowerCase())) continue
        if (/unsubscribe|preferences|email-alerts|\.(png|jpe?g|gif|css)$/i.test(url.pathname)) continue
        url.hash = ""
        const link = url.toString()
        if (!found.includes(link)) found.push(link)
      } catch {
        // not an address
      }
    }
  // the pages of single releases first
  const release = (l: string) => (/\/(updates|news-release-details|news-release)\//.test(l) ? 0 : 1)
  return found.sort((a, b) => release(a) - release(b)).slice(0, 5)
}

export const titleOf = (subject: string) => `News alert: ${subject}`
export function bodyOf(subject: string, domain: string, date: string, links: string[]): string {
  return [
    `An email alert arrived at alerts@rklb.wiki. It may be a new Rocket Lab release.`,
    ``,
    `| | |`,
    `| --- | --- |`,
    `| Subject | ${subject} |`,
    `| Sender's domain | ${domain} |`,
    `| Sent | ${readSubject(date) || "not given"} |`,
    ``,
    links.length ? links.map((l) => `- ${l}`).join("\n") : `- No link to Rocket Lab's site was found in the email. Look on https://rocketlabcorp.com/updates/`,
    ``,
    `**What to do:** follow "A tip" in \`.site/automation/ripple-map.md\`. Read the release on Rocket Lab's own site, name the kind of event, and follow its checklist. If the archive has this release already, or it is not a release, close this issue and say why.`,
    ``,
    `<sub>Opened from an email by \`.site/worker/mail.ts\`. Anyone can send email to a public address, so this is a tip, not a source. The email itself was forwarded to the owner.</sub>`,
  ].join("\n")
}

const github = (token: string, path: string, init: RequestInit = {}) =>
  fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json", "User-Agent": "rklb-wiki-mail" },
  })

/** Opens the issue, unless one with the same title exists already. Says what it did. */
export async function openIssue(token: string, title: string, body: string): Promise<string> {
  const seen = await github(token, `/issues?labels=news&state=all&per_page=100`)
  if (seen.ok && ((await seen.json()) as { title: string }[]).some((i) => i.title === title)) return "an issue with this title exists already"
  for (const [name, description, color] of [
    ["inbox", "An item from a watcher, waiting to be worked on", "1d76db"],
    ["news", "A news release may be out", "d93f0b"],
    ["tip", "From an unofficial source: look for Rocket Lab's own word first", "fbca04"],
  ])
    await github(token, "/labels", { method: "POST", body: JSON.stringify({ name, description, color }) }) // already there: fine
  const res = await github(token, "/issues", { method: "POST", body: JSON.stringify({ title, body, labels: ["inbox", "news", "tip"] }) })
  return res.ok ? "issue opened" : `GitHub said ${res.status}`
}

export async function handleMail(message: Mail, env: MailEnv): Promise<string> {
  // 1. the owner gets every email. If that fails, it is remembered and dealt with at the end.
  if (!env.FORWARD_TO) throw new Error("FORWARD_TO is not set in Cloudflare, so the email can't be passed on.")
  let notForwarded = ""
  try {
    await message.forward(env.FORWARD_TO)
  } catch (e) {
    notForwarded = (e as Error).message || "unknown reason"
  }
  const sent = notForwarded ? `NOT forwarded (${notForwarded})` : "forwarded"

  // 2. an alert from Rocket Lab also opens an issue. Nothing here may stop the email, so every failure is only noted.
  let result = ""
  let opened = false
  try {
    const domain = domainOf(message.headers.get("from"))
    const subject = readSubject(message.headers.get("subject"))
    if (!isAlertSender(domain)) result = `no issue, because ${domain || "the sender"} is not on the list of alert senders`
    else if (!subject || NOT_NEWS.test(subject)) result = "no issue, because it is about the sign-up, not news"
    else if (!env.GITHUB_TOKEN) result = "no issue, because GITHUB_TOKEN is not set in Cloudflare"
    else {
      const raw = message.rawSize <= MAX_BODY ? await new Response(message.raw).text() : ""
      result = await openIssue(env.GITHUB_TOKEN, titleOf(subject), bodyOf(subject, domain, message.headers.get("date") ?? "", readLinks(raw)))
      opened = /^(issue opened|an issue with this title exists already)$/.test(result)
    }
  } catch (e) {
    result = `no issue, because of an error: ${(e as Error).message}`
  }

  // 3. an email that reached neither the owner nor the inbox is reported as failed, so the sender tries again.
  //    A news alert that opened its issue has done its job, even if Cloudflare would not pass the email on.
  if (notForwarded && !opened) throw new Error(`${sent}; ${result}`)
  return `${sent}; ${result}`
}
