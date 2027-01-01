# Going online

One page for the owner, for the first opening and for every version after it. The order is a script, [`workers/online.ts`](../workers/online.ts), and the workflow **Deploy** starts it. It stops at the first thing that is not right, says what it is, and says what to do.

## The first time

1. **Secrets, by name** ([server.md](server.md), "Secrets"). Vault: `ID_KEY`, `TICKET_KEY`, `OWNER_KEY`, `VAPID`. Relay: `TICKET_KEY`, the same one. GitHub environment `production`: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`. GitHub environment `reading`: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_READ_TOKEN`. The repository itself holds none. `MODEL_KEY` may come later.
2. **Actions, Deploy, `look`.** Nothing is changed. Do this a day before, so that a token that may do too little shows itself in time.
3. **Actions, Deploy, `go`.**
4. **Your own account,** in a browser and on the phone: an invite, a sentence, a key on paper, a second device.
5. **Go back once** ("A bad version is out" in [when-it-goes-wrong.md](when-it-goes-wrong.md)), as long as the only account is yours, and then `go` again.
6. **`MODEL_KEY`,** after a spending limit at the provider: `npx wrangler secret put MODEL_KEY --config workers/relay/wrangler.jsonc`. Nothing is deployed for it. Words that waited are read within an hour.

## Before your click

Deploy first asks whether **exactly this commit** was checked already: whole, green, in this repository, started by hand, on `main` or on the branch that `tools/team/six` makes for this one commit (`tools/safe/green.ts`). Then it takes that result, and its summary names the run. Otherwise, or when GitHub gives no answer, it plays the check itself, on eight machines side by side. The page is built anew each time, beside that. **Without a green check of exactly this commit the job that waits for your click never begins.** So it is about one minute when the check was played before, and under five when it was not. `tools/team/six <commit>` plays it with the others.

**One click.** The vault, the relay and the page go online with it, and the look at the live site follows by itself ([252](decisions/252-one-click-and-no-owner-key.md)).

**The phone app** is signed after its build, its tests, lint and a green check of exactly its commit. The simulated phones are a run of their own, by hand before a major release. When one part is red for a reason that is not ours, *Re-run failed jobs* plays only that part. A run that waits for the click keeps its files for 30 days and holds up nobody: what is signed is the very file that was tested, and nothing is played again. Another commit, or a run without `release`, cannot be signed that way.

## What the script does

| | It looks at | It stops when |
| --- | --- | --- |
| Before | the built page | a file is missing, it was built from another commit, its rules are gone, or a file is too large for Pages |
| | the names of the secrets in both Workers | one is not set |
| | the bucket for files, if one is used | it is not bound, not there, or open to the outside |
| | the size of both Workers, and their limit for processor time | one has more than 3 MB, or no limit |
| | preview deployments | there is one |
| | every address in the settings | it does not lead to our project, or something sends people on |
| | the vaults that are there | this version could not read them |
| | the line "Online now", below | it names another commit than the one that answers. Not when this very version answers already, because a deployment stopped half-way |
| The vault | its version, the key for reminders, a name nobody has, a made-up vault | an answer is not right three times running within two minutes |
| The relay | its version, and a made-up ticket through the front | the same |
| The page | at both addresses: the very page that was built, its rules, its script, the two well-known files; and both Workers once more | the same |
| After | the walk of [`live.ts`](../workers/live.ts) as a made-up person, who comes in without an invite like anybody new, leaves an hour for a made-up browser and is forgotten at the end; at the old address and at the new one, side by side. It begins by itself, holds no secret and waits for no click. While the door is closed it says that no person was looked at, and is red. First every file of the site is held against what was built, byte for byte, at both. Last the app itself comes in at each address with an invite and is told one sentence that only the model can read | any step fails, the sentence is not read,  or something was added to a file on the way |

**The servers always go before the page,** and the script stops before the page when the vault or the relay is not right. The page may need a call that only the new vault knows, and the new servers still answer the page from before. So a page that is newer than its server exists only after going back, or on a phone whose app came early. When it stops in the middle, what is new works with what is older. Mend it and start `go` again: what is there already is put there once more, and nothing is lost by that.

Every answer names the commit that gave it, in the header `x-vidura-version`. To see what runs now: `curl -si -X POST https://vidura-app.pages.dev/v1/ask | grep -i x-vidura`.

## From what is online now

**Online now:** `14143a192bc18278055c6ce4f05d54c877e263e4` (the first release: the open door, only signed in, a share of the AI for each person, medicines for everybody, tags, the Time page, deleting, signing in through the browser, 1 January 2027). Whoever puts another version online changes this line: a test lets the app of that commit and ours share one life ([`beside-online.test.ts`](../packages/engine/test/beside-online.test.ts)).

What stands there since 21 December 2026 was put there by hand before anybody could come in. **No vault made by it can be carried over:** the first tables and the form of a change to a ring were still being worked on. So the script counts the vaults that hold anything.

- **None:** it goes on. A vault that was forgotten has no tables, so nothing half-old stays.
- **Some:** it stops and names the number. If they are only left over from a check, start `go` once more and put that number into `anew`. That deletes them for good, and the vault begins anew. Invites and secrets stay. If one may be somebody's, speak to them first.
- **`anew` is over with the first opening.** From then on the vault names its own version, and Pages remembers the ones before, so the script refuses to delete anything, whatever is typed, also after going back to the old version.

**There is no way back to that version once somebody has an account in the new one.** Tried by hand on 22 December, with the old Workers over the new tables: their devices keep all their records, but nothing is copied and nobody new comes in, until the newer version is there again. Then everything goes on, also what was said meanwhile. The page can go back to "Not open yet" at any time, and then nobody new begins.

From this version on:

- a step of the tables that has run for a person is never changed. A new one is added at the end, and the script stops when that was not kept
- a rule about who may open the records is never made stricter for what is written down already. A new device checks each change from the first one on, so a stricter rule would shut it out for good. After each opening, in a copy of the commit that is online, `node packages/sync/tools/chains.ts <its first seven letters>` writes down ten lives in a browser and on a phone, with invented keys: a device lost and replaced, a key confirmed before and after a second device, somebody shut out. The file goes into `packages/sync/test/chains`, about half a megabyte, and every later version is tried on it. The next deployment stops while it is missing. If every vault of that version is begun anew, which is right only as long as nobody but us has one, `--anew "why"` behind it writes that down instead
- an older version runs over tables with more columns, because whoever writes a row names its columns. Whether going back is safe is said by the step "Is there a way back" of each deployment
- three people with everything a person can have are carried from an older version to this one, forward to a later one and back again, at every check: [`going-online.unit.test.ts`](../workers/shared/test/going-online.unit.test.ts). What the older version left lies beside it as rows, in [`older`](../workers/shared/test/older), so nothing is fetched for it. After a version that brought a new step for the tables, write down one more: `node workers/shared/tools/older.ts <commit>`

## The day of the move to vidura.day

[moving.md](moving.md) says how it works and which rules never end. This is the order. Both addresses are one Pages project, so there is one deployment and not two. **Nobody has to do anything:** whoever uses the old address, or a phone app that calls it, goes on.

| | Do | Look | Back |
| --- | --- | --- | --- |
| 1 | The zone, by the table below | nothing has changed for anybody | set it back |
| 2 | The address. **Done on 23 December, 10:32 UTC** | `curl -i https://vidura.day/.well-known/webauthn` gives 200, JSON, no redirect, and the same line as at the old address | delete the record |
| 3 | The vault has to know the address **before** a page answers there, or whoever opens it can neither come in nor be read. **Done on 23 December, 14:45 UTC,** by hand: `ALSO_HOSTS` is `vidura.day` on the version that is online | a made-up person comes in there and is read | |
| 4 | Merge to `main`. **Deploy**, `look` | its summary says "vidura.day leads to our project, without a redirect" | revert the merge |
| 5 | **Deploy**, `go`: the vault, the relay, the page | three times "answers, and rightly", and both live checks green | "Going back", below |
| 6 | `curl -i` of `/.well-known/webauthn` at both addresses | both 200, and both name `https://vidura.day` and `https://vidura-app.pages.dev` | |
| 7 | The phone app as it is, and the old address in the browser | both open as yesterday. A sentence said on one stands on the other | "Going back" |
| 8 | `https://vidura.day` in a browser: "I have used Vidura before", and your fingerprint. **The first sheet asks for a passkey of vidura.day, and you have none yet. Close it.** The second one is for the old address: use that. If no second one comes, tap once more | your records are there | use the old address |
| 9 | Close the page and open it again. Look at something in *Sealed* | the first tap shows the empty sheet again, the second tap the right one. That stays so: the app offers a passkey only to somebody who has none. New people make theirs at the new address and never see a second sheet | |
| 10 | Only now: invites for `https://vidura.day`, and the next phone app. It calls the new address by itself | the new app signs in and copies | the old address stays, so older apps go on |

**Going back.** Turn the two settings round and deploy: `APP_HOST` `vidura-app.pages.dev`, `ALSO_HOSTS` `vidura.day`. New phone apps and invites then name the old address, and everything that was made at the new one still opens. Three things not to do:

- **Do not leave `ALSO_HOSTS` empty** once step 10 is done. A phone app that calls the new address, and a browser there, could not sign in any more.
- **Do not roll the vault back with wrangler** to before step 5, for the same reason. The page alone may go back: the old address is then whole, and at the new one a passkey of the old address waits.
- **No redirect,** in neither direction.

### What the zone needs

Cloudflare dashboard, `vidura.day`. Exact values. **Set on 23 December:** the address, `v=spf1 -all`, the `_dmarc` record, Always Use HTTPS, TLS from 1.2, the rate limiting rule. Seen from outside that day at 10:40 UTC, **still missing:** `CAA`, `MX`, `*._domainkey`, and the DS record that ends DNSSEC.

| Where | What | Value |
| --- | --- | --- |
| DNS, Records | the address | Type `CNAME`, name `@`, target `vidura-app.pages.dev`, **proxied**. *Set up a domain* in the Pages project makes it by itself. The name has to be joined to the project there as well: the record alone gives an error |
| | no other name | no `www`, no `*`. A page at any name below `vidura.day` could ask for the passkeys of `vidura.day` |
| | who may make certificates | six `CAA` records, name `@`, flag `0`. Tag `issue`: `letsencrypt.org`, `pki.goog; cansignhttpexchanges=yes`, `ssl.com`. Tag `issuewild`: the same three. Cloudflare issues from these and adds others of its own choice without showing them, so fewer would not be stricter |
| | no mail: nobody receives | `MX`, name `@`, priority `0`, mail server `.` |
| | nobody sends | `TXT`, name `@`: `v=spf1 -all` |
| | no key signs | `TXT`, name `*._domainkey`: `v=DKIM1; p=` |
| | whatever claims to come from here is refused | `TXT`, name `_dmarc`: `v=DMARC1; p=reject; adkim=s; aspf=s`. It holds for every name below as well |
| DNS, Settings | DNSSEC | on, under *Manage domains*, `vidura.day`, *Configuration*. It takes a day or two. Then `dig vidura.day DS +short` answers. Without it somebody between a person and the name servers can answer for us, and `CAA` can be passed by in the same way |
| SSL/TLS, Edge Certificates | Always Use HTTPS | **on**. It sends `http` to `https` at the same name, and never to another one |
| | HSTS | **no**. Our own files say it already, for a year, at both addresses, and browsers carry all of `.day` in their list of names that open with `https` only. A second place could only contradict the first |
| | Minimum TLS version · TLS 1.3 | `1.2` · on |
| Security, Security rules | the one rate limiting rule of the free plan | Name `v1`. When *URI Path* *starts with* `/v1/`, as an expression `starts_with(http.request.uri.path, "/v1/")`. Same *IP*, `100` requests in `10 seconds`. Then *Block* for `10 seconds`. The app waits and asks again |
| Security, Settings | Bot Fight Mode · Browser Integrity Check | off · off. They put questions to phones that nobody could answer there |
| | Email Address Obfuscation | off. It writes into our page |
| Speed | Rocket Loader · Speed Brain | off · off |
| Network | WebSockets | on: other devices hear of a change through it |
| | Network Error Logging | **off**. With it browsers send Cloudflare reports about their connection, and our privacy page does not say so |
| Web Analytics | `vidura.day` | **disabled**. For a new site it can be on by itself, and puts a script of theirs into the page. Our rules would stop it, and the deployment would be red: "another page than the one that was built", or "is not the file we built" |
| Rules, Workers Routes | redirects, page rules, routes | none |
| Registration | renew by itself · lock | on · on. Whoever gets the name can ask for every passkey that was made there |

A record of Google's (`TXT`, name `@`) may stand beside `v=spf1 -all`; there is only ever one that begins with `v=spf1`. If the name is to receive mail one day, `MX` and that line change, and nothing else.

## Without a key for the model

The live check is red then, because it asks for a sentence that only the model can read. By hand, with `--no-model` behind it, `workers/live.ts` checks everything else.

Everything works but the answers that a model gives: writing down, plans, money, reminders, copies, other devices. What the device cannot read by itself is kept, and there stands "Kept. I am working from this device alone for now." It asks again after a minute, then after two, and so on up to an hour, and reads the words once the key is there.

## The minutes in between

For a few minutes the servers are newer than the page. A phone app can be older for days, and after going back it can be newer than the server.

| | What a person sees |
| --- | --- |
| The device is older | Copying goes on. A sentence it cannot read by itself is kept: "This app has to be updated before I can read it." Once the page is loaded again and newer, the words are read |
| The device is newer | A sentence is kept: "I am working from this device alone for now." What the vault does not take yet is "Waiting to be copied", with the time of the last copy. Both go on by themselves when the server has followed. After an hour it says that the server has not taken it, and tries on every quarter of an hour |
| Another device wrote in a newer way | "A newer Vidura is needed before anything is copied. Load the page again." |

**No state of copying needs the page to be loaded again,** but for one: a newer Vidura is another program and has to be loaded. Every other one, also "shut out", "forgotten" and "does not fit", is looked at again every quarter of an hour, because a server can be put right: with a lost `ID_KEY` every device is told that it is shut out, and goes on by itself once the key is back.

Nothing is lost in any of them, and nobody has to do anything but load the page again in the first and the last. The first request of a new server may be ended by the runtime. The page sends it again by itself, three times at most, and says nothing about it.

## One look a day

**There** (`there.yml`, `workers/there.ts`) looks once a day by itself and needs no token: both addresses give the page with its rules and every file it names, and the way to the model turns an empty question away by our own word. What is wrong is looked at again a minute later; then the run is red, and that is a mail. **Look** (`look.yml`) sees more, vaults, secrets and previews, and needs a token that only reads. It is off until it has one.

**Actions, Usage**, the last run. It looks three times a day, and a red one is a mail to whoever watches the repository. This is what its lines mean.

| Figure | Something is wrong when | What then |
| --- | --- | --- |
| requests, object requests, rows written | half of the day's limit is gone | [server.md](server.md), "Limits of the free plan" |
| bytes stored, R2 | half is gone | time for a bucket, or for the paid plan |
| vault, processor time | one in a hundred takes more than 200 ms | [server.md](server.md), "Processor time" |
| "Ended by the runtime", `exceededResources` | it is there at all | a request took longer than `limits.cpu_ms`. A device asks again by itself, so nobody loses anything. No honest one comes near that, so look which call it is |
| "Ended by the runtime", anything else | it is there at all | a Worker is broken: "A bad version is out" |
| the relay's clock | it is there at all | [decision 121](decisions/121-the-instructions-stay-warm.md) |
| a preview deployment | it is there at all | delete it at once |

**Look** runs once a day by itself and is a mail when it is red. It changes nothing, and asks whether everything is still there that the next deployment needs: the token, the names of the secrets, no preview, both addresses, vaults that go on, and whether the line "Online now" names what answers. **After each deployment that line is changed on `main`,** or the next Look is red. The bucket is looked at by each deployment and not by Look, whose token has no right to it. It uses the token that only reads, so nobody has to say yes to it. **The token that deploys it cannot see,** because that one lies behind your own yes. So make both on one day with one end: from two weeks before it, Look is red. Every Deploy says how long its own token is good for.

**Once a day in the first weeks, two more places:**

- **Cloudflare, Workers & Pages, `vidura-vault`, Logs,** and the same for `vidura-relay`. Look for `"event":"error"`: there should be none. The line has the call and the place in the code, and never whose it was. Many of `no-proof`, `no-behind` or `no-gap` at once after a new version mean that app and server do not agree. `turned-away` with 429 in great number is somebody in a loop.
- **The model provider's page,** for what was spent. Whoever has used up their share of the day (`PERSON_DOLLARS`) reads the same words as without a key, and so does everybody when `DAY_DOLLARS` is a number and used up.

Not a sign of anything: `no-wait` (a device waits for the other one while they are joined), `no-resting` (no key, or the day's money is gone), `no-code` (a wrong invite).

## How long an account takes

The Worker's own part of making an account, in the runtime on one machine of ours, measured with [`cpu.ts`](../workers/shared/tools/cpu.ts), 16 new Workers for each:

| | The version of 21 December | This one |
| --- | --- | --- |
| The first request a new Worker gets, middle | 9.2 ms | 7.2 ms |
| most | 11.5 ms | 11.6 ms |
| A later one, middle | 1.0 ms | 0.7 ms |

Cloudflare measured at most 8 ms for the older one. So this one should lie a little below that, and the limit is 10. The signatures did not make it dearer: a device signs what it sends after the account is there, and the vault checks that in its own object, which has 30 seconds. It is the first request of a cold Worker that is dear, and not the account. One that is ended is safe to send again: the same invite gives the same vault.

## Only the real thing can tell

- [ ] Whether the token may count the vaults: `look` says it. It needs to read Workers Scripts.
- [ ] Whether `anew` deletes as Cloudflare describes it. Its settings were checked by wrangler and never sent.
- [ ] Whether a token that only reads may list the names of secrets, and whether Cloudflare says when a token ends. The first Look tells.
- [ ] With what number Cloudflare answers a request that it ended. We take every one from 500 on that names no time to come back.
- [ ] Whether the names in Cloudflare's figures are right that Usage asks for: how our Workers ended, their processor time, and R2. The first run says so in words when one is not.
- [ ] The processor time of the first accounts, in the Usage run of that day.
- [ ] A bucket: whether wrangler's words about its public address are still the ones we look for. When they are not, the script stops and does not go on.
- [ ] The move with a real passkey: Google's keeper, Safari, and Windows Hello. Each may show the two sheets in its own way, or only one for each tap.
- [ ] Whether Cloudflare's dashboard takes `.` as a mail server. If not, leave that record out: the other three are the ones that count.
- [ ] A reminder on a real browser, a real fingerprint, and the open line from a phone that changes networks.
- [ ] Going back, once.
