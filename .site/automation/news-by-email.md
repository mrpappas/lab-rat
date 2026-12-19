# News by email: how it is set up

Rocket Lab's website turns scripts away, so the automation hears about news releases by email instead. This is also the fastest route: the email arrives when the release goes out, and nothing has to keep checking.

## How it works

1. `alerts@rklb.wiki` is signed up for Rocket Lab's email alerts.
2. Cloudflare Email Routing hands every email for that address to the website's worker (`.site/worker/mail.ts`).
3. The worker forwards the email to the owner's own inbox. Always, and before anything else.
4. If the sender is on the list in `mail.ts` (`ALERT_SENDERS`) and the subject is not about the sign-up itself, it opens a GitHub issue with the labels `inbox`, `news` and `tip`. The issue has the subject, the sender's domain, the date and the links to Rocket Lab's own pages. It never has the body of the email.
5. The same subject never opens a second issue.

Anyone can write to a public address, so the issue is a tip. Whoever works it reads the release on Rocket Lab's own site first.

## Setting it up (the owner, once)

Do these in order. The email keeps reaching your inbox the whole time.

1. **Make a GitHub token.** On GitHub: your picture > Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token.
   - Name: `rklb-wiki mail`. Expiration: the longest offered. Put the date in your calendar: when it runs out, emails still arrive but no issues open.
   - Repository access: Only select repositories > `lab-rat`.
   - Permissions > Repository permissions > Issues: Read and write. Nothing else.
   - Copy the token. Never paste it into a chat, an issue or a file.
2. **Give Cloudflare the two secrets.** Cloudflare dashboard > Workers & Pages > `rklb-wiki` > Settings > Variables and Secrets > Add, type "Secret":
   - `GITHUB_TOKEN`: the token from step 1.
   - `FORWARD_TO`: your own email address, the one Email Routing already forwards to.
3. **Check that the worker has the new code.** Merge the pull request and wait for "Workers Builds" to finish.
4. **Point the address at the worker.** Cloudflare dashboard > rklb.wiki > Email > Email Routing > Routing rules > `alerts@rklb.wiki` > Edit. Change the action from "Send to an email" to "Send to a Worker" and choose `rklb-wiki`.
5. **Try it.** Send an email to `alerts@rklb.wiki` from another account. It should arrive in your inbox as before, and open no issue (you are not an alert sender). If it does not arrive, change the rule back to "Send to an email" and tell Claude.
6. **Sign up.** Enter `alerts@rklb.wiki` in the email sign-up on https://rocketlabcorp.com/updates/, and for the email alerts on https://investors.rocketlabcorp.com if it offers them. Confirmation emails arrive in your inbox: click their links.
7. **After the first real alert,** look at who sent it. If no issue was opened, the sender is not on the list yet: tell Claude the sender's address and it is added to `ALERT_SENDERS`.

## If something goes wrong

- **To see what the worker did with an email:** Workers & Pages > `rklb-wiki` > Logs. Each email writes one line, such as `forwarded; issue opened` or `forwarded; no issue, because ...`.
- **To switch it off:** set the routing rule back to "Send to an email". Nothing else needs undoing.
- **To test the code without Cloudflare:** `npx tsx worker/mail.check.ts` in `.site`. `npm run check` runs it too.
