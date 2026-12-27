# 220. Time on websites, counted by an extension for Chrome

27 December 2026, V4, for #189. The owner has said yes to the small window and to its place in Vidura.

## The choice

- **One site at a time.** The active tab of the window that has the focus, and nothing else. Every event asks this anew, in one place (`look` in `apps/extension/src/browser.ts`), and never concludes anything from the event itself.
- **Kept is the name of the site and from when to when.** `docs.google.com` and a few more at Google keep their first part, because a letter box and a table are not the same; every other address ends at the site, so nobody's own page is named.
- **Two minutes without a touch end a visit, and those two minutes are taken off.** Chrome does not say when the last touch was. A tab in front that plays goes on without one. A lock ends it, whatever plays.
- **It looks every 30 seconds and writes down that it did.** After sleep, a crash or a change that nobody told of, a visit ends where it was last seen. What is not known is a gap.
- **Nothing is counted before somebody taps Connect** beside "Screen time" in Vidura. From then on the list belongs to the records that were open. When others open Vidura in the same browser they get none of it, and if they connect it themselves it begins empty.
- **Whole days are handed over,** and the extension forgets them only when they are on disk in the records. A day that comes twice stands once, by its computer and its date. The first day, of which a part is missing, stays out.
- **A minute that phone and computer both show is one minute.** It goes to what takes their time, before what is useful, before what does not count. It is taken off when the sums are read and not when a day is written, because either device may come days later. The hours for it are those of 219, to five minutes, so a sum can be a few minutes off.
- **Where a phone is read, a day of which only the computer tells is "no data".** It would look like a day with little in it.
- **In the records a site is an app** (219): youtube.com is written on the YouTube of the phone, with the one word it has.

## Security

- **What can be read that could not be before:** by whoever can use that browser, up to 14 days of sites with their hours, unlocked. Beside them the words "takes my time" and "useful" for those sites, and the hours of work of the day Vidura was last open there. The small window needs these two. By us: nothing new. Our server gets the days as every record, locked.
- **Who may ask the extension:** only `https://vidura.day`, in a tab and not in a frame, and then only with the name that these records gave themselves in this browser. A site cannot see it, and no page is touched: it has no script in pages and no right to any address.
- **It sends nothing over the network,** and its rules (`default-src 'none'`) would not let it.
- **It does not go to the AI.** Sites stand where apps stand, and no request is made from there.
- **One permission more than the issue names: `alarms`.** Without it nobody looks while a page is only read, and a night with the lid closed would count as eight hours. Chrome shows no warning for it.
- **If it fails,** the worst are wrong or missing minutes.

## Weighed

- **Handing over each stretch at once,** today's too. Then a day is a sum that grows, and a page that breaks off between writing and forgetting counts twice.
- **A lock on the list in the extension.** The key would lie beside it.
- **30 seconds without a touch.** Too short for somebody who reads.

## Open

- Firefox. What a browser does its own way stands in one file.
- The Chrome Web Store asks for a fee and gives the extension another name (`EXTENSION` in `packages/phone/src/computer.ts`). That is the owner's to decide.

## What would change our mind

People miss today's sites in Vidura, or the two minutes are wrong for whoever reads long pages.

Held by: `apps/web/e2e/extension.spec.ts` "only the active tab of the one in front counts"
Held by: `apps/web/e2e/extension.spec.ts` "gone from the extension"
Held by: `apps/extension/test/count.test.ts` "no moment counts twice"
Held by: `packages/engine/test/sites.test.ts` "is one minute, and goes to what takes their time"
Held by: `packages/engine/test/sites.test.ts` "no request to a model holds the name of a site"
