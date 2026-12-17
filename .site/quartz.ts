import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { filterScript } from "./scripts/filings"
import { launchListScript } from "./scripts/launch-lists"
import { orgScript } from "./scripts/organization"

const config = await loadQuartzConfig()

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
  externalResources: () => ({ js: [{ loadTime: "afterDOMReady", contentType: "inline", script }, { loadTime: "afterDOMReady", contentType: "inline", script: filterScript }, { loadTime: "afterDOMReady", contentType: "inline", script: orgScript }, { loadTime: "afterDOMReady", contentType: "inline", script: launchListScript }] }),
})

export default config
export const layout = await loadQuartzLayout()
