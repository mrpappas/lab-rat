/**
 * The map of the website: which section every page belongs to, and which list is above it.
 * The menu, the tabs, the breadcrumbs, the colors and the search all read it, so a new kind of page is added here once.
 * The rules are written out in CLAUDE.md under "Navigation and colors".
 */
export type Section = "home" | "launches" | "missions" | "hardware" | "company" | "investors" | "interviews" | "news"
export type Place = {
  section: Section
  /** the list this page belongs to. Lists that are in the menu have none. */
  up?: string
  /** what the page is, in words a visitor knows */
  kind: string
}

const RULES: [RegExp, Section, string | undefined, string][] = [
  [/^launch\/launches\/./, "launches", "launches", "Launch"],
  [/^launch\/launches-|^launch\/upcoming-launches$|^launches$/, "launches", undefined, "List"],
  [/^launch\/./, "company", "resources", "Explainer"], // Orbits, NASA risk classes
  [/^satellite-tracker$/, "missions", undefined, "List"], // the live globe: Iridium, and what Rocket Lab has launched
  [/^missions\/(?!index$)./, "missions", "missions/", "Mission"],
  [/^missions(\/|$)/, "missions", undefined, "List"],
  [/^hardware\/launch-vehicles\/neutron-build-status$/, "hardware", "hardware/launch-vehicles/neutron", "Build status"], // under Neutron, not beside it
  [/^hardware\/launch-vehicles\/electron-upgrade-simulator$/, "hardware", "hardware/launch-vehicles/electron", "Simulator"], // under Electron: a what-if model of our own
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
  [/^contracts\/(?!index$)./, "company", "contracts/", "Contract"],
  [/^contracts(\/|$)/, "company", undefined, "List"],
  [/^locations\/(?!index$)./, "company", "locations/", "Location"],
  [/^locations(\/|$)/, "company", undefined, "List"],
  [/^board-of-directors$/, "company", "people", "List"],
  [/^(rocket-lab|people|partners|acquisitions|patents|resources)$/, "company", undefined, "List"],
  [/^filings\/filing-definitions$/, "investors", "sec-filings-(all)", "Explainer"],
  [/^filings\/\d+\/form-(4|144)\//, "investors", "insider-sales", "Filing"],
  [/^filings(\/|$)/, "investors", "sec-filings-(all)", "Filing"],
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
      ["launch/upcoming-launches", "Upcoming", "Announced, not flown yet"],
      ["launch/launches-by-year", "By year", "Each year against the last"],
      ["launch/launches-by-quarter", "By quarter", "How the pace has changed"],
      ["launch/launches-trailing", "Last 12 months", "A running total"],
    ],
  },
  missions: {
    name: "Missions",
    href: "missions/",
    lists: [
      ["missions/", "All missions", "Spacecraft, programs and proposals"],
      ["satellite-tracker", "Satellite tracker", "Where the satellites are right now"],
    ],
  },
  hardware: {
    name: "Hardware",
    href: "hardware/",
    lists: [
      ["hardware/", "All hardware", "Everything Rocket Lab builds"],
      ["hardware/launch-vehicles/electron", "Electron", "The rocket flying today"],
      ["hardware/launch-vehicles/haste", "HASTE", "Electron for hypersonic tests"],
      ["hardware/launch-vehicles/neutron", "Neutron", "Medium-lift vehicle in development"],
      ["hardware/#spacecraft", "Spacecraft", "Photon, Pioneer, Explorer and more"],
      ["hardware/#propulsion", "Engines", "Rutherford, Curie and Archimedes"],
      ["hardware/#payloads", "Payloads", "Sensors for spotting and tracking"],
      ["hardware/#satellite-parts", "Satellite parts", "Radios, wheels, star trackers and solar"],
      ["hardware/#software", "Software", "Flight and ground software"],
    ],
  },
  company: {
    name: "Company",
    href: "rocket-lab",
    lists: [
      ["rocket-lab", "Overview", "What it builds, launches and operates"],
      ["people", "People", "Executives, board and founders"],
      ["partners", "Partners", "Customers, agencies and suppliers"],
      ["contracts/", "Contracts", "Launch deals, programs and awards"],
      ["acquisitions", "Acquisitions", "Companies Rocket Lab has bought"],
      ["patents", "Patents", "Inventions the group owns"],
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
      ["financial/capital-raises/", "Capital raises", "Share sales, loans and early funding"],
    ],
  },
  interviews: { name: "Interviews", href: "interviews/", lists: [] },
  news: { name: "News", href: "news/", lists: [] },
}

/** Lists that are in the menu and the footer but are not a tab. Their pages have breadcrumbs instead. None at the moment. */
export const NOT_TABS = new Set<string>()

/** A release title as the lists show it: "MISSION SUCCESS: Rocket Lab ..." reads as "Mission success: Rocket Lab ...", so a launch release doesn't shout.
 *  The release's own page keeps the original title. */
export const listTitle = (s: string) => s.replace(/^mission success\b/i, "Mission success")

/** Titles for lists whose note has another name in the vault. */
export const TITLES: Record<string, string> = {
  "rocket-lab": "Rocket Lab",
  "earnings-calls": "Quarterly reports",
  "sec-filings-(all)": "SEC filings",
  "insider-sales": "Insider sales",
  "board-of-directors": "Board of directors",
  "contracts/": "Contracts",
  "financial/quarterly-reports/investor-presentations": "Investor presentations",
  "financial/": "Investors",
  "financial/capital-raises/": "Capital raises",
  resources: "Explainers",
  "satellite-tracker": "Satellite tracker",
  "launch/launches-by-year": "Launches by year",
  "launch/launches-by-quarter": "Launches by quarter",
  "launch/launches-trailing": "Launches in the last 12 months",
  "launch/upcoming-launches": "Upcoming launches",
  "filings/filing-definitions": "SEC filing types",
}

/** "missions/index" -> "missions/" */
export const addressOf = (slug: string) => slug.toLowerCase().replace(/(^|\/)index$/, "$1")
const listName = (address: string) => {
  for (const m of Object.values(MENU)) for (const [to, name] of m.lists) if (to === address) return name === "All launches" || name === "All hardware" || name === "All missions" ? m.name : name
  return TITLES[address] ?? ({ "interviews/": "Interviews", "missions/": "Missions", "news/": "News", "misc/mynaric-news-archive/": "Mynaric news archive" } as Record<string, string>)[address] ?? ""
}

/** The links above a page's title, from the top down. Lists in the menu need none, because their tab is marked. */
export function trail(slug: string): [string, string][] {
  const at = addressOf(slug)
  const { section, up } = placeOf(slug)
  if (section === "home") return []
  const m = MENU[section]
  if (m.href === at || m.lists.some(([to]) => to === at && !NOT_TABS.has(to))) return []
  const steps: [string, string][] = [["", "Home"], [m.href, m.name]]
  if (up && up !== m.href) steps.push([up, listName(up)])
  return steps
}

/**
 * Addresses that used to show a bare list of files, and the page on the same topic they lead to now.
 * `folder` is the address of a folder without a page of its own, such as "filings/2025/form-4".
 */
export function forwardOf(folder: string): string {
  const s = folder.toLowerCase().replace(/\/$/, "")
  const [top, second, third] = s.split("/")
  if (top === "filings") return `${/^form-(4|144)$/.test(third ?? "") ? "insider-sales" : "sec-filings-(all)"}${second ? `?year=${second}` : ""}`
  if (top === "hardware") return `hardware/#${second === "launch-vehicles" ? "rockets" : second}`
  if (top === "software") return "hardware/#software"
  if (top === "launch") return "launches"
  if (s === "organization") return "rocket-lab"
  if (s === "misc" || s === "misc/reports") return "resources"
  if (s === "financial/quarterly-reports") return "earnings-calls"
  return placeOf(s + "/x").up ?? ""
}
/** Tags worth a page of their own already have one. Every other tag is only used on press releases, so it leads to News. */
export const TAGS: Record<string, string> = {
  electron: "hardware/launch-vehicles/electron", haste: "hardware/launch-vehicles/haste", neutron: "hardware/launch-vehicles/neutron", photon: "hardware/spacecraft/photon",
  rutherford: "hardware/propulsion/rutherford", curie: "hardware/propulsion/curie", archimedes: "hardware/propulsion/archimedes", roi: "hardware/recovery/return-on-investment", geost: "organization/subsidiaries/geost",
  launch: "launches", acquisition: "acquisitions", earnings: "earnings-calls", "board-member": "people", contract: "news/?kind=contract", contracts: "contracts/", solar: "hardware/#solar-solutions", "space-software": "hardware/#software",
  "capital-raise": "financial/capital-raises/", insidersales: "insider-sales", form3: "sec-filings-(all)", form4: "insider-sales", form144: "insider-sales", secfiling: "sec-filings-(all)", annualreport: "sec-filings-(all)",
} // prettier-ignore
/** Notes that are lists in the vault but not pages on the website: the page that does the same job. */
export const REPLACED: [RegExp, (year: string) => string][] = [
  [/^Subsidiaries\.md$/, () => "acquisitions"],
  [/^SEC Filings \((\d{4})\)\.md$/, (year) => `sec-filings-(all)?year=${year}`],
]
