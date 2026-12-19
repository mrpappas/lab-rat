/**
 * What the watchers share: who they say they are, downloading with a few tries, and opening issues.
 * Plain Node, nothing to install.
 */
export const USER_AGENT = "RKLB Wiki (https://rklb.wiki) alerts@rklb.wiki"
export const dry = !!process.env.DRY_RUN
const repo = process.env.GITHUB_REPOSITORY
const token = process.env.GITHUB_TOKEN
const INBOX = ["inbox", "An item from a watcher, waiting to be worked on", "1d76db"]

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Downloads an address, trying three times. `quietOn` lists answers (such as 429, "too many requests") that are returned instead of failing. */
export async function get(url, headers = {}, quietOn = []) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, ...headers } })
      if (res.ok || quietOn.includes(res.status)) return res
      throw new Error(`${res.status} ${res.statusText}`)
    } catch (e) {
      if (attempt === 3) throw new Error(`Could not download ${url}: ${e.message}`)
      await sleep(attempt * 5000)
    }
  }
}

const github = (url, init = {}) =>
  fetch(`https://api.github.com/repos/${repo}${url}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
  })

/** The titles of every issue, open or closed, that has this label. A watcher looks in them for what it asked before. */
export async function askedBefore(label) {
  if (!repo || !token) {
    if (dry) return []
    throw new Error("GITHUB_REPOSITORY and GITHUB_TOKEN are needed to open issues. Use DRY_RUN=1 to only print.")
  }
  const titles = []
  for (let page = 1; page <= 10; page++) {
    const res = await github(`/issues?labels=${encodeURIComponent(label)}&state=all&per_page=100&page=${page}`)
    if (!res.ok) throw new Error(`Could not read the issues: ${res.status} ${await res.text()}`)
    const issues = await res.json()
    titles.push(...issues.map((i) => i.title))
    if (issues.length < 100) break
  }
  return titles
}

/**
 * Opens the issues, or only prints them in a dry run. Every issue gets the label "inbox" and the labels given.
 * `labels` is a list of [name, description, color]. At most `max` are opened in one run; the rest follow next time.
 */
export async function openIssues(items, labels, max = 10) {
  const all = [INBOX, ...labels]
  if (!dry && items.length) for (const [name, description, color] of all) await github("/labels", { method: "POST", body: JSON.stringify({ name, description, color }) }) // already there: fine
  let opened = 0
  for (const { title, body } of items.slice(0, max)) {
    if (dry) {
      console.log(`\nWould open: ${title}\n${body}`)
      continue
    }
    const res = await github("/issues", { method: "POST", body: JSON.stringify({ title, body, labels: all.map((l) => l[0]) }) })
    if (!res.ok) throw new Error(`Could not open the issue "${title}": ${res.status} ${await res.text()}`)
    console.log(`Opened: ${title}`)
    opened++
    await sleep(1500) // GitHub asks for a pause between new issues
  }
  if (items.length > max) console.log(`${items.length - max} more will follow in the next run.`)
  console.log(dry ? "Dry run: nothing was opened." : `${opened} opened.`)
}
