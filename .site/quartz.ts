import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { filterScript } from "./scripts/filings"
import { launchListScript, countdownScript } from "./scripts/launch-lists"
import { listScript } from "./scripts/lists"
import { orgScript } from "./scripts/organization"
import { hardwareScript } from "./scripts/hardware"
import { buildStatusScript } from "./scripts/build-status"
import { locationsScript } from "./scripts/locations"
import { searchScript } from "./scripts/search"
import { trackerScript } from "./scripts/tracker"
import { upgradeScript } from "./scripts/upgrade"

const config = await loadQuartzConfig()

/** The menu on every page, and the mark in "On this page". Without it, the footer still links every list. */
const frameScript = `document.addEventListener("nav", () => {
  const root = document.documentElement
  const buttons = [...document.querySelectorAll("#menu button")]
  const open = document.querySelector(".menu-open")
  const close = () => {
    for (const b of buttons) b.setAttribute("aria-expanded", "false")
    open?.setAttribute("aria-expanded", "false")
    root.classList.remove("menu-is-open")
  }
  close()
  const click = (e) => {
    const b = e.target.closest("#menu button")
    if (b) {
      const was = b.getAttribute("aria-expanded") === "true"
      close()
      return b.setAttribute("aria-expanded", String(!was))
    }
    if (e.target.closest(".menu-open")) {
      const on = root.classList.toggle("menu-is-open")
      return open.setAttribute("aria-expanded", String(on))
    }
    if (e.target.closest(".toc-top a")) e.target.closest("details").open = false
    if (!e.target.closest(".bar") || e.target.closest("a, [data-search]")) close()
  }
  const key = (e) => {
    if (e.key !== "Escape") return
    const on = buttons.find((b) => b.getAttribute("aria-expanded") === "true")
    close()
    on?.focus()
  }
  document.addEventListener("click", click)
  document.addEventListener("keydown", key)
  // on a phone, show the tab you are on
  const tab = document.querySelector(".tabs [aria-current]")
  if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - (tab.parentElement.clientWidth - tab.offsetWidth) / 2
  const links = [...document.querySelectorAll(".toc-side a")]
  const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))))
  const mark = () => {
    let on = 0
    heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < 140) on = i })
    links.forEach((a, i) => a.classList.toggle("here", i === on))
  }
  if (links.length) { mark(); window.addEventListener("scroll", mark, { passive: true }) }
  window.addCleanup(() => {
    document.removeEventListener("click", click)
    document.removeEventListener("keydown", key)
    window.removeEventListener("scroll", mark)
  })
})`

const script = `document.addEventListener("nav", () => {
  // Home page: pick a year, hover or tab to a patch to read about that flight.
  const hero = document.querySelector(".hero")
  if (hero) {
    const line = (tag, text) => Object.assign(document.createElement(tag), { textContent: text })
    const buttons = [...hero.querySelectorAll(".years button")]
    for (const b of buttons)
      b.addEventListener("click", () => {
        for (const x of buttons) x.setAttribute("aria-pressed", String(x === b))
        for (const f of hero.querySelectorAll(".fleet")) f.hidden = f.dataset.year !== b.dataset.year
        // On a short screen the patches can sit below the chart's screen: bring the chart to the top, with the patches under it.
        const patches = hero.querySelector('.fleet:not([hidden]) .patches')
        if (patches && patches.getBoundingClientRect().top > innerHeight - 140)
          hero.querySelector(".years").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
      })
    for (const fleet of hero.querySelectorAll(".fleet")) {
      const out = fleet.querySelector(".readout")
      const show = (e) => {
        const t = e.target.closest(".tile")
        if (!t) return
        out.replaceChildren(line("b", t.dataset.name), line("span", t.dataset.meta), line("span", t.dataset.customer))
        if (t.dataset.lost) out.append(line("em", "Launch failed"))
      }
      fleet.addEventListener("mouseover", show)
      fleet.addEventListener("focusin", show)
    }
  }
  // Posts from X: hand them to X's own widget. Until it loads (or if it is blocked) the linked card stays.
  const posts = document.querySelectorAll("blockquote.twitter")
  if (posts.length && !window.noXWidgets) {
    const theme = document.documentElement.getAttribute("saved-theme") === "light" ? "light" : "dark"
    for (const p of posts) { p.classList.add("twitter-tweet"); p.dataset.theme = theme; p.dataset.dnt = "true" }
    if (window.twttr?.widgets) window.twttr.widgets.load(document.querySelector("article"))
    else if (!document.getElementById("x-widgets"))
      document.head.append(Object.assign(document.createElement("script"), { id: "x-widgets", async: true, src: "https://platform.twitter.com/widgets.js" }))
  }
})`

config.plugins.transformers.push({
  name: "WikiExtras",
  externalResources: () => ({ js: [{ loadTime: "afterDOMReady", contentType: "inline", script: frameScript }, { loadTime: "afterDOMReady", contentType: "inline", script }, { loadTime: "afterDOMReady", contentType: "inline", script: filterScript }, { loadTime: "afterDOMReady", contentType: "inline", script: orgScript }, { loadTime: "afterDOMReady", contentType: "inline", script: hardwareScript }, { loadTime: "afterDOMReady", contentType: "inline", script: buildStatusScript }, { loadTime: "afterDOMReady", contentType: "inline", script: locationsScript }, { loadTime: "afterDOMReady", contentType: "inline", script: launchListScript }, { loadTime: "afterDOMReady", contentType: "inline", script: countdownScript }, { loadTime: "afterDOMReady", contentType: "inline", script: listScript }, { loadTime: "afterDOMReady", contentType: "inline", script: searchScript }, { loadTime: "afterDOMReady", contentType: "inline", script: trackerScript }, { loadTime: "afterDOMReady", contentType: "inline", script: upgradeScript }] }),
})

export default config
export const layout = await loadQuartzLayout()
