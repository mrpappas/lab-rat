/**
 * Builds the interview pages, and what the Interviews list needs to know about each one.
 * The rules for the notes are in CLAUDE.md under "Interview pages".
 */
export type Page = { src: string; dest: string; data: Record<string, any>; body: string }

/** The buttons above the list. `kind` in the note's properties is `Talk`, `Rocket Lab`, or nothing for an ordinary interview. */
export const KINDS: [string, string][] = [["interview", "Interviews"], ["talk", "Conferences and talks"], ["company", "From Rocket Lab"]]
export const kindOf = (p: Page) => ({ talk: "talk", "rocket lab": "company" })[String(p.data.kind ?? "").toLowerCase()] ?? "interview"

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)

/** "1:05:19" -> "1 h 5 min". YAML can read 12:34 as a number of minutes or seconds, so the notes put it in quotes. */
export function lengthOf(p: Page) {
  const raw = String(p.data.length ?? "").trim()
  const bits = raw.split(":").map(Number)
  if (bits.length < 2 || bits.some(isNaN)) return raw // "57 min", when only the minutes are known
  const [s, m, h = 0] = bits.reverse()
  const all = Math.max(1, Math.round(h * 60 + m + s / 60))
  return [all >= 60 ? `${Math.floor(all / 60)} h` : "", all % 60 || all < 60 ? `${all % 60} min` : ""].filter(Boolean).join(" ")
}

/** Everything that was said, without the lines that every note starts with */
export const hasTranscript = (p: Page) => p.body.split(/\s+/).length > 200

/** What the button to the original says */
function verb(link: string, source: string, article: boolean) {
  const host = link.match(/^https?:\/\/(?:www\.)?([^/]+)/)?.[1] ?? ""
  if (/youtu\.?be/.test(host)) return "Watch on YouTube"
  if (/vimeo/.test(host)) return "Watch on Vimeo"
  if (/cnbc|bloomberg/.test(host)) return `Watch at ${/cnbc/.test(host) ? "CNBC" : "Bloomberg"}`
  if (/iheart|omny|spotify|apple|newstalkzb|podcast/.test(host)) return `Listen at ${source}`
  if (/stockanalysis/.test(host)) return "Recording and transcript at Stock Analysis"
  return article ? `Read at ${source}` : "Open the original"
}

export function interviewBody(p: Page, body: string) {
  const source = String(p.data.source ?? "").replace(/[[\]]/g, "") || "the source"
  const link = String(p.data.link ?? "").trim()
  const buttons = /^https?:\/\//.test(link) ? `<div class="doc-links"><a data-no-popover="true" href="${esc(link)}">${esc(verb(link, source, /^## .*Article/m.test(p.body)))}</a></div>` : ""
  // the plain link in the note becomes a button, in the same place
  const backup = /^.*\b(?:Backup|Vimeo) Link:.*$/m
  const player = /<iframe[\s\S]*?<\/iframe>\s*<\/div>/
  body = backup.test(body) ? body.replace(backup, () => buttons)
    : player.test(body) ? body.replace(player, (m) => `${m}\n\n${buttons}`)
    : `${buttons}\n\n${body}` // prettier-ignore
  if (!hasTranscript(p)) body = body.replace(/^>\s*\[!warning\]\s*No transcript.*$/m, `<p class="no-words">There is no transcript of this one yet.</p>`)
  return (p.data.headline ? `<p class="lede">${esc(p.data.headline)}</p>\n\n` : "") + body
}
