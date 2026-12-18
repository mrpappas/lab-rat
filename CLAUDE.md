# RKLB Wiki: rules for working in this repo

RKLB Wiki is an open archive of everything Rocket Lab. The owner is new to working with AI on code, so explain steps in plain English.

Before doing anything, read `.site/README.md` and `.site/scripts/prepare.ts`.

## Setup

- Repo: https://github.com/mrpappas/lab-rat (public). It is an Obsidian vault, edited in Obsidian with the Obsidian Git plugin.
- The website is in the `.site` folder (Quartz 5, customised). Cloudflare Workers rebuilds it whenever `main` changes.
- Test site: https://rklb-wiki.mrbenpappas.workers.dev/
- Live site: https://rklb.wiki, moved here from Obsidian Publish on 2026-12-16. Anything merged into `main` goes live after a few minutes. The domain is registered at Namecheap and managed in Cloudflare.
- Keep the `www` record in Cloudflare. It sends www.rklb.wiki to rklb.wiki, even though it still names Obsidian.
- This file is left out of the website by `SKIP_FILES` in `.site/scripts/prepare.ts`.

## How we work

- Make changes on a new branch and open a pull request. The owner reviews and merges it. Never push to `main`.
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
- There are six sections: Launches, Hardware, Company, Investors, Interviews and News. Every page belongs to exactly one, and to one list inside it. The map is `.site/scripts/sections.ts`. A new kind of page is added there, and the menu, tabs, breadcrumbs, colors and search follow.
- On every page: the top menu with search, the tabs of the section (under the title on the lists themselves, and in a strip above it on single pages), the title band, and a footer that lists everything. There is no sidebar, no graph and no list of backlinks.
- Up: breadcrumbs follow the topic, such as Home / Investors / Insider sales, never the vault's folders. Lists that are in the menu have tabs instead of breadcrumbs. Missions is the exception: it is in the Launches menu but is not a tab (`NOT_TABS` in `sections.ts`).
- Across: launches, quarterly reports, filings, interviews and news have "previous, all, next" under the title and at the end of the page.
- Over: related pages are shown in the page, sorted by kind.
- "On this page" is on the right on a computer, and folded at the top on a phone. It only shows on pages with three or more headings.
- Lists: one sentence at the top, then buttons for kinds, a search box, a year, and a count with "Clear filters". Newest first, grouped by year, with "Show more" for long lists.
- A hardware, mission, location, contract or funding page ends with "In the archive": every page that links to it, sorted by kind. A page without text of its own, such as `Neutron.md`, is built from news, filings, quarterly reports and interviews until someone writes it. Its text then comes first.
- `headline` on `Rocket Lab.md` replaces the introduction of "What is Rocket Lab?".
- Every list must work at phone width without scrolling sideways.
- Search shows what kind of page each result is, its date, and the sentence that was found, and opens the page there. It downloads nothing until someone opens it. Never load the text of the whole archive on every page.
- All colors are in `.site/quartz/styles/palette.scss`. Never write a color anywhere else. One section has one color, and the section is always named in words too, because some of the colors look alike to color-blind readers.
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

## Hardware pages

- The website designs the Hardware list and every page in `Hardware/<kind>/` and `Software/` with `.site/scripts/hardware.ts`. In the vault they stay plain notes. Neutron and Archimedes keep their own pages until they are redesigned.
- `Hardware.md` is the list: each `##` heading is a group, each `###` heading a smaller group inside it, and each link a card. A new page appears on the list once it is linked there. Keep the names of the headings (Rockets, Engines, Spacecraft, Payloads, Satellite parts, Software, and Radios, Star Trackers, Reaction Wheels, Solar Power, Laser Communication, Electric Propulsion, Separation Systems, Robotics and Structures inside Satellite parts): the menu and old addresses lead to them.
- `headline` is one plain sentence saying what it is, shown at the top and on the card. Without it, the first sentence of the page is used.
- `subsidiary` is the Rocket Lab company that makes it, such as `"[[Sinclair Interplanetary]]"`. The page then says when Rocket Lab bought it.
- `key_specs` names rows of the specifications table, such as `["Momentum (Nominal)", "Mass"]`. Up to four are shown as large numbers, and the first one on the card.
- `picture` is optional: the picture for the top of the page and the card, if it should not be the first one on the page. `title` is optional and replaces the file name as the title, without changing the address.
- Put the numbers under `## Specifications` in a table of two columns. Lines that are only a link (Rocket Lab's page, a data sheet, Wikipedia) become buttons at the top.
- Variants, and spacecraft built on a platform: a `### Name` heading, then the text, one picture and a table of two columns, as on partner pages.
- `![[Rutherford]]` shows a small card that leads to that page, not the whole page.
- A rocket's launch numbers come from the launch pages (`vehicle`). Every page ends with "More ..." (the rest of its group) and "In the archive".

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

## Plan (one section per chat)

1. Done (2026-12-16): move rklb.wiki to the new site.
2. Done (2026-12-16): launches 086-103 and their news releases. Other releases since 2026-02-27, and any from January and February 2026, still need adding. The Iridium closing (December 17) was added on 2026-12-18; still missing from December alone: NASA GDC (Dec 8), HASTE for Lockheed Martin (Dec 10), Viasat and Equatys (Dec 14) and FCC approval of Iridium (Dec 15).
3. Done (2026-12-16): earnings for 2025 Q4 and 2026 Q1, Q2 and Q3. The four call transcripts still need attaching.
4. Done (2026-12-16): redesign the quarterly report pages, 2021 Q2 to 2026 Q3. Every number was checked against Rocket Lab's press releases and SEC filings.
5. Done (2026-12-16): redesign of the SEC filing pages, and every filing up to 2026-12-15. Letters between Rocket Lab and the SEC (UPLOAD, CORRESP) and drafts (DRS) are left out on purpose.
6. Done (2026-12-17): navigation across the whole site, and new colors. The owner approved the mockup on 2026-12-17. Still to do: text for the pages that have none, listed in the pull request from `nav-6-polish`.
   - done (2026-12-17): these rules, the colors in one place, and link previews in the colors of the page they show
   - done (2026-12-17): the top menu, tabs, title band, breadcrumbs, previous and next, and footer (`.site/quartz/components/frames/WikiFrame.tsx` and `.site/quartz/styles/frame.scss`)
   - done (2026-12-17): the lists (interviews, news, quarterly reports, presentations, missions, locations, funding), the Investors page, the pages that were empty (Neutron, Rocket Lab, Resources), and the four latest things at the top of the home page (`.site/scripts/lists.ts`)
   - done (2026-12-17): search that shows the kind of page and the date, and opens a transcript at the right passage (`.site/scripts/search.ts`)
   - done (2026-12-17): folder pages, tag pages and yearly SEC lists forward to the main page on the same topic, and Subsidiaries is part of Acquisitions (`forwardOf`, `TAGS` and `REPLACED` in `.site/scripts/sections.ts`)
7. Done (2026-12-17): redesign of the People and Partners pages and lists. People were checked against the 2026 proxy statement, SEC filings and https://rocketlabcorp.com/about/team/. Partners: every page has an introduction, and the ones that changed owner or name were updated. The longer texts of the launch customers were not all checked. Five people have the group `Unconfirmed` (Lars Hoffman has left; the date is unknown).
8. Interviews since January 2, 2026, in three parts:
   - done (2026-12-17): a list of every interview, checked by the owner. It is in the pull request from `interviews-2026-1`
   - a page for each one, without a transcript, about 5 to 10 in a pull request, oldest first. Made so far: all of them up to December 7, in the pull requests from `interviews-2026-3`, `-4` and `-5`, except Der Spiegel (waiting for the text from the owner). Payload Off World and TraderTV Live get no page, because no full recording was found. They are named under "Recordings we're looking for" in `Interviews.md`. A second CNBC video of November 13 (1:06 long) gets no page: the owner checked, and it is a cut from the morning interview (`CNBC - Fastest Commercial Rocket to Reach 100 Launches`)
   - the transcripts, about 3 to 5 at a time, from the raw text the owner attaches. Done so far: Iridium Acquisition Update, Neutron Update, Sourcery (Building a Multi-Generational Space Company), Dave G Investing (Rocket Lab's New Era, Q1 2026 and Q2 2026), Sharesies, Scott O Q3 2026, Relentless, Vince is Bullish (Inside Mynaric), The Angry Astronaut, MTS, Fun of Investing, the Rocket Lab factory tour, LA Times Studios (Who Owns Space) and the Payload webinar (in the pull request from `transcripts-2026-3`), and both Sourcery tours, both Business with Madison interviews and Prof G Markets (in the pull request from `transcripts-2026-4`), and Fox Business (both), Stocktwits, Planetary Radio and Bloomberg Surveillance (in the pull request from `transcripts-2026-5`), and Bloomberg Technology (Iridium), BBC Talking Business, Bloomberg Talks, CNN Quest Means Business, Cheddar, Novaspace, NZ Herald (Ryan Bridge) and TBPN (in the pull request from `transcripts-2026-6`), and two CNBC interviews, Space Boom (April 17) and Fastest Commercial Rocket to Reach 100 Launches, now linked to their YouTube uploads (in the pull request from `transcripts-2026-7`). The 21st Annual Needham conference, from the Stock Analysis transcript (in the pull request from `transcripts-2026-8`). Der Spiegel waits for the text from the owner
9. Last: a scheduled task that drafts updates for the owner to review.
10. Done (2026-12-17): redesign the launch pages (`Launch/Launches`). The owner approved the mockup on 2026-12-17.
   - done (2026-12-17): the design, with 041, 055, 062 and 103 as the first finished pages (the pull request from `launch-pages-redesign`)
   - done (2026-12-17): the four launch lists
   - done (2026-12-17): facts that contradicted each other. All launch times up to 095 were compared with a second source. The payload mass on 033 (90 kg) and the pads on 065, 067 and 070 are not stated by Rocket Lab
   - done (2026-12-17): a headline, a summary in our own words and a payload section on every page
   - still missing, to fill in when a source turns up: the orbit reached after 079, some photo albums, and the videos of 086, 095 and 102
   - patches missing: 005, 011, 057, 071, 072, 086, 089 and 103
11. Website clean-up (2026-12-18): outside links open in a new tab, a plainer home page headline, the note on the filing lists, "Earlier roles" on the People list, a simpler "What is Rocket Lab?", old rocketlabusa.com links replaced where a matching page exists, and one design for the companies Rocket Lab owns, with a page for each. The filing pages for the 8-K and S-8 of December 17, 2026 on the Iridium closing were added with its news release (the pull request from `news-iridium-closing`). Still to do: logos for Motiv, Precision Components, Optical Support and Rocket Lab Germany, and the old links that have no match (listed in the pull requests from `old-addresses-1` and `old-addresses-2-news`).
12. Hardware, to be finished before step 9. Neutron is left out: it will be done separately.
   - a new Hardware list that matches the rest of the site
   - a new design for the hardware pages, so the specifications and information already in them are easier to find and read
   - the payload figures filled in where an official source gives them
   - a page for any hardware on Rocket Lab's website that the archive does not have yet
   - made (2026-12-18), in pull requests to merge in order: the design (`hardware-1-design`), rockets, engines and spacecraft (`hardware-2-vehicles`), Heimdall, Phoenix and StarLite (`hardware-3-payloads`; Rocket Lab publishes no numbers for them), satellite parts and software (`hardware-4-parts`), and new pages for IMM-α, ST-HP, Gauss, CONDOR Mk3.1, Hawk, Robotics and Mechanisms and Composite Structures (`hardware-5-new`). Archimedes is left out with Neutron
   - still missing: pictures for Phoenix, StarLite, the solar cells, Substrates & Panels, IMM-α, ST-HP, Gauss, Hawk, Robotics, Composite Structures, MAX GDS, InterMission and Maestro (Rocket Lab's site can't be downloaded from here), and a photo of Electron for the top of its page
13. Done (2026-12-18): the redirect helper (the pull request from `redirect-helper`). Old addresses no longer count against Cloudflare's 2,000 rules: only 68 stay in `_redirects`
