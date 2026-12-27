# RKLB Wiki site

This folder turns the Obsidian vault into the website. Obsidian hides folders that start with a dot, so it won't clutter the vault.

**You don't need to open this folder to add content.** Edit notes in Obsidian, push to GitHub, and the site rebuilds.

- `scripts/prepare.ts` copies the vault, builds the home page, and shrinks images. It never changes the vault.
- `scripts/dataview.ts` runs the Dataview queries in the notes, so every table on the site is up to date each time it builds. If it meets a query it doesn't understand, it keeps the saved table and the build log names the page.
- `scripts/earnings.ts` builds the quarterly report pages (number tiles, charts, guidance table, buttons and transcript) from each page's properties.
- `scripts/filings.ts` builds the SEC filing pages and lists (header, key facts, PDF buttons, related filings and filters).
- `scripts/share.ts` makes the Share button, and the shares of the quarterly reports, missions, contracts, the Electron flight record, the Neutron build status and the launch charts. `scripts/share-card.ts` draws the share picture of each of those pages and of each Form 4, Form 144 and launch page (key facts or one large drawing, for link previews and the Share button). `scripts/short-links.ts` makes the short links they share, such as `rklb.wiki/s/k7m2xq9`. It also draws the site's own preview picture (`assets/share/site.png`), which every other page's link preview uses. `scripts/share/` holds its fonts. The finished pictures are downloaded from the GitHub release `share-pictures` (kept up to date by `.github/workflows/share-pictures.yml`), so a build only draws the new ones.
- `scripts/share-versions.ts` runs after `scripts/external-links.ts`. It adds a mark of each share picture's version (`?v=3fa2c1`) to the picture's address and to the short link that shares it, on every finished page, so apps that remember link previews show the picture as it is now. `scripts/share-versions.check.ts` tests it.
- `scripts/emblem.ts` draws a badge, such as "HASTE 10", for launches that have no mission patch.
- `scripts/lists.ts` builds the other lists (interviews, news, quarterly reports and more) and the Investors page, and "In the archive" on pages such as Neutron.
- `scripts/search.ts` writes the search files and runs the search in the reader's browser.
- `scripts/redirects.ts` is the last step of the build. It sorts the forwarding rules from old addresses: the few that must come before a page go in `_redirects`, and the rest in `redirects.json`.
- `worker/index.ts` is the redirect helper. It also serves the short links for sharing (`/s/...`, made in `scripts/short-links.ts`). Cloudflare runs it only when no page matches an address, and it forwards old addresses using `redirects.json`.
- `worker/mail.ts` receives the email sent to `alerts@rklb.wiki`. It forwards every email to the owner, and opens a GitHub issue when Rocket Lab sends a news alert. `automation/news-by-email.md` says how it is set up, and `worker/mail.check.ts` tests it.
- `scripts/external-links.ts` runs just before `scripts/redirects.ts`. It makes every link to another website open in a new tab, with `rel="noopener noreferrer"`, on every finished page.
- `scripts/hardware.ts` builds the Hardware list and the hardware and software pages (picture, buttons, key numbers, specifications and the rest of the group), and the flight record on the Electron page (one small rocket for each launch).
- `scripts/build-status.ts` builds the Neutron build status page from its note (a side view of the rocket that pulls apart, each part outlined in the color of its status, with the dated history of each part), and the banner on the Neutron page that leads to it.
- `scripts/upgrade.ts` builds the Electron upgrade simulator: sliders for the changes that could give Electron more payload (longer tanks, more thrust, less mass, better batteries), a side view that grows with the tanks, and the payload that results. It is a what-if model of our own, and the page says so. The starting numbers are typed in its note. `scripts/upgrade/model.ts` holds the sums, `scripts/upgrade/view.ts` what is drawn, and `scripts/upgrade/client.ts` is the program that runs the sliders in the reader's browser. It also puts the banner on the Electron page that leads to it.
- `scripts/locations.ts` builds the Locations list (a map of every site, with a list under it) and the location pages (a small map, key facts, facilities, history and the launches from each launch site). `scripts/map/land.svg` holds the coastlines for the maps. `scripts/map/make-map.mjs` drew it, and is not part of the build.
- `scripts/launch-lists.ts` builds the four launch lists (charts, filters, search and patches), and the "Next up" group at the top of the list for launches that are days away and have a page already (`outcome: ⌛`).
- `scripts/launches.ts` builds the launch pages (patch, key facts, orbit chart and related launches).
- `scripts/organization.ts` builds the People and Partners pages and lists, and the pages of the companies Rocket Lab owns. Share counts come from the newest SEC filing. A company page can also show key facts as large numbers, number grids, wide diagrams and a dated timeline, and the Iridium page gets a roster of every satellite from `scripts/tracker.ts`. `scripts/drawings/iridium-diagrams.py` drew that page's four diagrams, and is not part of the build.
- `scripts/overview.ts` builds the Company overview (`Rocket Lab.md`): key numbers, how the parts, spacecraft, rockets and operations fit together, the rockets drawn to scale, launches and revenue over time, and a timeline.
- `scripts/capital.ts` builds the Capital raises list and pages (totals, the chart of money raised each year, the line of time and the bar of each share sale program) and the charts on Acquisitions (when each company was bought, what it cost and how it was paid).
- `scripts/tracker.ts` builds the Satellite tracker: a globe that shows where the Iridium constellation and the satellites Rocket Lab has launched are right now. It reads the satellites from the "Where it is now" tables of the launch and mission pages, and the launch sites from the location pages. `scripts/orbits/client.ts` is the program that draws the globe in the reader's browser, `scripts/orbits/land.json` holds its coastlines, and `scripts/orbits/elements.json` the orbit data. `automation/elements.mjs` downloads that data from CelesTrak, and `.github/workflows/orbit-elements.yml` runs it once a day and keeps the result on the GitHub release `orbit-elements`. The same daily run then starts `automation/watch-satellites.mjs`, which opens an inbox issue when the catalog lists the satellites of a new launch or records a re-entry.
- `scripts/sections.ts` says which section every page belongs to. The menu, breadcrumbs and colours follow it.
- `quartz/components/frames/WikiFrame.tsx` draws the menu, title band, breadcrumbs, previous and next, and footer around every page, with `quartz/styles/frame.scss`.
- `quartz/styles/palette.scss` holds every colour. `quartz/styles/custom.scss` holds the layout.
- `quartz.config.yaml` holds the site settings.
- `old-pages.txt` lists the pages that were on Obsidian Publish, so their old addresses still work. New pages don’t belong in it.
- `scripts/check.ts` is the checker. It looks for pages that contradict each other (a flown launch still listed as upcoming, a filing whose date and file name differ) and prints them in plain words. `npm run site` runs it first and only prints. `npm run check` fails if there is a problem, and `.github/workflows/check.yml` runs that on every pull request.
- `automation/watch-sec.mjs` is the SEC watcher. Every 15 minutes `.github/workflows/watch-sec.yml` runs it, and it opens a GitHub issue for each new SEC filing the archive has no page for. It is not part of the build.
- `automation/watch-launches.mjs` is the launch watcher. Once an hour `.github/workflows/watch-launches.yml` runs it. It asks a launch tracker, and opens an issue when a Rocket Lab launch has flown or is close and the archive doesn't show it. `automation/lib.mjs` holds what the watchers share.
- `automation/agent.md` is what the inbox agent is told to do: the scheduled Claude session that turns inbox issues into pull requests.
- `automation/weekly.md` is what the weekly check is told to do: catch quiet changes and report on the automation's health. `automation/health.mjs` prints that health report, and `automation/status.mjs` writes it into the issue "Automation status" every three hours (`.github/workflows/status.yml`).
- `automation/orbits.mjs` prints the orbit a launch reached and the table of its satellites with their trackers, from the public satellite catalogs, ready to copy into the launch page. With `--check` it lists satellites that have since re-entered. It is run by hand and is not part of the build.
- `automation/ripple-map.md` is the checklist of which pages change for each kind of event (a launch, a release, a filing). It is not part of the build.
- `overrides/` holds smaller copies of PDFs that are over Cloudflare's 25 MB limit.

## Cloudflare settings (Workers)

| Setting | Value |
| --- | --- |
| Build command | `npm run site` |
| Deploy command | `npx wrangler deploy` |
| Path | `.site` |

`wrangler.jsonc` tells Cloudflare which folder to publish. Its `name` must match the project name in Cloudflare.

## Build it on your own computer

Needs Node 22.22 or later: `npm ci`, then `npm run site`. The result is in `public`.

Built with [Quartz](https://quartz.jzhao.xyz) (MIT, see `LICENSE.txt`). The typeface is Archivo (SIL Open Font License).
