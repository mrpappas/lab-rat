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

- The home page and the Launches, Interviews and News lists build themselves from each page's properties.
- Every other table (SEC Filings, Insider Sales, Partners, People, Launches By Year/Quarter, the News table on each launch page and so on) is a Dataview query that the website runs itself on every build (`.site/scripts/dataview.ts`). Nobody needs to refresh tables for the website. The totals on Launches By Year are counted from its tables too.
- In the vault, each table is an ordinary `dataview` code block, which Obsidian shows as a live table. Write new tables the same way, and never paste in a finished copy of the results. The old Dataview Publisher markers (`%% DATAVIEW_PUBLISHER ... %%`) are no longer used.
- `.site/scripts/dataview.ts` covers the kinds of query the vault uses. If a new kind is needed, extend it there and check the result against Obsidian.
- After a build, look for "could not build a table" warnings. They name the page and the problem.
- If you rename or delete a page that was on the old Obsidian Publish site, add it to `MOVED` in `.site/scripts/prepare.ts` so old links keep working.

## Plan (one section per chat)

1. Done (2026-12-16): move rklb.wiki to the new site.
2. Done (2026-12-16): launches 086-103 and their news releases. Other releases since 2026-02-27, and any from January and February 2026, still need adding.
3. Done (2026-12-16): earnings for 2025 Q4 and 2026 Q1, Q2 and Q3. The four call transcripts still need attaching.
4. Redesign the SEC filing pages first. Do not add any new filings until the redesign is done. Then add SEC filings since May 23, 2025 (the last ones saved), then insider sales.
5. People and partners.
6. Interviews since January 2, 2026.
7. Later: a scheduled task that drafts updates for the owner to review.
