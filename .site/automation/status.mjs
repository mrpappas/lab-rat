/**
 * The status page: one GitHub issue, titled "Automation status", that always shows the newest health report.
 * It is the one place to look to see whether the automation is working.
 *
 * .github/workflows/status.yml runs this every three hours. It runs health.mjs, rewrites the text of the
 * issue (which sends nobody an email), and adds a comment only when something NEW needs attention
 * (which does send one, to whoever watches the repository).
 *
 *   node .site/automation/status.mjs            from the top of the repo, where `gh` can reach GitHub
 *   DRY_RUN=1 node .site/automation/status.mjs  only prints the text it would write
 */
import { execFileSync } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"

const REPO = "mrpappas/lab-rat"
const TITLE = "Automation status"
const here = path.dirname(fileURLToPath(import.meta.url))
const dry = !!process.env.DRY_RUN
const gh = (args, input) => execFileSync("gh", ["api", ...args], { encoding: "utf8", maxBuffer: 64e6, input })
const json = (args, input) => JSON.parse(gh(args, input))

const report = execFileSync("node", [path.join(here, "health.mjs"), process.argv[2] ?? "."], { encoding: "utf8", maxBuffer: 64e6 })
const alarms = report.split("\n").filter((l) => l.startsWith("!! ")).map((l) => l.slice(3).split("\n")[0])
const when = new Date().toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" })

const body = `${alarms.length ? `### 🔴 ${alarms.length} ${alarms.length === 1 ? "thing needs" : "things need"} attention` : "### 🟢 Everything is working"}

Last updated: **${when}** (New York time). This text is rewritten every three hours. If that time is more than half a day old, GitHub has stopped running the schedules: see "Watch the SEC" under the Actions tab.

<!-- report -->
${report.replace(/^# .*\n\n.*\n\n/, "").replace(/^!! /gm, "🔴 ").replace(/^## /gm, "#### ")}
<!-- /report -->

---

#### What is running, and where to switch it off

| What | How often | Where it lives | To pause it |
| --- | --- | --- | --- |
| SEC watcher | every 15 minutes | GitHub: Actions > Watch the SEC | "..." > Disable workflow |
| Launch watcher | every hour | GitHub: Actions > Watch the launches | "..." > Disable workflow |
| Satellite watcher and orbit data | once a day | GitHub: Actions > Orbit elements | "..." > Disable workflow |
| News by email | when an alert arrives | Cloudflare: rklb.wiki > Email > Email Routing | set the rule for alerts@rklb.wiki to "Send to an email" |
| Inbox agent | every hour, at 31 past | Claude: Scheduled > RKLB Wiki inbox agent | switch the task off |
| Weekly check | Mondays, 6:40 am Eastern | Claude: Scheduled > RKLB Wiki weekly check | switch the task off |
| This page | every 3 hours | GitHub: Actions > Automation status | "..." > Disable workflow |

GitHub can't see Claude's scheduled tasks or Cloudflare. For those two it shows what it can tell from outside: an inbox item that waits more than six hours means the inbox agent is not running.

<sub>Written by \`.site/automation/status.mjs\`. Don't edit this text by hand: it is replaced on the next run. Comments are added only when something new needs attention.</sub>
`
if (dry) {
  console.log(body)
  process.exit(0)
}

// ---------- find or make the issue ----------
const open = json([`repos/${REPO}/issues?state=open&labels=status&per_page=20`])
let issue = open.find((i) => i.title === TITLE && !i.pull_request)
if (!issue) {
  try {
    gh([`repos/${REPO}/labels`, "-f", "name=status", "-f", "description=The automation's status page", "-f", "color=0e8a16"])
  } catch {
    // the label is there already
  }
  issue = json([`repos/${REPO}/issues`, "--input", "-"], JSON.stringify({ title: TITLE, body, labels: ["status"] }))
  console.log(`Opened the status page: ${issue.html_url}`)
  process.exit(0)
}

// ---------- what is new since the last time ----------
// times ("3 hours ago") change on every run, so problems are compared without their numbers
const key = (l) => l.replace(/\d+/g, "#").slice(0, 60)
const before = new Set((issue.body ?? "").split("\n").filter((l) => l.startsWith("🔴 ")).map((l) => key(l.slice(3))))
const fresh = alarms.filter((a) => !before.has(key(a)))
json([`repos/${REPO}/issues/${issue.number}`, "-X", "PATCH", "--input", "-"], JSON.stringify({ body }))
console.log(`Updated the status page: ${issue.html_url}`)
if (fresh.length) {
  json([`repos/${REPO}/issues/${issue.number}/comments`, "--input", "-"], JSON.stringify({ body: `New since the last check:\n\n${fresh.map((a) => `- 🔴 ${a}`).join("\n")}` }))
  console.log(`Commented: ${fresh.length} new.`)
}
