/**
 * The SEC watcher. No AI, and nothing to install: it runs on plain Node.
 *
 * Every 15 minutes, .github/workflows/watch-sec.yml runs this. It downloads the SEC's list of
 * Rocket Lab's filings, and for each recent filing that the archive has no page for, it opens
 * one GitHub issue with the facts and the links. That issue is the inbox item the agent works from.
 *
 * How it knows the archive has a filing: the filing's SEC number (such as 0001628280-25-038900)
 * is the name of a PDF in Vault-Assets/PDFs, or is written somewhere on a page in Filings.
 * How it knows it has asked already: an issue, open or closed, with that number in its title.
 * So closing an issue without making a page means "we don't want this one", and it won't come back.
 *
 *   node .site/automation/watch-sec.mjs            from the top of the repo
 *   DRY_RUN=1 node .site/automation/watch-sec.mjs  only prints what it would open
 */
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const CIK = "1819994" // Rocket Lab's company number at the SEC
/** The SEC asks every automated reader to say who it is and how to reach it. */
const USER_AGENT = "RKLB Wiki (https://rklb.wiki) alerts@rklb.wiki"
/** Only filings from the last so many days. Older gaps are a job for a person, not a flood of issues. */
const WINDOW_DAYS = +(process.env.WINDOW_DAYS ?? 60)
/** At most this many new issues in one run. The rest follow in the next run. */
const MAX_NEW = 10
/** Left out of the archive on purpose: letters between Rocket Lab and the SEC, and drafts. */
const SKIP_FORMS = /^(UPLOAD|CORRESP|DRS|DRS\/A|DRSLTR)$/
const LABELS = { inbox: ["inbox", "An item from a watcher, waiting to be worked on"], kind: ["sec-filing", "A new SEC filing"] }

const vault = path.resolve(process.argv[2] ?? ".")
const dry = !!process.env.DRY_RUN
const repo = process.env.GITHUB_REPOSITORY
const token = process.env.GITHUB_TOKEN
const NUMBER = /\d{10}-\d{2}-\d{6}/g

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function get(url, headers) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers })
      if (res.ok) return res
      throw new Error(`${res.status} ${res.statusText}`)
    } catch (e) {
      if (attempt === 3) throw new Error(`Could not download ${url}: ${e.message}`)
      await sleep(attempt * 5000)
    }
  }
}
const github = (url, init = {}) =>
  fetch(url.startsWith("http") ? url : `https://api.github.com/repos/${repo}${url}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
  })

// ---------- what the archive has ----------
const have = new Set()
let names = []
try {
  // works even when the PDFs themselves were not downloaded (the workflow only fetches the Filings folder)
  names = execFileSync("git", ["-C", vault, "ls-files", "-z", "Vault-Assets/PDFs"], { encoding: "utf8", maxBuffer: 64e6 }).split("\0")
} catch {
  names = fs.existsSync(path.join(vault, "Vault-Assets/PDFs")) ? fs.readdirSync(path.join(vault, "Vault-Assets/PDFs")) : []
}
for (const n of names) for (const m of n.match(NUMBER) ?? []) have.add(m)
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name.endsWith(".md")) for (const m of fs.readFileSync(p, "utf8").match(NUMBER) ?? []) have.add(m)
  }
}
walk(path.join(vault, "Filings"))
if (have.size < 100) throw new Error(`Only ${have.size} SEC numbers found in the vault. Something is wrong with the checkout, so nothing was opened.`)

// ---------- what the SEC has ----------
const data = await (await get(`https://data.sec.gov/submissions/CIK${CIK.padStart(10, "0")}.json`, { "User-Agent": USER_AGENT, "Accept-Encoding": "gzip, deflate" })).json()
const r = data.filings.recent
const since = new Date(Date.now() - WINDOW_DAYS * 864e5).toISOString().slice(0, 10)
const filings = r.accessionNumber
  .map((number, i) => ({ number, form: r.form[i], filed: r.filingDate[i], accepted: r.acceptanceDateTime[i], period: r.reportDate[i], items: r.items[i], doc: r.primaryDocument[i], about: r.primaryDocDescription[i] }))
  .filter((f) => f.filed >= since && !SKIP_FORMS.test(f.form))
const missing = filings.filter((f) => !have.has(f.number)).reverse() // oldest first
console.log(`The SEC lists ${r.accessionNumber.length} filings, ${filings.length} of them since ${since}. The archive has ${filings.length - missing.length} of those.`)
if (!missing.length) {
  console.log("Nothing new.")
  process.exit(0)
}

// ---------- what was asked already ----------
const asked = new Set()
if (repo && token) {
  for (let page = 1; page <= 10; page++) {
    const res = await github(`/issues?labels=${LABELS.kind[0]}&state=all&per_page=100&page=${page}`)
    if (!res.ok) throw new Error(`Could not read the issues: ${res.status} ${await res.text()}`)
    const issues = await res.json()
    for (const issue of issues) for (const m of issue.title.match(NUMBER) ?? []) asked.add(m)
    if (issues.length < 100) break
  }
} else if (!dry) throw new Error("GITHUB_REPOSITORY and GITHUB_TOKEN are needed to open issues. Use DRY_RUN=1 to only print.")
const fresh = missing.filter((f) => !asked.has(f.number))
console.log(`${missing.length} not in the archive, ${missing.length - fresh.length} of them already have an issue.`)

// ---------- open the issues ----------
const folder = (f) => `https://www.sec.gov/Archives/edgar/data/${CIK}/${f.number.replace(/-/g, "")}`
const body = (f) =>
  [
    `The SEC lists a filing that the archive has no page for.`,
    ``,
    `| | |`,
    `| --- | --- |`,
    `| Form | ${f.form} |`,
    `| Filed | ${f.filed} |`,
    `| Accepted by the SEC | ${f.accepted} |`,
    f.period ? `| Period or event date | ${f.period} |` : null,
    f.items ? `| Items | ${f.items} |` : null,
    f.about ? `| Main document | ${f.about} |` : null,
    `| SEC number | ${f.number} |`,
    ``,
    `- The filing and its attachments: ${folder(f)}/${f.number}-index.htm`,
    f.doc ? `- The main document: ${folder(f)}/${f.doc}` : null,
    ``,
    `**What to do:** follow "An SEC filing" in \`.site/automation/ripple-map.md\`. Name the PDF \`${f.number}.pdf\`.`,
    `If the archive should not have this filing, close this issue. The watcher won't open it again.`,
    ``,
    `<sub>Opened by the SEC watcher (\`.site/automation/watch-sec.mjs\`). Everything above is copied from the SEC's list.</sub>`,
  ]
    .filter((l) => l !== null)
    .join("\n")
const title = (f) => `SEC filing: ${f.form}, filed ${f.filed} (${f.number})`

if (!dry) for (const [name, description] of Object.values(LABELS)) await github("/labels", { method: "POST", body: JSON.stringify({ name, description, color: name === "inbox" ? "1d76db" : "5319e7" }) }) // already there: fine

let opened = 0
for (const f of fresh.slice(0, MAX_NEW)) {
  if (dry) {
    console.log(`\nWould open: ${title(f)}\n${body(f)}`)
    continue
  }
  const res = await github("/issues", { method: "POST", body: JSON.stringify({ title: title(f), body: body(f), labels: [LABELS.inbox[0], LABELS.kind[0]] }) })
  if (!res.ok) throw new Error(`Could not open the issue for ${f.number}: ${res.status} ${await res.text()}`)
  console.log(`Opened: ${title(f)}`)
  opened++
  await sleep(1500) // GitHub asks for a pause between new issues
}
if (fresh.length > MAX_NEW) console.log(`${fresh.length - MAX_NEW} more will follow in the next run.`)
console.log(dry ? `Dry run: nothing was opened.` : `${opened} opened.`)
