/**
 * Search. prepare.ts calls `searchFiles` to write three small files, and `searchScript` runs in the reader's browser:
 *   assets/search/pages.json  every page's title, kind and date
 *   assets/search/said.json   the transcripts of interviews and earnings calls, paragraph by paragraph
 *   assets/search/text.json   the text of the other pages
 * Nothing is downloaded until someone opens the search. A result opens its page at the words that were found (?find=).
 */
import { TITLES, addressOf, placeOf } from "./sections"

type Found = { slug: string; title: string; date: string; body: string }

/** The readable words of a note: no tables, code, web addresses or markup. */
function paragraphs(body: string) {
  return body
    .replace(/^```[\s\S]*?^```/gm, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .split("\n")
    .map((l) =>
      l
        .replace(/!\[\[[^\]]*\]\]/g, "")
        .replace(/\[\[([^\]]+)\]\]/g, (_, x: string) => x.replace(/\\\|/g, "|").split("|").pop()!.split("#").pop()!)
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/<[^>]+>/g, "")
        .replace(/https?:\S+/g, "")
        .replace(/\*\*|__|\\(?=[$|*~])|^[\s>#*+-]+|^\d+\.\s|\[![^\]]*\][+-]?/g, "")
        .trim(),
    )
    .filter((l) => l.length > 20 && !l.startsWith("|") && !/^🏠/u.test(l))
}

export function searchFiles(pages: Found[]) {
  const index: [string, string, string, string, string][] = []
  const said: { pages: number[]; lines: [number, string][] } = { pages: [], lines: [] }
  const text: { pages: number[]; lines: [number, string][] } = { pages: [], lines: [] }
  for (const p of pages) {
    const at = addressOf(p.slug)
    const { section, kind } = placeOf(p.slug)
    if (kind === "Home" || kind === "Page") continue
    const n = index.push([at, TITLES[at] ?? p.title, kind, section, p.date]) - 1
    if (kind === "List") continue
    const transcript = kind === "Interview" ? p.body : kind === "Quarterly report" ? (p.body.split(/^## Transcript/m)[1] ?? "") : ""
    const rest = kind === "Interview" ? "" : kind === "Quarterly report" ? p.body.split(/^## Transcript/m)[0] : p.body
    for (const l of paragraphs(transcript)) said.lines.push([n, l])
    for (const l of paragraphs(rest)) text.lines.push([n, l])
  }
  return { "pages.json": index, "said.json": said.lines, "text.json": text.lines }
}

export const searchScript = `(() => {
  const KINDS = { Person: "People", Hardware: "Hardware", Partner: "Partners", "Quarterly report": "Quarterly reports", Launch: "Launches", Mission: "Missions", Contract: "Contracts", Location: "Locations", List: "Lists", Subsidiary: "Subsidiaries", Explainer: "Explainers", Software: "Software", Funding: "Funding", Filing: "SEC filings", News: "News", Interview: "Interviews", "Other company": "Other companies", "Mynaric news": "Mynaric news" }
  const ORDER = Object.keys(KINDS)
  const files = {}
  const get = (name) => (files[name] ??= fetch("/assets/search/" + name + ".json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json() }).catch((e) => { delete files[name]; throw e }))
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
  const plain = (s) => s.toLowerCase().replace(/[\\u2018\\u2019]/g, "'").replace(/[\\u201c\\u201d]/g, '"').normalize("NFD").replace(/[\\u0300-\\u036f]/g, "")
  const day = (d) => (d ? new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }) : "")
  const href = (at) => "/" + encodeURI(at).replace(/[?#]/g, encodeURIComponent)
  let box, turn = 0

  const mark = (s, words) => {
    const bits = words.map((w) => w.replace(/[.*+?^$()|[\\]{}\\\\]/g, "\\\\$&").replace(/['"]/g, "['\\u2018\\u2019\\"\\u201c\\u201d]")).filter(Boolean)
    return bits.length ? esc(s).replace(new RegExp("(" + bits.join("|") + ")", "gi"), "<mark>$1</mark>") : esc(s)
  }
  const row = (p, words, extra = "", find = "") =>
    '<a class="hit" data-no-popover="true" data-section="' + p[3] + '" href="' + href(p[0]) + (find ? "?find=" + encodeURIComponent(find) : "") + '"><b>' + mark(p[1], words) + "</b><em>" + esc([find || p[2] === "List" ? "" : p[2], day(p[4])].filter(Boolean).join(", ")) + "</em>" + extra + "</a>"

  async function search(q, open = "") {
    const now = ++turn
    const out = box.querySelector(".hits")
    q = q.trim()
    if (!q) {
      out.innerHTML = '<p class="try">Try ' + ["Neutron", "BlackSky", "Beck sold", "Q3 2025", "hungry hippo"].map((x) => '<button type="button" data-q="' + x + '">' + x + "</button>").join(" ") + "</p>"
      return
    }
    const ask = plain(q)
    const words = ask.split(/\\s+/)
    let pages
    try { pages = await get("pages") } catch { out.innerHTML = "<p>The search could not load. Check your connection and try again.</p>"; return }
    if (now !== turn) return
    const hits = []
    for (const p of pages) {
      const name = plain(p[1])
      const t = name + (p[2] === "Quarterly report" ? " " + p[1].split(" ").reverse().join(" ").toLowerCase() : "")
      if (!words.every((w) => t.includes(w))) continue
      const tidy = name.replace(/^\\d+\\. /, "")
      hits.push([p, (tidy === ask || t === ask || (p[2] === "Quarterly report" && t.endsWith(" " + ask)) ? 100 : 0) + (tidy.startsWith(ask) ? 20 : 0) + ORDER.length - ORDER.indexOf(p[2])])
    }
    hits.sort((a, b) => b[1] - a[1] || b[0][4].localeCompare(a[0][4]))
    const best = hits[0]?.[1] >= 100 ? hits.shift()[0] : undefined
    const groups = {}
    for (const [p] of hits) (groups[p[2]] ??= []).push(p)
    let html = best ? "<h3>Best match</h3>" + row(best, words) : ""
    for (const k of ORDER) if (groups[k]) {
      const all = groups[k], n = open === k ? 300 : 3
      html += "<h3>" + KINDS[k] + " <small>" + all.length + "</small>" + (all.length > 3 && open !== k ? '<button type="button" data-all="' + k + '">Show all</button>' : "") + "</h3>" + all.slice(0, n).map((p) => row(p, words)).join("")
    }
    const more = q.length > 2
    out.innerHTML = html + (more ? '<div class="said"><p class="try">Looking through the text…</p></div>' : html ? "" : "<p>Keep typing.</p>")
    if (!more) return
    let parts
    try { parts = await Promise.all([get("said"), get("text")]) } catch { out.querySelector(".said").innerHTML = "<p>The transcripts could not load. Check your connection and try again.</p>"; return }
    if (now !== turn) return
    const passages = (lines) => {
      const look = (test) => {
        const by = new Map()
        for (const [n, l] of lines) if (test(plain(l))) { const x = by.get(n); x ? x[1]++ : by.set(n, [l, 1]) }
        return by
      }
      let by = look((l) => l.includes(ask))
      const exact = by.size > 0
      if (!exact && words.length > 1) by = look((l) => words.every((w) => l.includes(w)))
      return [[...by].sort((a, b) => b[1][1] - a[1][1] || pages[b[0]][4].localeCompare(pages[a[0]][4])), exact]
    }
    const section = (id, name, [found, exact]) => {
      if (!found.length) return ""
      const n = open === id ? 300 : 5
      return "<h3>" + name + " <small>" + found.length + "</small>" + (found.length > 5 && open !== id ? '<button type="button" data-all="' + id + '">Show all</button>' : "") + "</h3>" +
        found.slice(0, n).map(([i, [l, times]]) => {
          const at = Math.max(0, plain(l).indexOf(exact ? ask : words[0]) - 70)
          return row(pages[i], words, "<p>" + (at ? "…" : "") + mark(l.slice(at, at + 190), exact ? [ask] : words) + (l.length > at + 190 ? "…" : "") + (times > 1 ? " <i>" + times + " times</i>" : "") + "</p>", exact ? q : l.slice(0, 60))
        }).join("")
    }
    const rest = section("said", "Said in interviews and earnings calls", passages(parts[0])) + section("text", "In the text of other pages", passages(parts[1]))
    out.querySelector(".said").innerHTML = rest || (html ? "" : "<p>Nothing found. Check the spelling, or try one word.</p>")
  }

  function show(q = "") {
    box?.remove()
    box = document.createElement("dialog")
    box.className = "finder"
    box.setAttribute("aria-label", "Search")
    box.innerHTML = '<form method="dialog"><input type="search" placeholder="Search pages and transcripts" aria-label="Search pages and transcripts" autocomplete="off"><button>Close</button></form><div class="hits"></div>'
    document.body.append(box)
    const input = box.querySelector("input")
    let wait
    input.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(() => search(input.value), 150) })
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); box.querySelector(".hit")?.click() } })
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-q], button[data-all]")
      if (b?.dataset.q) { input.value = b.dataset.q; search(input.value); input.focus() }
      else if (b) search(input.value, b.dataset.all)
      else if (e.target === box || e.target.closest(".hit")) box.close()
    })
    box.addEventListener("close", () => { box.remove(); box = undefined })
    box.showModal()
    input.value = q
    input.focus()
    search(q)
    get("pages").catch(() => {})
  }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-search]")) show() })
  document.addEventListener("keydown", (e) => {
    const typing = e.target.closest?.("input, select, textarea, [contenteditable]")
    if ((e.key === "/" && !typing) || (e.key === "k" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); if (!box) show() }
  })
  // a result opens its page at the words that were found
  document.addEventListener("nav", () => {
    const find = new URLSearchParams(location.search).get("find")
    if (!find) return
    const ask = plain(find)
    const spots = [...document.querySelectorAll("article :is(p, li, td, h2, h3, h4, blockquote)")]
    const spot = spots.find((el) => plain(el.textContent).includes(ask) && ![...el.children].some((c) => /^(P|LI|UL|OL|BLOCKQUOTE)$/.test(c.tagName) && plain(c.textContent).includes(ask)))
    if (!spot) return
    for (let d = spot.closest("details"); d; d = d.parentElement.closest("details")) d.open = true
    spot.classList.add("found")
    const go = () => window.scrollTo({ top: spot.getBoundingClientRect().top + window.scrollY - Math.min(260, window.innerHeight / 3), behavior: "instant" })
    go()
    if (document.readyState !== "complete") window.addEventListener("load", go, { once: true })
  })
})()`
