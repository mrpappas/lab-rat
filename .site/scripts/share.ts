/**
 * The Share button, and the shares of every page that is not a filing or a launch: quarterly reports, missions, contracts,
 * the flight record on the Electron page, the Neutron build status and the chart on Launches by year.
 *
 * Every share has the same three parts, whatever the page:
 * - a picture (scripts/share-card.ts), which is also the picture in the page's link preview (`socialImage`, read by Head.tsx)
 * - a short link on the site's own domain (scripts/short-links.ts)
 * - the Share button, whose menu runs in the reader's browser (`.share-btn` in filterScript, scripts/filings.ts)
 * Filings and launches make their own picture and short link, and use the same button from here.
 *
 * A link preview can only show one picture, so a page has one share, or one main share and others marked `second`.
 */
import type { Card } from "./share-card"
import { assignShortCodes } from "./short-links"

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)

/**
 * The button. It sits on the line of the "##" heading right above it, at the right.
 * `row` gives it a line of its own instead, for a page whose numbers have no heading above them.
 */
export const shareButton = (s: { code: string; image: string; name: string; text: string; row?: boolean }) =>
  `<div class="f-share${s.row ? " on-row" : ""}"><button type="button" class="share-btn" data-share-link="/s/${s.code}" data-share-img="/${esc(s.image)}" data-share-name="${esc(s.name)}.png" data-share-text="${esc(s.text)}" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>Share</button></div>`

type Page = { src: string }
export type Share = {
  card: Card
  /** What the short link is worked out from. It must never change, or links people have shared stop working. */
  key: string
  /** The words that go with the link on a phone, and the sentence under the title in a link preview. */
  text: string
  description?: string
  /** The address the short link leads to, with "#heading" if the thing shared is further down the page. */
  to: string
  row?: boolean
  /** A further share on a page that has one already. The link preview keeps showing the main one's picture. */
  second?: boolean
}

/** `taken` holds the short codes already given out, to the filings and the launches. */
export function createShares(taken: Map<string, string>) {
  const cards: Card[] = []
  const links: [string, string][] = []
  return {
    /** Adds a share to a page: sets its link preview and returns the button. */
    add(p: Page, data: Record<string, any>, s: Share) {
      const code = assignShortCodes([s], (x) => x.key, () => p.src, taken).get(s)!
      const image = `assets/share/${s.card.file}.png`
      cards.push(s.card)
      links.push([code, s.to])
      if (!s.second) {
        data.socialImage = image
        if (s.description) data.socialDescription = s.description
      }
      return shareButton({ code, image, name: s.card.file, text: s.text, row: s.row })
    },
    /** The share pictures to draw, once every page is built (scripts/share-card.ts). */
    cards: () => cards,
    /** The short links: [code, address of the page]. */
    shortLinks: () => links,
  }
}
export type Shares = ReturnType<typeof createShares>

/** A file name made from a page's name: "Kinéis Five Launch Contract 2021" -> "kineis-five-launch-contract-2021". */
export const fileOf = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
