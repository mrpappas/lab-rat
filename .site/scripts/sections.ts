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
