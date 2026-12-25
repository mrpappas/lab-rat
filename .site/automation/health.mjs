/**
 * The health report: is the automation itself still working, and what is waiting?
 * It only reads (GitHub through the `gh` tool, and the vault) and prints. It changes nothing.
 * The weekly check runs it and passes the report on to the owner (see weekly.md).
 *
 *   node .site/automation/health.mjs        from the top of the repo, where `gh` can reach GitHub
 *
 * Lines that start with "!!" need somebody's attention. The rest is for information.
 */
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const REPO = "mrpappas/lab-rat"
/** A watcher that has not run on its schedule for this many hours is reported. GitHub often starts scheduled runs late, so these are generous. */
const WATCHERS = [
  { file: "watch-sec.yml", name: "SEC watcher", every: "15 minutes", quietHours: 3 },
  { file: "watch-launches.yml", name: "Launch watcher", every: "hour", quietHours: 5 },
  { file: "orbit-elements.yml", name: "Satellite watcher and orbit data", every: "day", quietHours: 30 },
]
/** Dates somebody has to act on. Add a line when a new one comes up. */
const REMINDERS = [{ date: "2027-03-18", what: "The GitHub token of the email worker runs out. Make a new one and replace the GITHUB_TOKEN secret in Cloudflare (steps in .site/automation/news-by-email.md). Until then, alerts reach the owner's inbox but open no issues." }]
const WARN_DAYS = 21

const vault = path.resolve(process.argv[2] ?? ".")
const now = Date.now()
const today = new Date(now).toISOString().slice(0, 10)
const hoursSince = (t) => (now - +new Date(t)) / 36e5
const daysSince = (t) => Math.floor(hoursSince(t) / 24)
const ago = (t) => (hoursSince(t) < 1 ? "less than an hour ago" : hoursSince(t) < 48 ? `${Math.round(hoursSince(t))} hours ago` : `${daysSince(t)} days ago`)
const gh = (url) => {
  try {
    return JSON.parse(execFileSync("gh", ["api", `repos/${REPO}${url}`], { encoding: "utf8", maxBuffer: 64e6 }))
  } catch (e) {
    return { failed: String(e.stderr || e.message).trim().split("\n")[0] }
  }
}
const out = []
const say = (line = "") => out.push(line)
const alarm = (line) => out.push(`!! ${line}`)

// ---------- the watchers ----------
say("## Watchers")
for (const w of WATCHERS) {
  const scheduled = gh(`/actions/workflows/${w.file}/runs?event=schedule&per_page=30`)
  const any = gh(`/actions/workflows/${w.file}/runs?per_page=1`)
  if (scheduled.failed) { alarm(`${w.name}: could not read its runs (${scheduled.failed}).`); continue } // prettier-ignore
  const runs = scheduled.workflow_runs ?? []
  const last = runs[0]
  if (!last) alarm(`${w.name}: has never run on its schedule (it should every ${w.every}). ${any.workflow_runs?.[0] ? `Its last run of any kind was ${ago(any.workflow_runs[0].created_at)}.` : ""} Check Actions > the workflow: is it disabled?`)
  else {
    const failed = runs.filter((r) => r.conclusion === "failure" && daysSince(r.created_at) < 7).length
    const line = `${w.name}: last scheduled run ${ago(last.created_at)} (${last.conclusion ?? last.status}); ${failed} of the last ${runs.length} failed.`
    if (hoursSince(last.created_at) > w.quietHours) alarm(`${line} It has been quiet for more than ${w.quietHours} hours.`)
    else if (last.conclusion === "failure" || failed > runs.length / 3) alarm(line)
    else say(line)
  }
}
const check = gh(`/actions/workflows/check.yml/runs?branch=main&per_page=1`).workflow_runs?.[0]
if (check?.conclusion === "failure") alarm(`The checker failed on main ${ago(check.created_at)}: pages contradict each other. Run \`npm run check\` in .site to see which.`)
else if (check) say(`Checker on main: ${check.conclusion ?? check.status}, ${ago(check.created_at)}.`)

// ---------- the inbox ----------
say()
say("## Inbox")
const issues = gh(`/issues?state=open&per_page=100`)
if (issues.failed) alarm(`Could not read the issues (${issues.failed}).`)
else {
  const open = issues.filter((i) => !i.pull_request)
  const withLabel = (l) => open.filter((i) => i.labels.some((x) => x.name === l))
  const list = (xs) => xs.map((i) => `   #${i.number} ${i.title} (${ago(i.created_at)})`).join("\n")
  const inbox = withLabel("inbox")
  const stale = inbox.filter((i) => hoursSince(i.created_at) > 6)
  say(`Waiting for the agent (inbox): ${inbox.length}`)
  if (stale.length) alarm(`${stale.length} inbox ${stale.length === 1 ? "item has" : "items have"} waited more than 6 hours. Is the hourly task still switched on?\n${list(stale)}`)
  for (const [label, words] of [["needs-owner", "Waiting for the owner (needs-owner)"], ["waiting-for-source", "Tips with no official source yet (waiting-for-source)"], ["has-pr", "With a pull request open (has-pr)"]]) { // prettier-ignore
    const xs = withLabel(label)
    say(`${words}: ${xs.length}`)
    if (xs.length && label !== "has-pr") say(list(xs))
  }
}
const pulls = gh(`/pulls?state=open&per_page=50`)
if (!pulls.failed) {
  say(`Open pull requests: ${pulls.length}`)
  for (const p of pulls) (daysSince(p.created_at) >= 3 ? alarm : say)(`   #${p.number} ${p.title} (opened ${ago(p.created_at)})`)
}

// ---------- dates ----------
say()
say("## Reminders")
for (const r of REMINDERS) {
  const days = Math.ceil((+new Date(r.date + "T00:00:00Z") - now) / 864e5)
  if (days < 0) alarm(`${r.date} has passed: ${r.what}`)
  else if (days <= WARN_DAYS) alarm(`In ${days} days (${r.date}): ${r.what}`)
  else say(`${r.date} (in ${days} days): ${r.what.split(".")[0]}.`)
}

// ---------- the vault ----------
say()
say("## Pages to look at again")
const files = []
const walk = (dir) => {
  for (const e of fs.readdirSync(path.join(vault, dir), { withFileTypes: true })) {
    if (e.name.startsWith(".") || e.name === "Templates" || e.name === "Vault-Assets") continue
    const rel = path.posix.join(dir, e.name)
    if (e.isDirectory()) walk(rel)
    else if (e.name.endsWith(".md")) files.push(rel)
  }
}
walk("")
const front = (f) => fs.readFileSync(path.join(vault, f), "utf8").match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ""
const unconfirmed = files.map((f) => [f, front(f).match(/^unconfirmed:\s*(.+)$/m)?.[1]]).filter(([, u]) => u)
say(`Pages with facts that are not from an official source yet (unconfirmed): ${unconfirmed.length}`)
for (const [f, u] of unconfirmed) say(`   ${f}: ${u}`)
const rows = (fs.readFileSync(path.join(vault, "Launch/Upcoming Launches.md"), "utf8").match(/^\|.*\|\s*$/gm) ?? []).map((r) => r.match(/(\d{4}-\d{2}-\d{2})\s*\|\s*$/)?.[1]).filter(Boolean).sort()
if (rows.length) (daysSince(rows[0] + "T00:00:00Z") > 10 ? alarm : say)(`Upcoming Launches: ${rows.length} rows, the oldest last compared with Rocket Lab's list on ${rows[0]}.`)
const missions = files.filter((f) => f.startsWith("Missions/")).map((f) => [f, front(f).match(/^last_checked:\s*(\d{4}-\d{2}-\d{2})/m)?.[1], front(f).match(/^status:\s*(.+)$/m)?.[1]]).filter(([, d, s]) => d && !/Completed|Ended/.test(s ?? "")).sort((a, b) => a[1].localeCompare(b[1])) // prettier-ignore
say(`Missions still under way, longest since their facts were checked:`)
for (const [f, d, s] of missions.slice(0, 5)) say(`   ${f} (${s}): ${d}`)

console.log(`# Health report, ${today}\n`)
const alarms = out.filter((l) => l.startsWith("!!")).length
console.log(alarms ? `${alarms} ${alarms === 1 ? "thing needs" : "things need"} attention (the lines that start with "!!").\n` : "Nothing needs attention.\n")
console.log(out.join("\n"))
