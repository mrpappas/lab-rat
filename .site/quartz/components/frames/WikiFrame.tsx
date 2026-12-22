import { Element, ElementContent, Root } from "hast"
import { toHtml } from "hast-util-to-html"
import { MENU, NOT_TABS, TITLES, addressOf, placeOf, trail } from "../../../scripts/sections"
import { PageFrame, PageFrameProps } from "./types"

/**
 * The frame around every page: top menu, the tabs of the section, title band, breadcrumbs, previous and next,
 * "On this page" and the footer. The rules are in CLAUDE.md under "Navigation and colors".
 *
 * The page generators (scripts/launches.ts, filings.ts and others) write a page's subtitle as `.flown-by` or `.filed-by`,
 * and its neighbours as `.quarter-nav`. Both are lifted out of the text here and put in their place in the frame.
 */
const url = (address: string) => "/" + encodeURI(address)

/** The form's name in large letters on the title band of an SEC filing: "is-f4" -> "Form 4". */
const FORMS: Record<string, string> = {
  f3: "Form 3", f4: "Form 4", f144: "Form 144", c425: "Form 425", f25: "Form 25", d13: "13D", g13: "13G", k8: "8-K", k10: "10-K", q10: "10-Q", late: "12b-25", ars: "ARS",
  b3: "424B3", b5: "424B5", s1: "S-1", s3: "S-3", s4: "S-4", s8: "S-8", effect: "Effect", a14: "14A", sd: "SD", a8: "8-A",
}
/** [what one is called, what the list above it is called] on the previous and next bar */
const SERIES: Record<string, [string, string]> = {
  Launch: ["launch", "All launches"],
  Filing: ["filing", "All filings"],
  "Quarterly report": ["quarter", "All quarters"],
  Interview: ["interview", "All interviews"],
  News: ["release", "All news"],
}

const classes = (el: Element) => ([] as unknown[]).concat(el.properties?.className ?? el.properties?.class ?? []).join(" ").split(/\s+/)
function take(root: Root | Element, names: string[]): Element | undefined {
  for (const [i, child] of root.children.entries()) {
    if (child.type !== "element") continue
    if (classes(child).some((c) => names.includes(c))) {
      root.children.splice(i, 1)
      return child
    }
    const found = take(child, names)
    if (found) return found
  }
}
const all = (node: Root | Element, test: (el: Element) => boolean, out: Element[] = []) => {
  for (const child of node.children) if (child.type === "element" && !classes(child).includes("transclude")) (test(child) && out.push(child), all(child, test, out))
  return out
}
const toString = (node: Root | Element): string => node.children.map((c) => (c.type === "text" ? c.value : c.type === "element" ? toString(c) : "")).join("").trim()
const html = (nodes: ElementContent[]) => ({ __html: toHtml(nodes) })
const longDay = (d: unknown) => {
  const t = new Date(String(d).slice(0, 10) + "T00:00:00Z")
  return isNaN(+t) ? "" : t.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
}

const Arrow = () => (
  <svg viewBox="0 0 12 8" aria-hidden="true">
    <path d="m1 1.5 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" />
  </svg>
)

const Bar = ({ section, tools }: { section: string; tools: preact.ComponentChildren }) => (
  <header class="bar">
    <div class="w">
      <a class="logo" href="/" data-no-popover="true">RKLB Wiki</a>
      <nav id="menu" aria-label="Sections">
        {Object.entries(MENU).map(([key, m]) => (
          <div class={`menu-${key}`} data-on={key === section ? "true" : undefined}>
            <a class={m.lists.length ? "narrow-only" : ""} href={url(m.href)} aria-current={key === section ? "true" : undefined} data-no-popover="true">{m.name}</a>
            {m.lists.length > 0 && <button type="button" class="wide-only" aria-expanded="false" aria-controls={`menu-${key}`}>{m.name}<Arrow /></button>}
            {m.lists.length > 0 && (
              <ul id={`menu-${key}`}>
                {m.lists.map(([to, name, what]) => (
                  <li><a href={url(to)} data-no-popover="true">{name}<span>{what}</span></a></li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </nav>
      {tools}
      <button type="button" class="menu-open" aria-expanded="false" aria-controls="menu">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" fill="none" stroke="currentColor" stroke-width="2.2" /></svg>Menu
      </button>
    </div>
  </header>
)

const Foot = () => (
  <footer class="foot">
    <div class="w">
      <div class="all-lists">
        {Object.entries(MENU).map(([key, m]) => (
          <div>
            <b>{m.name}</b>
            {(m.lists.length ? m.lists : [[m.href, `All ${m.name.toLowerCase()}`]]).map(([to, name]) => <a href={url(to)} data-no-popover="true">{name}</a>)}
            {key === "news" && <a href={url("misc/mynaric-news-archive/")} data-no-popover="true">Mynaric news archive</a>}
          </div>
        ))}
      </div>
      <div class="about">
        <a href="https://github.com/mrpappas/lab-rat">GitHub</a>
        <a href="https://docs.google.com/forms/d/e/1FAIpQLSc8_RGjO3WIBK9duFOTnrdnfTLYURA4qqhYs0ZCXeHtYCoLlg/viewform">Suggest a change</a>
        <a href="https://x.com/SpaceGhost_42">SpaceGhost on X</a>
        <a href="https://quartz.jzhao.xyz/">Built with Quartz</a>
        <p>An independent archive. Not run by Rocket Lab, and not investing advice.</p>
      </div>
    </div>
  </footer>
)

export const WikiFrame: PageFrame = {
  name: "wiki",
  render({ componentData, pageBody: Content, left }: PageFrameProps) {
    const { fileData, tree } = componentData
    const slug = fileData.slug!
    const at = addressOf(slug)
    const missing = slug === "404"
    const place = placeOf(slug)
    const section = missing ? "home" : place.section
    const lists = section === "home" ? [] : MENU[section].lists
    const root = tree as Root
    const own = ([] as unknown[]).concat((fileData.frontmatter?.cssclasses as unknown) ?? []).map(String)

    // the parts of the page that belong in the frame
    const by = take(root, ["flown-by", "filed-by"])
    const emblem = by && take(by, ["emblem"])
    const near = take(root, ["quarter-nav"])
    const links = near ? all(near, (el) => el.tagName === "a") : []
    const before = links.find((a) => toString(a).startsWith("←"))
    const after = links.find((a) => toString(a).endsWith("→"))
    const series = SERIES[place.kind]
    const heads = all(root, (el) => /^h[23]$/.test(el.tagName) && !!el.properties?.id)
    const tops = heads.filter((h) => h.tagName === "h2")
    const toc = tops.length >= 3 ? tops : heads
    const isList = ["List", "Home", "Page"].includes(place.kind) || at.endsWith("/")
    const showToc = !isList && toc.length >= 3

    const title = TITLES[at] ?? (missing ? "This page doesn’t exist" : String(fileData.frontmatter?.title ?? ""))
    const form = own.includes("filing") ? FORMS[own.find((c) => c.startsWith("is-"))?.slice(3) ?? ""] : undefined
    const dated = !by && series && !own.includes("undated") ? longDay(fileData.frontmatter?.date) : ""
    const here = lists.some(([to]) => to === at) ? at : place.up
    const tabs = here && NOT_TABS.has(here) ? [] : lists.filter(([to]) => !NOT_TABS.has(to))
    // on the lists themselves the tabs are under the title, where they are easier to see
    const under = tabs.some(([to]) => to === at)
    const Tabs = () => <>{tabs.map(([to, label]) => <a href={url(to)} aria-current={to === here ? "page" : undefined} data-no-popover="true">{label}</a>)}</>
    const name = (a: Element) => toString(a).replace(/^←\s*|\s*→$/g, "")

    const Near = ({ end }: { end?: boolean }) =>
      near && series ? (
        <nav class={end ? "near end" : "near"} aria-label={end ? "Previous and next, again" : "Previous and next"}>
          {before ? <a class="internal" href={String(before.properties.href)}><span>← {name(before)}</span></a> : <p>First {series[0]}</p>}
          <a class="up" href={url(place.up!)} data-no-popover="true">{place.up === "insider-sales" ? "All insider filings" : series[1]}</a>
          {after ? <a class="internal" href={String(after.properties.href)}><span>{name(after)} →</span></a> : <p>{own.includes("pending") ? "Nothing later yet" : `Latest ${series[0]}`}</p>}
        </nav>
      ) : null
    // a transcript topic such as "Neutron Update (12:34)": the time becomes a small label, so the names are easier to scan
    const Toc = () => (
      <>
        {toc.map((h) => {
          const [, name, time] = toString(h).match(/^(.*?)\s*\((\d{1,2}(?::\d\d){1,2})\)$/) ?? [, toString(h), ""]
          return <a class={h.tagName} href={`#${h.properties.id}`} data-no-popover="true">{name}{time && <small>{time}</small>}</a>
        })}
      </>
    )
    const tocClass = toc.length > 8 ? " many" : ""

    return (
      <>
        <Bar section={section} tools={<div class="tools"><button type="button" class="find" data-search aria-label="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15.5 15.5 5 5M10.5 17a6.500 6.500 0 1 1 0-13 6.500 6.500 0 0 1 0 13z" fill="none" stroke="currentColor" stroke-width="2.2" /></svg><span>Search</span><kbd>/</kbd></button>{left.map((C) => <C {...componentData} />)}</div>} />
        {tabs.length > 0 && !under && (
          <nav class="tabs" aria-label={`In ${MENU[section as keyof typeof MENU].name}`}>
            <div class="w"><Tabs /></div>
          </nav>
        )}
        {at !== "" && (
          <div class={`band popover-hint${title.length > 60 ? " long" : ""}`}>
            <div class="w">
              <div>
                {!missing && trail(slug).length > 0 && (
                  <nav class="crumbs" aria-label="Where this page is">
                    {trail(slug).map(([to, label], i) => <>{i > 0 && <i aria-hidden="true">/</i>}<a href={url(to)} data-no-popover="true">{label}</a></>)}
                  </nav>
                )}
                <h1>{title}</h1>
                {by && <div class="by" dangerouslySetInnerHTML={html(by.children)} />}
                {dated && <p class="by">{place.kind === "Quarterly report" ? "Reported " : ""}{dated}</p>}
              </div>
              {emblem && <div class="emblem" dangerouslySetInnerHTML={html(emblem.children)} />}
              {form && <p class="form" aria-hidden="true">{form.startsWith("Form ") ? <><small>Form</small> {form.slice(5)}</> : form}</p>}
            </div>
          </div>
        )}
        <main class="w">
          {under && <nav class={`page-tabs${tabs.length > 4 ? " many" : ""}`} aria-label={`In ${MENU[section as keyof typeof MENU].name}`}><Tabs /></nav>}
          <Near />
          <div class={showToc ? "with-toc" : ""}>
            <div class="center">
              {showToc && <details class={"toc-top" + tocClass}><summary>On this page</summary><Toc /></details>}
              <Content {...componentData} />
              <Near end />
            </div>
            {showToc && <nav class={"toc-side" + tocClass} aria-label="On this page"><b>On this page</b><Toc /></nav>}
          </div>
        </main>
        <Foot />
      </>
    )
  },
}
