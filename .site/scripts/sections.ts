/**
 * The map of the website: which section every page belongs to, and which list is above it.
 * The menu, the tabs, the breadcrumbs, the colors and the search all read it, so a new kind of page is added here once.
 * The rules are written out in CLAUDE.md under "Navigation and colors".
 */
export type Section = "home" | "launches" | "hardware" | "company" | "investors" | "interviews" | "news"
export type Place = {
  section: Section
  /** the list this page belongs to. Lists that are in the menu have none. */
  up?: string
  /** what the page is, in words a visitor knows */
  kind: string
}

const RULES: [RegExp, Section, string | undefined, string][] = [
  [/^launch\/launches\/./, "launches", "launches", "Launch"],
  [/^launch\/launches-|^launches$/, "launches", undefined, "List"],
  [/^launch\/./, "company", "resources", "Explainer"], // Orbits, NASA risk classes
  [/^missions\/(?!index$)./, "launches", "missions/", "Mission"],
  [/^missions(\/|$)/, "launches", undefined, "List"],
  [/^hardware\/[^/]+\/./, "hardware", "hardware/", "Hardware"],
  [/^hardware\/(?!index$)[^/]+$/, "company", "resources", "Explainer"],
  [/^hardware(\/|$)/, "hardware", undefined, "List"],
  [/^software(\/|$)/, "hardware", "hardware/", "Software"],
  [/^interviews\/(?!index$)./, "interviews", "interviews/", "Interview"],
  [/^interviews(\/|$)/, "interviews", undefined, "List"],
  [/^news\/(?!index$)./, "news", "news/", "News"],
  [/^news(\/|$)/, "news", undefined, "List"],
  [/^misc\/mynaric-news-archive\/(?!index$)./, "news", "misc/mynaric-news-archive/", "Mynaric news"],
  [/^misc\/mynaric/, "news", "news/", "List"],
  [/^misc\/reports/, "company", "resources", "Explainer"],
  [/^misc(\/|$)/, "company", "partners", "Other company"],
  [/^organization\/people(\/|$)/, "company", "people", "Person"],
  [/^organization\/partners(\/|$)/, "company", "partners", "Partner"],
  [/^organization\/subsidiaries(\/|$)/, "company", "acquisitions", "Subsidiary"],
  [/^organization(\/|$)/, "company", "partners", "Other company"],
  [/^contracts--and--vehicles\/(?!index$)./, "company", "contracts--and--vehicles/", "Contract"],
  [/^contracts--and--vehicles(\/|$)/, "company", undefined, "List"],
  [/^locations\/(?!index$)./, "company", "locations/", "Location"],
  [/^locations(\/|$)/, "company", undefined, "List"],
  [/^board-of-directors$/, "company", "people", "List"],
  [/^subsidiaries$/, "company", "acquisitions", "List"],
  [/^(rocket-lab|people|partners|acquisitions|resources)$/, "company", undefined, "List"],
  [/^filings\/filing-definitions$/, "investors", "sec-filings-(all)", "Explainer"],
  [/^filings\/\d+\/form-(3|4|144)\//, "investors", "insider-sales", "Filing"],
  [/^filings(\/|$)/, "investors", "sec-filings-(all)", "Filing"],
  [/^sec-filings-\(\d/, "investors", "sec-filings-(all)", "List"],
  [/^financial\/quarterly-reports\/\d/, "investors", "earnings-calls", "Quarterly report"],
  [/^financial\/quarterly-reports\/investor-presentations$/, "investors", undefined, "List"],
  [/^financial\/(capital-raises|pre-ipo-investors|institutional-investors)\/(?!index$)./, "investors", "financial/capital-raises/", "Funding"],
  [/^(financial(\/|$)|earnings-calls$|insider-sales$|sec-filings)/, "investors", undefined, "List"],
]

export function placeOf(slug: string): Place {
  const s = slug.toLowerCase()
  if (s === "index" || s === "") return { section: "home", kind: "Home" }
  const rule = RULES.find(([test]) => test.test(s))
  return rule ? { section: rule[1], up: rule[2], kind: rule[3] } : { section: "home", kind: "Page" }
}

/** The menu: each section, where its name leads, and its lists as [address, name, what's in it]. */
export const MENU: Record<Exclude<Section, "home">, { name: string; href: string; lists: [string, string, string][] }> = {
  launches: {
    name: "Launches",
    href: "launches",
    lists: [
      ["launches", "All launches", "Every flight, with filters"],
      ["launch/launches-by-year", "By year", "Each year against the last"],
      ["launch/launches-by-quarter", "By quarter", "How the pace has changed"],
      ["launch/launches-trailing", "Last 12 months", "A running total"],
      ["missions/", "Missions", "Spacecraft programs, such as ESCAPADE"],
    ],
  },
  hardware: {
    name: "Hardware",
    href: "hardware/",
    lists: [
      ["hardware/", "All hardware", "Everything Rocket Lab builds"],
      ["hardware/launch-vehicles/electron", "Electron", "The rocket flying today"],
      ["hardware/launch-vehicles/haste", "HASTE", "Electron for hypersonic tests"],
      ["hardware/launch-vehicles/neutron", "Neutron", "The larger rocket in development"],
      ["hardware/#spacecraft", "Spacecraft", "Photon, Pioneer, Explorer and more"],
      ["hardware/#propulsion", "Engines", "Rutherford, Curie and Archimedes"],
      ["hardware/#payloads", "Satellite parts", "Sensors, radios, wheels and solar"],
      ["hardware/#software", "Software", "Flight and ground software"],
    ],
  },
  company: {
    name: "Company",
    href: "rocket-lab",
    lists: [
      ["rocket-lab", "What is Rocket Lab?", "Start here if you are new"],
      ["people", "People", "Executives, board and founders"],
      ["partners", "Partners", "Customers, agencies and suppliers"],
      ["contracts--and--vehicles/", "Contracts", "Government programs it can bid on"],
      ["acquisitions", "Acquisitions", "Companies Rocket Lab has bought"],
      ["locations/", "Locations", "Launch sites and factories"],
      ["resources", "Explainers", "Orbits, risk classes and reading"],
    ],
  },
  investors: {
    name: "Investors",
    href: "financial/",
    lists: [
      ["financial/", "Overview", "The latest of everything below"],
      ["earnings-calls", "Quarterly reports", "Results, charts and call transcripts"],
      ["sec-filings-(all)", "SEC filings", "Every document since 2020"],
      ["insider-sales", "Insider sales", "Who sold, how much and when"],
      ["financial/quarterly-reports/investor-presentations", "Presentations", "Slides by quarter"],
      ["financial/capital-raises/", "Funding", "Early investors and share sales"],
    ],
  },
  interviews: { name: "Interviews", href: "interviews/", lists: [] },
  news: { name: "News", href: "news/", lists: [] },
}

/** Titles for lists whose note has another name in the vault. */
export const TITLES: Record<string, string> = {
  "rocket-lab": "What is Rocket Lab?",
  "earnings-calls": "Quarterly reports",
  "sec-filings-(all)": "SEC filings",
  "insider-sales": "Insider sales",
  "board-of-directors": "Board of directors",
  "contracts--and--vehicles/": "Contracts",
  "financial/quarterly-reports/investor-presentations": "Investor presentations",
  "financial/": "Investors",
  "financial/capital-raises/": "Funding and early investors",
  resources: "Explainers",
  "launch/launches-by-year": "Launches by year",
  "launch/launches-by-quarter": "Launches by quarter",
  "launch/launches-trailing": "Launches in any 12 months",
  "filings/filing-definitions": "SEC filing types",
}

/** "missions/index" -> "missions/" */
export const addressOf = (slug: string) => slug.toLowerCase().replace(/(^|\/)index$/, "$1")
const listName = (address: string) => {
  for (const m of Object.values(MENU)) for (const [to, name] of m.lists) if (to === address) return name === "All launches" || name === "All hardware" ? m.name : name
  return TITLES[address] ?? ({ "interviews/": "Interviews", "news/": "News", "misc/mynaric-news-archive/": "Mynaric news archive" } as Record<string, string>)[address] ?? ""
}

/** The links above a page's title, from the top down. Lists in the menu need none, because their tab is marked. */
export function trail(slug: string): [string, string][] {
  const at = addressOf(slug)
  const { section, up } = placeOf(slug)
  if (section === "home") return []
  const m = MENU[section]
  if (m.href === at || m.lists.some(([to]) => to === at)) return []
  const steps: [string, string][] = [["", "Home"], [m.href, m.name]]
  if (up && up !== m.href) steps.push([up, listName(up)])
  return steps
}
