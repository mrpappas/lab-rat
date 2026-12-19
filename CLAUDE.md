# RKLB Wiki: rules for working in this repo

RKLB Wiki is an open archive of everything Rocket Lab. The owner is new to working with AI on code, so explain steps in plain English.

Before doing anything, read `.site/README.md` and `.site/scripts/prepare.ts`.

## Setup

- Repo: https://github.com/mrpappas/lab-rat (public). It is an Obsidian vault, edited in Obsidian with the Obsidian Git plugin.
- The website is in the `.site` folder (Quartz 5, customised). Cloudflare Workers rebuilds it whenever `main` changes.
- Test site: https://rklb-wiki.mrbenpappas.workers.dev/
- Live site: https://rklb.wiki, moved here from Obsidian Publish on 2026-12-16. Anything merged into `main` goes live after a few minutes. The domain is registered and managed at Cloudflare (Cloudflare showed the next renewal as 2026-12-20).
- Keep the `www` record in Cloudflare. It sends www.rklb.wiki to rklb.wiki, even though it still names Obsidian.
- This file is left out of the website by `SKIP_FILES` in `.site/scripts/prepare.ts`.

## How we work

- Make changes on a new branch and open a pull request. The owner reviews and merges it. Never push to `main`.
- Open every pull request into `main`, never on top of another branch. A pull request built on another one is merged into that branch, not into `main`, so its work never reaches the website (this happened to hardware 2 to 5 on 2026-12-18).
- Pull the latest `main` before starting, since the owner also edits on their computer.
- Before each pull request, run `npm ci` and `npm run site` in `.site`, and check that it builds and the new pages look right.
- Work in small batches (about 5 launches at a time) so they can be reviewed properly.
- Copy the format of existing pages exactly. Good examples: `Launch/Launches/085 - Daughter Of The Stars.md`, `Financial/Quarterly Reports/2025 Q3.md`, and anything in `Filings/2025`.
- Use official sources first (Rocket Lab, SEC). Never guess: leave a fact blank or write "Unknown", and list it in the pull request.
- Write summaries in our own words and link to the original, rather than pasting whole articles.
- Link people, partners, missions, hardware and locations with `[[wikilinks]]`. Create a partner page if one is missing.
- `launch_date` is in UTC (`YYYY-MM-DD HH:MM`). Rocket Lab often gives New Zealand or US Eastern time, so convert it.
- `outcome` is ✅, ❌, or ⌛ if it hasn't flown.
- New images go in `Vault-Assets/Images` and PDFs in `Vault-Assets/PDFs`. No file can be over 25 MB.
- If a patch, PDF or transcript can't be downloaded, give the owner a list and they will attach them.

## Good to know

- The home page and the lists build themselves from each page's properties.
- Every other table (SEC Filings, Insider Sales, Partners, People, the News table on each launch page and so on) is a Dataview query that the website runs itself on every build (`.site/scripts/dataview.ts`). Nobody needs to refresh tables for the website.
- In the vault, each table is an ordinary `dataview` code block, which Obsidian shows as a live table. Write new tables the same way, and never paste in a finished copy of the results. The old Dataview Publisher markers (`%% DATAVIEW_PUBLISHER ... %%`) are no longer used.
- `.site/scripts/dataview.ts` covers the kinds of query the vault uses. If a new kind is needed, extend it there and check the result against Obsidian.
- The quarterly report pages (`Financial/Quarterly Reports`) are designed by the website from each page's properties (`.site/scripts/earnings.ts`). See "Quarterly report properties" below.
- After a build, look for "could not build a table" warnings. They name the page and the problem.
- Links to other websites open in a new tab with `rel="noopener noreferrer"`. One of the last steps of the build (`.site/scripts/external-links.ts`) adds this to every finished page, footer included, so never write `target` or `rel` by hand.
- If you rename or delete a page that was on the old Obsidian Publish site, add it to `MOVED` in `.site/scripts/prepare.ts` so old links keep working.

## Navigation and colors

The owner approved these rules, the mockup and the "Flight deck" colors on 2026-12-17. Follow them in every change to the website.

- Decide as a visitor would: someone new to Rocket Lab, a shareholder checking in, or a space fan after details. Fewer clicks and less to work out wins. It is an archive, so no hype and no investing advice.
- There are seven sections: Launches, Missions, Hardware, Company, Investors, Interviews and News. Missions became its own section on 2026-12-18, because most missions are spacecraft and parts work, not launches. The owner is fine with adding or merging sections when it makes the site easier to use. Every page belongs to exactly one, and to one list inside it. The map is `.site/scripts/sections.ts`. A new kind of page is added there, and the menu, tabs, breadcrumbs, colors and search follow.
- On every page: the top menu with search, the tabs of the section (under the title on the lists themselves, and in a strip above it on single pages), the title band, and a footer that lists everything. There is no sidebar, no graph and no list of backlinks.
- Up: breadcrumbs follow the topic, such as Home / Investors / Insider sales, never the vault's folders. Lists that are in the menu have tabs instead of breadcrumbs. A list can be in the menu without being a tab: add it to `NOT_TABS` in `sections.ts` (none at the moment).
- Across: launches, quarterly reports, filings, interviews and news have "previous, all, next" under the title and at the end of the page.
- Over: related pages are shown in the page, sorted by kind.
- "On this page" is on the right on a computer, and folded at the top on a phone. It only shows on pages with three or more headings.
- Lists: one sentence at the top, then buttons for kinds, a search box, a year, and a count with "Clear filters". Newest first, grouped by year, with "Show more" for long lists.
- A hardware, mission, location, contract or funding page ends with "In the archive": every page that links to it, sorted by kind. A page without text of its own, such as `Neutron.md`, is built from news, filings, quarterly reports and interviews until someone writes it. Its text then comes first.
- `headline` on `Rocket Lab.md` replaces the introduction of "What is Rocket Lab?".
- Every list must work at phone width without scrolling sideways.
- Search shows what kind of page each result is, its date, and the sentence that was found, and opens the page there. It downloads nothing until someone opens it. Never load the text of the whole archive on every page.
- All colors are in `.site/quartz/styles/palette.scss`. Never write a color anywhere else. One section has one color (Missions is violet), and the section is always named in words too, because some of the colors look alike to color-blind readers, such as violet and steel blue.
- A link preview uses the colors of the page it shows. Keep `.center` in the `body:has(.center ...)` rules in `custom.scss`: it stops a preview from restyling the page behind it.
- Old addresses keep working. The build writes every forwarding rule, and `.site/scripts/redirects.ts` sorts them: the few whose old address is also a file of the website go in `_redirects` (Cloudflare reads at most 2,000, and the build prints how many are used), and all the others go in `redirects.json` for the redirect helper (`.site/worker/index.ts`). Cloudflare runs the helper only for addresses that have no page, and it has no limit. It also sends tags without a page of their own to News. After a change to them, wait for "Workers Builds" to pass on the pull request. Ask the owner before removing a page or changing an address.

## Quarterly report properties

- A page gets the new design once it has a `headline`. Without one it keeps the plain look, but its numbers still feed the charts and year-on-year changes of later quarters.
- Money is in $ millions (`267.834` is $267.8 M) and margins are in percent. Take the exact figure from the press release tables or the 10-Q or 10-K. The website does the rounding.
- `_gaap` and `_non_gaap` at the end of a name say which kind of number it is. Never mix them.
- Losses are positive numbers (`net_loss_gaap: 79.677`). A profit is a negative loss.
- `gross_margin_gaap` is gross profit divided by revenue, to one decimal.
- `cash_and_securities` is cash and cash equivalents plus current and non-current marketable securities. It leaves out restricted cash.
- `launches` counts Electron launches in the quarter, HASTE included.
- Q4 segment revenue is the full year in the 10-K minus the nine months in the Q3 10-Q.
- The `next_...` properties hold the guidance given for the following quarter, written like `270 to 290`, or as one number if Rocket Lab gave only one. The following page compares its results with them.
- `year_ago_...` properties are only on 2021 Q2 to 2022 Q1. They hold the numbers from a year earlier, because there are no pages for those quarters.
- `key_numbers_note` is an optional line under the tiles for a one-off that skews a comparison.
- Leave a number blank if it can't be confirmed. The page then says "Not confirmed".
- In the page itself, use the sections `## Summary`, `## Key events`, `## Links`, `## Webcast` (only if there is a video) and `## Transcript`. In the transcript, give each speaker a `### Name` heading and start the questions with `### Q&A Session`. An analyst's firm comes from the operator's introduction. To set it by hand, write `### Name (Firm)`.
- Transcripts grouped by topic also work: topics as headings and speakers in bold, as in `2025 Q1`.

## SEC filing pages

- The website designs every page in `Filings/<year>/<type>` and the two lists (`SEC Filings (All)` and `Insider Sales`) with `.site/scripts/filings.ts`. In the vault they stay plain notes and Dataview tables.
- Start from an existing page of the same type. Keep the sections `## Filing Overview` (one `**Name**: value  ` per line), `## Notes` and `## Filing` (the PDF).
- Name the file with the day the SEC received the filing: `MM-DD-YY Form 4 - Name`. `Filing_Date` is that same day, not the day it was signed or the end of the quarter.
- Every page needs `Filing_Type` and `Filing_Date`, or it is left out of the lists. Pages about a person or fund also need `Insider` or `Filing_Party`.
- The plain-English line for each type comes from its `**In short:**` line in `Filings/Filing Definitions.md`.
- `title` is optional and replaces the automatic title. `Headline` is an optional one-sentence summary.
- 8-K: add `Headline`, `Event_Date`, `Items` (the section numbers, such as `["5.02", "7.01"]`, without 9.01) and `Attached` (such as `99.1 Press release`).
- 13D and 13G: add `Shares_Owned` and `Percent_Owned`, using the total for the whole group.
- 10-Q and 10-K: the numbers come from the matching quarterly report page, found from `Reporting Period` or `Fiscal Year End`.
- Form 4: `Transaction Type` must say what really happened. Use `Sale` only for code S in the filing. The others are `Award`, `Gift`, `Exchange`, `Transfer to own company`, `Transfer to family trust`, `Exchange fund contribution`, `Distribution to fund investors`, `Received from fund`, `Award shares reported`, `Forfeited` and `No longer an insider`.
- Form 4 numbers: `Number of Shares`, `Transaction Price` and `Remaining Holdings` each start with the total, with any detail in brackets. If there were several prices, give the average and add `Total Value`. The website works out the percentages itself.
- Shares put into an exchange fund are not a sale, even though the form uses code S. Add `**Swapped Into a Fund**: $8,311,680 (96,000 shares at $86.58)`, and the Insider Sales chart shows them in their own color.
- Only tag a Form 4 `InsiderSales` if it is a sale.
- The official list is SEC company number 1819994: `https://data.sec.gov/submissions/CIK0001819994.json`. Name each PDF after the filing's SEC number, such as `0001628280-25-038900.pdf`.
- If the same document was filed several times on one day, once per registration, make one page and say so in the notes. A Form 425 that copies an 8-K gets a short page that links to it and uses the same PDF.
- Keep `$` and full stops out of file names.
- Share pictures: every Form 4 and Form 144 page (and every launch page, see "Launch pages") gets a picture of its key facts, with the title and the one-sentence summary above them (`.site/scripts/share-card.ts`, 1200 × 630, dark colors from `palette.scss`). It is drawn on every build from the same numbers as the page, so a corrected filing page corrects its picture too. The page's Share button offers Post on X, Copy link and Save picture; on a phone it opens the phone's own share menu with the picture attached. X's post link can't carry a picture, so Post on X copies the picture to the clipboard and opens X with only the link, and the menu tells the reader to paste it (the link's preview shows the same picture if they don't). The owner removed Bluesky on 2026-12-18. Link previews use it through `socialImage` (`Head.tsx`).
- Short links: every page with a Share button also has a short link on the site's own domain, such as `rklb.wiki/s/qkmf92d`, and sharing uses it. Never an outside shortener (bit.ly and the like): those can vanish, change their rules or look like spam. The code comes from the filing's SEC number (or the page's file path if it has no PDF), so it never changes when a page is renamed and nothing needs storing. It uses lowercase letters and digits that can't be mistaken for each other, and works in any capitals. The redirect helper forwards it with a permanent (301) redirect and adds no tracking; the full address stays the page's canonical address. The folder `/s/` is kept for these: no page may live there. If two codes ever clash, the later filing gets a longer one and the build log says so.
- The finished pictures are kept between builds as one file on the GitHub release `share-pictures`, which the Action `.github/workflows/share-pictures.yml` updates after every change to `main`. The website's build downloads it and only draws pictures that are new or changed, so it stays fast. Don't delete that release: the site still works without it, but every build then draws all the pictures again (about a minute). To refresh it by hand: Actions > Share pictures > Run workflow.
- The pictures use plain copies of Archivo in `.site/scripts/share/`, made by `make-fonts.py`. Run it again only to change a weight or width.
- The yearly notes, such as `SEC Filings (2025).md`, are for Obsidian. On the website their addresses lead to the main list with that year chosen.

## Launch pages

- The website designs every page in `Launch/Launches` with `.site/scripts/launches.ts`, from its properties and its details table. In the vault they stay plain notes, so keep the table.
- Keep the properties and the table the same. The website reads `Achieved Orbit`, `Press Kit` and "(unofficial)" from the table, and almost everything else from the properties.
- `headline` is one plain sentence saying what the launch did. It is optional, and shown in large letters at the top.
- The "Booster recovery" panel only shows when a recovery was really tried. Write `recovery` as the result with the method in brackets, such as `Success (Ocean Landing)`. Anything with the word "attempt" in it, such as `No Attempt`, and `n/a` hide the panel. Neutron is built to land its booster, so a Neutron launch always shows it.
- `target_orbit` is written `643 km | 97°`. `Achieved Orbit` in the table is written `572 x 573 km \| 42.00°`, or `**Name**: 643 x 644 km \| 97.97°` for each satellite with `<br>` between them. Together they draw the "Orbit reached" chart.
- The first image on the page is the mission patch. Without one, the website draws a badge with the rocket and its own flight number, such as "HASTE 10", and uses it everywhere the patch would be (`.site/scripts/emblem.ts`). Adding a patch to the page replaces the badge.
- Flight numbers belong to a rocket, so write "HASTE flight 10", not "flight 103". Rocket Lab counts HASTE flights as Electron launches too, so Electron's number includes them. Neutron has its own count.
- `launch_date` is the moment of liftoff, not the opening of the launch window. Take it from the release that Rocket Lab puts out after the launch. If only others give the time, add "(unofficial)" to the table.
- For a failure, add `## What went wrong` and `## Return to flight`. Return to flight is a list with one dated step per line, such as `- 2023-10-25: What happened`. `041 - We Will Never Desert You` is the example.
- The lists `Launches`, `Launches By Year`, `Launches By Quarter` and `Launches Trailing` are designed by `.site/scripts/launch-lists.ts`: tabs, a chart on each page, and one shared list with filters and search. On `Launches` the chart is the list's third view (List, Patches, Calendar), and the filters fade the launches that don't match. On the other three it is above the list. Everything comes from the launch pages, so a new launch or a new year appears by itself. In the vault they stay Dataview tables. A line in `Launches By Quarter` that starts with a link to a launch is shown under its chart.
- The rows of patches, the launch count for the year, and the local time at the launch site are worked out by the website.
- Share pictures: every launch page has a Share button and a share picture too, made the same way as the filing ones (see "Share pictures" and "Short links" under "SEC filing pages"). The picture has the mission patch (or the badge) beside the launch name in the title band, in the launch color, with no summary under the name. Below it are the outcome (with `headline` in small letters), the customer and the payload, then four tiles: the target orbit, the payload mass, the launch site, and the booster recovery if one was tried, or else the liftoff time (UTC and local). The payload is shortened from the first lines of `## Payload` ("3 × Hawk Satellite", links reduced to their words, only the first sentence); write those lines plainly and it reads well. Its short link comes from the launch number, such as `launch 85`, so renaming the page keeps it. Archivo has no ā, so the picture writes "Mahia"; the page itself is unchanged.

### Upcoming launches

- The launches Rocket Lab has announced but not flown yet are rows in the table in `Launch/Upcoming Launches.md`, copied from https://rocketlabcorp.com/missions/launches/ ("Upcoming Missions"). The website shows them as the Upcoming tab of Launches, and names the next three at the top of `Launches` (`.site/scripts/upcoming.ts` and `upcoming` in `.site/scripts/lists.ts`). Under the table, the note says how to keep it.
- Columns: Mission, Customer, Rocket, Launch site, Date, Source, Checked. Link missions, customers, rockets and sites with `[[wikilinks]]` where a page exists. A mission named only after its rocket, such as `HASTE`, is shown as "HASTE for Lockheed Martin".
- Date: as Rocket Lab writes it (`2026`, `NET June 2027`, `NET Q2 2027`, `TBC`, `Undisclosed`), then `YYYY-MM-DD`, then `YYYY-MM-DD HH:MM` in UTC once known. "NET" means no earlier than: `NET June 2027` is sorted as June 1, 2027, 00:00. A date the website can't read is shown as written and named in the build log.
- Checked: the day the row was last compared with Rocket Lab's page.
- When a launch flies, or gets a launch page with `outcome: ⌛`, delete its row. Delete a row that Rocket Lab drops from its list.

## Hardware pages

- The website designs the Hardware list and every page in `Hardware/<kind>/` and `Software/` with `.site/scripts/hardware.ts`. In the vault they stay plain notes. Neutron has used this design since 2026-12-18. Archimedes still has no text and keeps its own page until it is written.
- `Hardware.md` is the list: each `##` heading is a group, each `###` heading a smaller group inside it, and each link a card. A new page appears on the list once it is linked there. Keep the names of the headings (Rockets, Engines, Spacecraft, Payloads, Satellite parts, Software, and Radios, Star Trackers, Reaction Wheels, Solar Power, Laser Communication, Electric Propulsion, Separation Systems, Robotics and Structures inside Satellite parts): the menu and old addresses lead to them.
- `headline` is one plain sentence saying what it is, shown at the top and on the card. Without it, the first sentence of the page is used.
- `subsidiary` is the Rocket Lab company that makes it, such as `"[[Sinclair Interplanetary]]"`. The page then says when Rocket Lab bought it.
- `key_specs` names rows of the specifications table, such as `["Momentum (Nominal)", "Mass"]`. Up to four are shown as large numbers, and the first one on the card.
- `picture` is optional: the picture for the top of the page and the card, if it should not be the first one on the page. `title` is optional and replaces the file name as the title, without changing the address.
- Put the numbers under `## Specifications` in a table of two columns. Lines that are only a link (Rocket Lab's page, a data sheet, Wikipedia) become buttons at the top.
- Variants, and spacecraft built on a platform: a `### Name` heading, then the text, one picture and a table of two columns, as on partner pages.
- `![[Rutherford]]` shows a small card that leads to that page, not the whole page.
- A rocket that has not flown yet (Neutron) has `status` (such as `In development`), `first_launch` (Rocket Lab's own wording, such as `"No earlier than 2027"`) and `last_checked`. They are shown as the first two large numbers until its first launch page exists, and the launch numbers then take their place.
- `## Timeline` is a list with one dated step per line, as on mission pages, and is drawn as dated rows. A checklist (`- [x] Done`, `- [ ] Still to do`) is shown with tick boxes.
- `Neutron.md` is written for a reader who knows launch vehicles (the owner asked for this on 2026-12-18): plain, technical prose with the usual terms (LEO, RTLS, AFP, static fire) and matter-of-fact headings, no explaining of basics and no brochure language. The menu and cards call it a medium-lift launch vehicle, not "the larger rocket".
- `Neutron.md` changes with the news. When Rocket Lab says something new about it (a test, a date, a contract), update "Development status", the "First launch schedule" table, the "Launch contracts" table, `## Timeline`, `first_launch` and `last_checked` in the same pull request as the news page.
- A table of two columns anywhere on a hardware page is drawn as a grid of numbers. Give a table three columns or more to keep it a table.
- A chart or diagram with small writing is written `![[file.png|wide]]`. It is then shown across the whole page, under the text of its section, at no more than its own size, instead of in the narrow column beside the text. Use it for charts, cutaways and diagrams, not for photos. It stays where it is written in the section. `Electron.md` is the example; MAX Flight Software, SOLIS and the CSD use it too. Explorer's ESCAPADE diagrams would also benefit, but that section needs tidying first.
- A rocket's launch numbers come from the launch pages (`vehicle`). Every page ends with "More ..." (the rest of its group) and "In the archive".

## Mission pages

- A mission is anything Rocket Lab works on that is more than a launch contract: spacecraft it builds, programs it supplies parts or software for, its own test spacecraft, and studies and proposals. Parts-only programs get a page only if Rocket Lab put out a release that names them. Aspera and STP-S30 are launch-only and stay for now; the owner may move them later.
- The website designs every page in `Missions` and the Missions list with `.site/scripts/missions.ts` (the pull request from `missions-5-design`; the owner approved the mockup on 2026-12-18). A page gets the design once it has a `headline` and a `status`. In the vault they stay plain notes. The top of the page shows the first picture, the headline, the customers and the first three links under `## Links` as buttons, then four tiles: status, Rocket Lab's part, launch and contract. `## Timeline` is drawn as dated rows. The list is grouped by status, with buttons for the kind of mission, worked out from `role` and `status`. The Missions panel on the home page counts the same kinds (each opens the list with that button pressed) and names the newest missions in orbit.
- Properties: `headline` (one or two plain sentences), `status` (`Proposed`, `In development`, `Awaiting launch`, `In orbit`, `Completed`, `Ended` or `Unknown`), `role` (a list of what Rocket Lab does: `Spacecraft`, `Launch`, `Operations`, `Solar power`, `Software`, `Components`, `Ground systems`, `Study`), `customer`, `hardware`, `subsidiary`, `contract`, `contract_value` (short, such as `"$515 million"`; leave it out if it was not disclosed), `announced`, `launched` (the UTC day) or `launch_window` (the announced wording, such as `"No earlier than late 2027"`), `launch` (the launch page, if Rocket Lab flew it), `launch_vehicle`, `launch_site`, and `last_checked` (the day the facts were last compared with their sources).
- `title` is optional and replaces the file name as the title, without changing the address. It is used where a mission was renamed: GLIDE (now the Carruthers Geocorona Observatory) and NOAA SWFO-L1 (now SOLAR-1). `Viasat Echo` was renamed `Maxwell` on 2026-12-18, because "Echo" is in no source; its old addresses forward (`MOVED` and `MOVED_HERE`).
- Sections, in this order: `## Summary`, `## Rocket Lab's role`, `## Launch`, `## Spacecraft`, `## Objectives`, `## Timeline`, `## News`, `## Media`, `## Links`. Leave out the ones that don't apply.
- `## Timeline` is a list with one dated step per line, such as `- 2025-11-13: Launched on New Glenn.` Write `2025-11` or `2025` if the day is not known.
- Always say plainly what Rocket Lab did and did not do (build, launch, operate), and write "not confirmed" for anything a source does not give. Numbers from slides or forums are marked "(unofficial)".
- Other pages show parts of these pages: `![[CAPSTONE#Summary]]`, `![[LOXSAT#LOXSAT-1]]`, `![[VICTUS HAZE#VICTUS HAZE 2 (Rocket Lab Pioneer)]]`, and links to `Varda W Missions#W-1` to `#W-3`. Renaming those headings breaks them.
- The news table on a mission page lists the releases whose `mission` property links to it, so add the mission to each new release about it.

## Contract pages

The owner agreed these rules on 2026-12-18. The audit sheet with every contract and decision: https://claude.ai/artifact/QE5MYkTQoANwxynrt5WCZh

- What gets a page in `Contracts` (the folder was `Contracts & Vehicles` until 2026-12-19; every old address forwards): a program Rocket Lab can bid on (VADR, NSSL), a government award that is not one mission, and a customer deal for more than one launch. One page per deal, not per customer. A contract for a set number of launches is a `Deal` whoever the customer is, a government included (the $266 million Space Force contract moved from `Award` to `Deal` on 2026-12-19); `Award` is for government work that is not launches.
- No contract page for: a single launch bought on its own (it stays on its launch and news pages), and a spacecraft award that already has a mission page (the mission page is its home, with `contract_value`). Work that is not a launch deal gets a mission page.
- An order inside a program (TROPICS under VADR, the Leidos launches under MACH-TB) is a `### Name` section under `## Orders` on the program page, with the lines `- **Ordered**:`, `- **Value**:`, `- **Launches**:` and `- **Status**:`. Its launches keep linking `contract` to the program.
- Grants are not contracts. A large one (the CHIPS Act money) gets a page with `kind: Funding` that says so in words. Small ones stay as news.
- Properties: `headline`, `kind` (`Program`, `Award`, `Deal` or `Funding`), `status` (`Open` for a program still taking orders, `Active`, `Complete`, `Ended` or `Unknown`), `customer`, `ceiling` (programs) or `value` (awards and deals), written short such as `"$986 million"` and left out if not disclosed, `awarded` (for a program, the day Rocket Lab was added), `period`, `vehicle`, `launches` (how many a deal covers), `options` (how many more can be ordered), `ordered` (programs: the launches ordered so far, added up from `## Orders`), `ordered_unconfirmed` (how many of those may have flown without Rocket Lab naming the launch) and `last_checked`. No tags.
- Sections, in this order: `## Summary`, `## Rocket Lab's part`, `## Orders`, `## Timeline` (one dated line each), `## Launches`, `## Missions`, `## News` (Dataview tables; leave out the first two when they would be empty) and `## Links`. `VADR.md` is the example.
- Say plainly that a program earns nothing by itself, and write "Not disclosed" or "not confirmed" where no official source gives a fact. A value from a procurement database or the press is marked "(unofficial)".
- Write `\$` for a dollar sign in the text of a page (not in its properties), or Obsidian reads two of them as a formula.
- Put `contract` on a launch page only when Rocket Lab's own words tie that launch to that deal. Where a customer has several deals and Rocket Lab does not say which a launch belongs to, leave it empty and say so on the deal pages (see the Synspective pages). Never assign launches by counting in the vault. The website's drawing does count them, marked with a star: see below.
- Never type a launch date or a count of flights on a contract page: link the launches, and the tables show them.
- In the vault, `Contracts.md` is a set of Dataview tables, one per `kind`, plus the mission pages that have a `contract_value`. A new page appears on it by itself.
- On a mission page, `contract` is the name of the outside program the work falls under (plain words, or a link to a program page). It is empty when there is none, and never repeats the page's own name.
- The checker fails a contract page without a valid `kind` or `status`, a deal with more linked launches than its `launches`, and a launch or mission whose `contract` links to a page that is not a contract page.
- The website designs the Contracts list and every page in `Contracts/` with `.site/scripts/contracts.ts`, from the mockup the owner approved on 2026-12-19 (https://claude.ai/artifact/YTXo9ic4Yr5UfKYanbG8mk). A page gets the design once it has a `headline` and a `kind`. In the vault they stay plain notes.
- Progress is drawn, never typed. One dot is one launch: dark red once a flown launch page links the contract (`contract`), crossed for a failure, hollow for still to fly, dashed for not known. The dot colors are `--dot-flown` and `--dot-ring` in `palette.scss`. A deal with `launches`, an award with `launches` and a program with `ordered` get dots. Every row of dots also says its count in words.
- The list has one card per customer, the customer with the most launches first, with that customer's deals under it. A customer with one deal gets one line, not a card and a row. Every flown launch is the same red (the owner chose one color on 2026-12-19, and is fine with the assumption that follows). A launch for that customer that has flown since its oldest unfinished deal was signed, and that no launch page ties to a deal, is counted against the oldest unfinished deal first. A count that includes such a launch has a star (`5 of 5 flown*`), and the card and the deal's page say in one line what the star means. Programs are sorted by launches ordered, and awards and spacecraft contracts by value.
- A spacecraft contract (a mission page with `contract_value`) gets a bar of five steps from the mission's `status`: awarded, being built (`In development`), awaiting launch, in orbit, finished (`Completed` or `Ended`).
- On a contract page the `## Launches` table becomes one box per launch, with its patch, and empty boxes for the launches still to fly. "Other deals with ..." lists the same customer's other deals.
- So when a launch flies, the only things to do for the dots are `contract` on the launch page (if Rocket Lab ties it) and `status: Complete` on a deal whose last launch has flown. The checker fails an Active deal whose launches have all flown, and a program with more linked launches than `ordered`. The ripple map and the weekly check say the same.

## Location pages

- The website designs the Locations list and every page in `Locations/` with `.site/scripts/locations.ts`. In the vault they stay plain notes, and `Locations.md` stays a set of Dataview tables.
- The list is a map with a list under it. Both come from the properties of the pages, so a new page in the folder appears by itself, on the map too.
- Only add a place that Rocket Lab itself names: on https://rocketlabcorp.com/contact/, on its careers page ("Where We Are"), in a news release or in the annual report. Sites of a company it has bought count once Rocket Lab lists them.
- Properties: `headline` (one plain sentence), `site_type` (`Launch site`, `Test site`, `Factory` or `Office`), `status` (`Operating` or `Planned`), `place` (town, state or country, such as `Wallops Island, Virginia, USA`), `country`, `coordinates` and `opened`.
- `coordinates` is `"latitude, longitude"` in decimal degrees, south and west as minus (`"-39.26, 177.86"`). Two decimals is enough. If Rocket Lab gives no address, use the town and say so in the text. Without coordinates a page is left off the map, and the build log names it.
- `address` is optional: only as Rocket Lab publishes it. `subsidiary` is the company the site came with, such as `"[[SolAero Technologies]]"`. `picture` chooses the picture for the list, and `title` replaces the file name as the title without changing the address.
- Launch sites also have `timezone` (such as `Pacific/Auckland`) and `launch_pads` (a number). The launch pages take the local time and the town from them, so a new launch site needs no change to the website.
- `opened` follows the rule for dates on people's pages: the 1st of the month if only the month is known, and January 1 if only the year is.
- Lines that are only a link become buttons at the top. Write them as `Official page: https://...`, `Wikipedia: https://...` or `Photos on Flickr: https://...`, with plain letters before the colon.
- `## Key facts` is a table of two columns (`Fact` and `Detail`). `key_facts` names up to three of its rows to show as large numbers. Write `Unknown` for a fact Rocket Lab has not published: the page then lists it under "Rocket Lab has not published".
- `## Facilities` has a `### Name` heading for each building or pad, then the text and one picture. Keep the headings `Launch Pad A`, `Launch Pad B` and `Launch Pad 0C`: the launch pages link to them (`[[Launch Complex 1#Launch Pad A|LC-1A]]`), and the website counts the launches from each pad under its heading.
- `## History` is a list with one dated line each: `- 2022-02-28: What happened`. A month (`2022-02`) or a year (`2022`) also works.
- `## Sources` lists where the facts come from. Link the news release or filing page in the archive where there is one.
- The launch count, the first and latest launch and the patches come from the launch pages (`location`). The `## News` and `## Launches from ...` tables are for Obsidian and are left off the website, which shows the same things under "Launches from here" and "In the archive".
- The maps are drawn by the website, not loaded from a map service. The coastlines are in `.site/scripts/map/land.svg`, made once by `.site/scripts/map/make-map.mjs` from Natural Earth data (public domain). Run it again only to add detail for a new part of the world: the note at the top of the script says how.

## People and partner pages

- The website designs every page in `Organization/People` and `Organization/Partners`, and the lists `People`, `Board of Directors` and `Partners`, with `.site/scripts/organization.ts`. In the vault they stay plain notes and Dataview tables.
- Never type a share count on a person's page. The website reads it, with its date, from the newest Form 4 or Schedule 13D that lists the person under `Insider`. To correct a count, correct the filing page.
- The site draws the number tiles, the shares chart, and the launches, interviews, filings and news lists by itself, from the links on those pages.
- `headline` is the one- or two-sentence introduction. Without it, the site uses the first sentence of the page.
- People: `role`, `joined`, `left`, `linkedin` and `bio` (a link to an official biography). `group` is `Executive`, `Leadership` or `Unconfirmed`. `Unconfirmed` means no source says whether the person still has the role: the People list shows them under "Earlier roles" and the page says "Last confirmed role". Add `confirmed` (the date of the newest source that gives the role) if there is one, and one short sentence in `role_note`, which shows on the page. If a source shows the person has left but none gives the date, write `left: Unknown`. Directors have the tag `board-member`; keep the tag after they leave and fill in `left`, which moves them to the former directors.
- Dates: write the 1st of the month if only the month is known, and January 1 if only the year is. The site then hides the day.
- `shares_chart_from` starts the shares chart at a later date, for people whose first filings left out some of their shares. `shares_note` adds a sentence under the chart.
- Partners: `name` (the full name), `website` and `partner_type`, a list of `Government`, `Supplier` or `Spacecraft customer` (satellites, parts or software). "Launch customer" comes from the launch pages.
- Satellites and other hardware on a partner page: a `### Name` heading under `## Space Systems`, then the text, links on lines of their own, one picture, and a table with two columns (`Specification` and `Value`). The order doesn't matter: the website puts the picture beside the text, turns the links into buttons and lays the numbers out in a grid. A launch page shows the same block with `![[Synspective#StriX]]`, so renaming a heading breaks that. A heading with nothing under it is left out.
- Companies Rocket Lab owns are in `Organization/Subsidiaries`, whether it bought them or set them up. They use the partner design, with tiles for the purchase, and end with "In the archive". Properties: `name`, `website`, `headline`, then `acquired` (the day the purchase closed) or `established`, `announced`, `price` (short, such as `"$80 million"`; leave it out if it was not disclosed) and `price_note` (the detail, such as shares or later payments). Add each purchase to the table in `Acquisitions.md` too. A partner that Rocket Lab buys moves to this folder: add its old path to `MOVED_HERE` (and to `MOVED` if it was on Obsidian Publish) in `.site/scripts/prepare.ts`.
- In a person's text, use `## Career` for a timeline, one line per job: `- **2011 to 2018**: MaxLinear, Chief Financial Officer`.
- Only public, professional information about people. No home addresses, family details or other private facts.
- The first picture on the page is the photo or logo.

## Interview pages

- Copy the format of `Interviews/Miles O'Brien - Peter Beck Interview.md`: the four properties (`insider`, `source`, `link`, `date`), the lines that repeat them, the video, the backup link and `## Transcript`. `date` is the day it was published. For TV it is the day it aired, which can be a few days before the YouTube upload. For New Zealand programs it is the New Zealand date, which can be a day later than YouTube says.
- The goal is a clean, easy collection of every time someone from Rocket Lab has spoken in public: TV, radio, podcasts, YouTube shows, investor conferences, stage talks, and Rocket Lab's own videos in which someone from the company speaks at length.
- Earnings calls belong only on the quarterly report pages. Skip launch webcasts, shareholder meetings with only formal votes, short promotional videos, reposts, short clips of a longer interview, AI-voiced videos and articles that only quote one.
- `kind` sorts the list: `Talk` for conferences, panels, webinars and stage talks, `Rocket Lab` for the company's own videos, and nothing for an ordinary interview.
- `length` is the running time in quotes, such as `"1:05:19"`, or `"57 min"` if only the minutes are known. `headline` is one plain sentence saying what it is about, shown in large letters at the top. Both are optional.
- Without a transcript, put `>[!warning] No transcript available at this time` under `## Transcript`. Remove it when the transcript goes in. The list says "no transcript yet" by itself for any page under about 200 words.
- The website (`.site/scripts/interviews.ts`) turns the "Backup Link" line into a button, and draws the header and the list.
- After each earnings call, Peter Beck and Adam Spice answer questions from shareholders in one group call that several channels post. Make one page for it, name the other uploads on it, and link it from the quarterly report with `[[page|🎙️ Shareholder questions]]` under `## Links`.
- Transcript: a `### Topic (12:34)` heading for each subject, and `**Name (Role) (12:34):**` before each turn. The time is the one in the video. When several hosts ask questions, name one only where the conversation makes clear who is speaking, and write `Host` otherwise.
- Transcripts start from the raw text the owner attaches. Fix punctuation, misheard names and terms (such as Neutron, Archimedes, HASTE, Mynaric) and who is speaking. Filler words can go. Never summarize, shorten, reorder or add anything. Write `[unclear]` where the words can't be made out. Write `[expletive]` where YouTube blanked out a swear word.
- Work through a long transcript in parts, then compare the finished text with the raw text by script, and look at every place where words are missing or new.
- Never commit the raw text.

## Automation

The owner agreed this plan on 2026-12-18. The ripple map, the checker, the SEC watcher, the launch watcher and news by email are built. The inbox agent's instructions are written; its scheduled task is switched on by the owner's word.

- One event, one pull request. An event is a news release, an SEC filing, or a change on Rocket Lab's website. Its pull request holds every page the event changes, in any section. `.site/automation/ripple-map.md` has the checklist for each kind of event and the layout of the pull request's report. Follow it for every event, by hand or automated.
- Most of the ripple is automatic, because lists and related pages build themselves from properties. The checklists cover what is typed by hand in more than one place.
- New news pages get `event_type`. A page with facts from unofficial sources gets `unconfirmed`, a list of those properties, so the page can be found when an official source arrives. Both are explained in the ripple map. The website does not show either.
- News by email: the website's worker also receives the email for `alerts@rklb.wiki` (`.site/worker/mail.ts`). It forwards every email to the owner first, and opens an issue with the labels `inbox`, `news` and `tip` when the sender is in `ALERT_SENDERS` in that file. The issue has the subject and the links to Rocket Lab's pages, never the body. `.site/automation/news-by-email.md` has the owner's setup steps. Until the owner has done them, nothing changes. The two secrets (`GITHUB_TOKEN`, `FORWARD_TO`) are set in Cloudflare only: never write them in the repo or ask for them in chat. The alerts of `investors.rocketlabcorp.com` come from `no-reply@alert.gcs-web.com` (seen on 2026-12-18). If Cloudflare refuses to forward an email, a news alert still opens its issue; any other email is reported as failed, so the sender tries again.
- The checker (`.site/scripts/check.ts`) looks for pages that contradict each other: a flown launch still in Upcoming Launches, an upcoming date that has passed, a mission "Awaiting launch" whose launch has flown, a filing whose file name and `Filing_Date` differ, two news pages with the same `source`, and so on. `PROBLEM` means two pages disagree or a page is broken. `LOOK` means somebody should look. It needs no internet, so it can't tell what the archive is missing: that is for the watchers.
- `npm run site` runs the checker first and only prints what it finds, so the website's build never fails because of it. `npm run check` fails on a `PROBLEM`. The Action `.github/workflows/check.yml` runs it on every pull request and after every change to `main`, and shows a red cross if it fails. Fix every `PROBLEM` before opening a pull request, and name each `LOOK` you leave in it.
- A new rule about how pages must agree gets a check in `check.ts` in the same pull request.
- Four `LOOK` lines were there from the start: two filings whose file names don't begin with the usual date (renaming them changes their addresses, so ask the owner), and two that link `Insider` to "Vector Acquisition Partners, L.P.", which has no page.
- The SEC watcher (`.site/automation/watch-sec.mjs`, run every 15 minutes by `.github/workflows/watch-sec.yml`) downloads the SEC's list and opens one issue, with the labels `inbox` and `sec-filing`, for each filing of the last 60 days that the archive lacks. It uses no AI and changes no pages. The archive "has" a filing when its SEC number is the name of a PDF in `Vault-Assets/PDFs` or is written on a page in `Filings`. So a page that stands for several filings (the same document filed once per registration, or a Form 425 that copies an 8-K) must name every SEC number in its notes. Closing an issue without a page means "not wanted": the watcher never opens the same filing twice. It skips UPLOAD, CORRESP and DRS.
- Rocket Lab's own websites turn scripts away. On 2026-12-18 `rocketlabcorp.com` answered a script with Cloudflare's "are you a human" check, `investors.rocketlabcorp.com` and GlobeNewswire (the wire that carries its releases) with "Access Denied", and its `robots.txt` tells AI crawlers to stay out. Never try to get around that: no pretending to be a browser, no outside scraping service. A watcher uses only what a site offers to programs.
- The launch watcher (`.site/automation/watch-launches.mjs`, run once an hour by `.github/workflows/watch-launches.yml`) therefore asks Launch Library, the free schedule of The Space Devs behind Space Launch Now (at most 15 requests an hour; it makes 2). It opens an issue with the labels `inbox`, `launch` and `tip` when a Rocket Lab launch has flown and no launch page is dated within 36 hours of it, or when a launch gets a day within the next 14 days that no row of Upcoming Launches has. It asks once per launch for each. It is a tip, never a source: see "A tip" in the ripple map.
- `.site/automation/lib.mjs` holds what the watchers share: the name they give, downloading with three tries, and opening issues.
- The watchers tell the SEC and other sites who they are with the address `alerts@rklb.wiki`. Cloudflare Email Routing forwards it to the owner's own inbox. There is no separate mailbox to check.
- News releases can't be watched by a script, because of the block above. An 8-K with the release attached reaches the SEC watcher, but most releases have no 8-K. So releases come by email instead: see "News by email" above.
- The inbox agent: a scheduled task on the owner's Claude subscription starts a fresh session every hour and tells it to follow `.site/automation/agent.md`. It works through the open issues with the label `inbox` (at most three events a run), opens one pull request per event, and marks each issue `has-pr`, `needs-owner` or `waiting-for-source`. It never pushes to `main` or merges. To hand something back to it, put `inbox` on the issue again. To work one by hand, follow the same file.
- The weekly check: a second scheduled task, on Monday mornings, follows `.site/automation/weekly.md`. It catches what nobody announces (Rocket Lab quietly changing its list of upcoming launches, a release that never arrived by email, facts still marked `unconfirmed`, missions not checked for a long time) and it reports on the automation itself with `.site/automation/health.mjs`: did the watchers run, is anything stuck, is a date coming up. Its report goes on the issue called "Weekly report". Hardware, team and contact pages are not swept: the owner keeps those by hand.
- The status page: the open issue titled "Automation status" always shows the newest health report, and lists every moving part with where it lives and how to pause it. `.github/workflows/status.yml` rewrites it every three hours with `.site/automation/status.mjs`, and adds a comment only when something new needs attention. Never edit its text by hand, close it, or give it the `inbox` label. Claude's own scheduled tasks are listed under "Scheduled" in Claude.
- Put aside for now, at the owner's wish: a watcher for interviews (YouTube publishes a feed per channel that programs may read).
- The repo is public, so the agent only works on issues opened by the owner or by the watchers.
- Tips (a launch tracker such as Space Launch Now, or X if a way to read it is found) open an issue as a clue. They are never a source on their own: see "A tip" in the ripple map.
- A filing's PDF is made by printing the SEC's document with headless Chrome, as the PDFs since mid-2025 were (see `agent.md`).

## Plan (one section per chat)

### Next, in this order

3. **Last: automation.** See "Automation". The ripple map was written on 2026-12-18 (the pull request from `automation-1-ripple-map`) and tried by hand on the December 18 release (the pull request from `news-2026-12-18-space-force-launch`). The checker followed (the pull request from `automation-2-checker`). Then the SEC watcher (the pull request from `automation-3-sec-watcher`). Then the launch watcher (the pull request from `automation-4-launch-watcher`). Then news by email (the pull request from `automation-5-news-by-email`) and the inbox agent's instructions (the pull request from `automation-6-inbox-agent`). Next: the owner switches the scheduled task on, and later the weekly sweep.
4. **Contracts: a full review.** Scope agreed on 2026-12-18: see "Contract pages" and the audit sheet linked there, which lists every contract, what the archive has and what to do. In batches of about five pages:
   - Done: VADR, OSP-4, NSSL Phase 3, EWAAC and HTCDF checked and rewritten (the pull request from `contracts-1-programs`).
   - Done: MACH-TB, PWSA, REGAL, the AFRL and SSC awards and the iQPS page (the pull request from `contracts-2-existing`). Not confirmed, and worth another look when a source turns up: how many of the four Leidos launches have flown, whether the Kratos flight of 2026 has flown, and whether launches 057, 071, 072, 086 and 089 were MACH-TB flights. Their `contract` is left empty until Rocket Lab says.
   - Done: new pages for the $266 million Space Force contract (linked from launch 103), NITE-STAR, the Space Data Network Consortium and the Anduril deal, and news pages for those four and for the $190 million MACH-TB order (the pull request from `contracts-3-government-2026`).
   - Done: news pages for the NASA PolSIR and TSIS-2 orders, the $816 million Tranche 3 award, SB-AMTI and Heimdall GEO, and mission pages with news pages for Space Based Interceptor and Protected Tactical SATCOM-Global (the pull request from `contracts-4-government-2026-news`).
   - Done: the five Synspective deals (2021, 2023, 2024, 2025, 2026) and the news page for the 20-launch deal (the pull request from `contracts-5-synspective`). Only launches 024 and 030 have `contract`, because Rocket Lab does not say which deal the later ones flew under. One Synspective launch is unexplained: in September 2025 Rocket Lab counted 21 launches still to fly, and the two ten-launch deals make 20.
   - Done: the four iQPS deals after the first (February 2025, October 2025, April 2026, July 2026) and news pages for the two 2026 ones (the pull request from `contracts-6-iqps`). Launches 074 and 079 are linked to the February 2025 deal; the four iQPS launches of 2026 (092, 093, 099, 100) are split between two deals and Rocket Lab does not say how.
   - Done: BlackSky (2021, 2023, 2026, with a news page for 2026), Capella Space, HawkEye 360, Kinéis and JAXA (the pull request from `contracts-7-customers`). Not confirmed: which deal the BlackSky launches 083, 095 and 102 belong to, and whether Capella's fourth launch is still planned.
   - Done: NRO RASR and DIU HyCAT (programs, with their launches linked), Spaceflight (2018), the four Neutron deals for more than one launch (the two confidential ones, ICEYE and Muon Space), and news pages for the May 7, August 10 and November 9, 2026 Neutron releases (the pull request from `contracts-8-neutron-and-older`). Circle Aerospace has no contract page, because nothing in the archive shows any of its ten launches happened; its partner page says so. The single Neutron launches (Starcloud, Kepler) have no page, as agreed, and are rows of the "Launch contracts" table on `Neutron.md`, which now links the deal pages. Not confirmed: which launches flew under the Spaceflight agreement, and whether any of the three Electron launches of the May 2026 deal has flown.
   - Done: the CHIPS Act page (`kind: Funding`), `contract` cleared on eight mission pages as the sheet says, "A contract is won or grows" rewritten in the ripple map, contract checks in `check.ts`, and `Contracts & Vehicles.md` rebuilt as Dataview tables by kind (the pull request from `contracts-9-chips-and-missions`). Every contract the audit sheet lists now has its page or its decision.
   - Done: the second sweep the owner asked for (the pull request from `contracts-10-sweep`). Checked: all 81 releases on Rocket Lab's investor site (January 21 to December 18, 2026), the archive's releases of December 2025, the "Key events" of every quarterly report, and the Department of War's daily contract announcements that name Rocket Lab. No missed contract was found. Three pages were corrected from the Department's announcements: the \$266 million contract (its own contract, to the end of 2028), NSSL Phase 3 Lane 1 (ceiling raised to \$17 billion on 2026-07-17) and NITE-STAR (15 companies, to July 2032). Not done: reading the contract notes inside the 10-K and 10-Q PDFs, and Rocket Lab's own website for releases between December 22, 2025 and January 20, 2026 (its investor site starts on January 21, 2026). Not confirmed: VADR's new ceiling, and whether Rocket Lab is on the wider SB-AMTI contract of April 2026.
   - Done: the design of the Contracts list and pages with progress dots, the folder renamed to `Contracts` with forwarding, and the automation told how to keep the dots right: the ripple map, the weekly check and two new checks (the pull request from `contracts-11-design`). Item 4 is finished.

### Loose ends, waiting for a source or the owner

- News: the releases since 2026-02-27, and any from January and February 2026. December 8 to 17, 2026 are done.
- Earnings: the call transcripts for 2025 Q4 and 2026 Q1, Q2 and Q3.
- Interview transcripts, 3 to 5 at a time, from the raw text the owner attaches. Still without one: NewstalkZB (Morgan Connaughton on the Launch Cap), the 16th Annual Wells Fargo Industrials & Materials Conference, CNBC (Rocket Lab CEO on the Deal to Buy Iridium), Herald NOW Business (CEO of the Year) and NewstalkZB (Mike Hosking on Competing With Musk and Bezos). Der Spiegel waits for the text from the owner. Interview pages exist up to December 7, 2026.
- No interview page on purpose: Payload Off World and TraderTV Live (no full recording; named under "Recordings we're looking for" in `Interviews.md`), and the second CNBC video of November 13 (1:06 long), which the owner found is a cut from `CNBC - Fastest Commercial Rocket to Reach 100 Launches`.
- Launch pages: the orbit reached after 079, some photo albums, and the videos of 086, 095 and 102. Patches for 005, 011, 057, 071, 072, 086, 089 and 103. Rocket Lab does not state the payload mass on 033 (90 kg) or the pads on 065, 067 and 070.
- Locations: pictures for Launch Complex 3, Launch Complex 4, the Long Beach headquarters, Auckland, Kopuku, Toronto, Silver Spring, Tucson, Pasadena, Munich and Washington (Rocket Lab's site can't be downloaded from here). Rocket Lab has not published the address of the Auckland Machine Complex, the Warkworth factory, the Neutron Assembly and Integration Complex or the Washington office, or the size of most of the sites it bought, so their pages say "Unknown". Iridium's sites have no pages yet: Rocket Lab's contact page did not list them on 2026-12-18.
- Hardware: pictures for Phoenix, StarLite, the solar cells, Substrates & Panels, IMM-α, ST-HP, Gauss, Hawk, Robotics, Composite Structures, MAX GDS, InterMission and Maestro (Rocket Lab's site can't be downloaded from here). Archimedes has no page text yet. Neutron: photos of the real rocket (its pictures are drawings and older photos already in the vault), News pages for the 2026 Neutron releases of January 21 (test update) and October 14 (update), the result of the interstage qualification, and Rocket Lab's own announcement of the \$150 million Office of Strategic Capital loan.
- Company: logos for Motiv, Precision Components, Optical Support and Rocket Lab Germany. Five people have the group `Unconfirmed` (Lars Hoffman has left; the date is unknown). The longer texts of the launch customers were not all checked.
- Text for the pages that have none, listed in the pull request from `nav-6-polish`.
- Old links that have no match, listed in the pull requests from `old-addresses-1` and `old-addresses-2-news`.
- Missions: the facts marked "not confirmed" in pull requests 93 to 96. The main ones: the result of Rocket Lab's protest over the Mars Telecommunications Orbiter, the LOXSAT launch (due no earlier than 2026-12-21), what became of Varda's fourth spacecraft, which platform Maxwell uses, and whether CADRE and Next-Gen OPIR GEO have flown. What Rocket Lab does on Space Based Interceptor (its release says almost nothing). The 2026 releases about Globalstar and Maxwell have no News page.

### Done

- 2026-12-16: rklb.wiki moved from Obsidian Publish to the new site.
- 2026-12-16: launches 086 to 103 and their news releases.
- 2026-12-16: earnings for 2025 Q4 and 2026 Q1 to Q3, and the redesign of every quarterly report from 2021 Q2 to 2026 Q3. Every number was checked against Rocket Lab's press releases and SEC filings.
- 2026-12-16: the redesign of the SEC filing pages, and every filing up to 2026-12-15, plus the 8-K and S-8 of December 17. Letters between Rocket Lab and the SEC (UPLOAD, CORRESP) and drafts (DRS) are left out on purpose.
- 2026-12-17: navigation and the "Flight deck" colors across the whole site: the menu, tabs, title band, breadcrumbs, previous and next, footer, lists, search, and forwarding for folder, tag and yearly SEC pages.
- 2026-12-17: the People and Partners redesign. People were checked against the 2026 proxy statement, SEC filings and https://rocketlabcorp.com/about/team/.
- 2026-12-17: the launch pages and the four launch lists. Every launch time up to 095 was compared with a second source, and every page has a headline, a summary and a payload section.
- 2026-12-17 and 18: a page for every 2026 interview up to December 7, from a list the owner checked, and transcripts for all but the five above.
- 2026-12-18: clean-up: outside links open in a new tab, a plainer home page headline, the note on the filing lists, "Earlier roles" on the People list, a simpler "What is Rocket Lab?", old rocketlabusa.com links replaced where a matching page exists, and one design for the companies Rocket Lab owns.
- 2026-12-18: the Hardware list and pages redesigned, numbers checked against Rocket Lab's pages and data sheets, and new pages for IMM-α, ST-HP, Gauss, CONDOR Mk3.1, Hawk, Robotics and Mechanisms and Composite Structures.
- 2026-12-18: the redirect helper. Only 68 forwarding rules stay in `_redirects`.
- 2026-12-18: the launches chart on the home page no longer covers the top menu.
- 2026-12-18: Missions: the 15 existing pages checked against their sources and rewritten in one layout, and 15 pages added (five spacecraft programs, two Photon demos, two Mars proposals and six parts-only programs).
- 2026-12-18: share pictures and a Share button for every Form 4 and Form 144 page.
- 2026-12-18: the same Share button and share picture for every launch page (the pull request from `launch-share`).
- 2026-12-19: the payload and the liftoff time (or booster recovery) added to the launch share pictures (the pull request from `launch-share-more`).
- 2026-12-18: Missions moved out of the Launches menu into a section of its own, with a violet color and a panel on the home page.
- 2026-12-18: the Locations list (a map of every site) and pages redesigned, the eleven old pages filled in and checked against Rocket Lab's releases, website and 2025 annual report, and new pages for Launch Complex 4, the Engine Development Center, Kopuku, Warkworth, the Auckland Machine Complex, Albuquerque, Silver Spring, Tucson, Pasadena, Munich and Washington.
- 2026-12-18: upcoming launches: one list, not a page per launch, as the owner decided (the Upcoming tab of Launches; see "Upcoming launches" under "Launch pages"). A launch page for a planned launch comes later, once a launch is close (for example when the rocket is on the pad), and is part of the automation.
- 2026-12-18: the Neutron page written (the pull request from `hardware-neutron`): what it is, where it stands, how it works, the launch dates, the two tank setbacks, customers, cost and a timeline, with partner pages for ICEYE, Muon Space, Starcloud and Kepler Communications.
- 2026-12-18: the design of the mission pages and the Missions list (`.site/scripts/missions.ts`), from the mockup the owner approved. See "Mission pages".
- 2026-12-18: the Electron page: a launch photo at the top, and its charts and diagrams shown full width with the new `|wide` option (the pull requests from `electron-page-pictures` and `hardware-wide-pictures`).
