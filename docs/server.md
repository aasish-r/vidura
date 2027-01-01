# The server

Three pieces on Cloudflare. None of them can read a record.

| Piece | Folder | What it does |
| --- | --- | --- |
| Pages project `vidura-app` | `apps/front` | The app's files, two well-known files, and one function that hands `/v1/*` on |
| Worker `vidura-vault` | `workers/vault` | One small database for each person, holding numbered boxes that only their devices can open |
| Worker `vidura-relay` | `workers/relay` | Asks the model. Knows a job's name, masked words and an anonymous ticket, and not who is asking |

The two Workers have no address of their own. Only the front reaches them. The messages are in [`protocol.ts`](../packages/sync/src/protocol.ts), the jobs in [`jobs.ts`](../packages/assistant/src/jobs.ts).

## What the server can see

This is the whole list. A new column in [`tables.ts`](../workers/vault/src/tables.ts) needs a new line here.

**About one person** (in their own database, named by a random-looking id):

- How many boxes were sent, by which of their devices, how large each is, and in which order. Not when each one came.
- How many boxes each device sent today, how many other rows were written, how many holders were let in, how many mailboxes were opened, and the date.
- Which devices, passkeys and paper keys may open the vault: a random id, two public keys, the kind, and which of them let which in. The id of a browser says that it is one. Of a paper key also whether it has been written down, and there is a second list of those that open sealed values. When each of them came or went, to the quarter hour, and whether a browser asked for a new paper key. Nobody could count three days without that. ([085](decisions/085-one-gate-for-who-can-open.md))
- When each device last signed in.
- How many files there are, in how many parts, and how large ([191](decisions/191-a-file-has-its-home-at-the-server.md): since then the app sends them by itself). Boxes and files are padded, so sizes are rough. Of a file that is not whole yet, the date it goes if no more of it comes. With `FILES = "r2"` the bucket also notes when each part came, which the vault itself does not.
- For a browser that may ring: the address of its push service, and for each hour that waits a number that says nothing, its minute, and a locked text, equally long for all. Any device of the person leaves them and takes them away. One that was sent is deleted.
- For a phone that may ring beside another device ([248](decisions/248-a-closed-phone-hears-of-other-devices.md), [262](decisions/262-a-ring-looks-before-it-goes-on.md)): one locked list of what is to ring there, whose length grows in steps of 8 KB, how often it was left, a number that tells the same list from another, whether it is about the next eight hours (used at once and not kept), and a sign that the phone has opened it. The phone asks for it about every quarter of an hour and each time something rings there, so whoever watches the server could see the minutes of its rings. No table keeps them, and a line in the log names nobody. Its address at Google only once `WAKE_KEY` is set, and today it is not.
- Whether several people share it ([212](decisions/212-sharing-between-people.md)), and for a person's own vault how many such groups they have made lately. Not which ones, and not who is in them. It could conclude it, because one phone asks for all of them at the same moment.
- Which parts of an early version were opened for it by an invite, today help with choices ([190](decisions/190-one-switch-in-the-vault.md)). Not whether it uses them. For everybody it is open since 27 December 2026. A vault from before 1 January 2027 may still have the word `medicines`, which means nothing any more ([265](decisions/265-no-switch-before-a-medicine.md)).
- For one that began without an invite: in which hour, for a week, and until when it goes if nothing is ever written in it ([244](decisions/244-the-door-is-open.md)).
- How much of today's share of the AI it has used, one number. It is written over the next day.
- How many model calls of each kind it took tickets for today, and one number for this month: what those tickets weigh together, each kind with a weight of its own. It is written over when the next month begins.

**Before signing in** (one shared database): invite codes as hashes; a locked note for each paper key, and in the vault which holder left it; mailboxes that live ten minutes while two devices meet, and a day for an invite into a group once that is switched on ([279](decisions/279-an-invite-waits-for-a-day.md)). For a day after an invite is used, the server can tell which vault it made. Then that goes. Until midnight UTC, for each network address from which somebody began without an invite, and for the provider's network it lies in: a number made from it with our key and that day's date, and how many began. And one number for the day: what all vaults of the last seven days took of the AI together, if that brake is on.

**For the model:** the masked words, while the call lasts. They are not stored or logged. The day's used tickets are kept until midnight UTC, and a ticket names nobody: it carries a way back to its vault that only the vault's Worker can open, and that looks different on every ticket. The relay hands it over with a price and hears yes or no. For each of three jobs the relay keeps when anybody last asked for it, to ten minutes, for the whole service together.

**Sums** (no person, no id, and no time finer than what is said here; [how it is measured](measuring/how.md)):

- In the relay: for each hour, kind of call, version, model and end: how many calls, tokens, dollars, and how long they took. After eight days the hours of a day become one sum, by the first call or look after that. Days go after 400 days.
- At the door: for each month, how many people stand on which step of use, how many invites were given out and used, by the owner's word for the batch, and how many vaults were forgotten. For a day after an invite is used, its word can still be read beside it. Then that goes.
- What devices say **after a yes**: for each quarter and question, how many yes and how many no, by Android app, iPhone or other browser; and for each month, how many are still here after so many days and how many of them rely on it, by the month they began. Of the questions about a life, one yes or no in four is turned round on the device. The questions about the product go as they are. The whole list of questions is [`counting.ts`](../packages/assistant/src/counting.ts). The relay adds the answer to a number and keeps nothing else of it.
- What somebody **chose to tell us**: the words, the month, whether it is a wish, and where it is used. They go with the third month after they came.

An answer and a wish leave no line in the log. Months go after three years. Nothing is given out before a month is over, no split of people below twenty, no question about Vidura below fifty answers and none about a life below a hundred, and nothing of a quarter in which a question had more answers than there were people. For that the relay asks the vault's Worker for two totals of each month, how many people there were and how many came. It has a way in of its own for this (`People`), with nothing else behind it.

**Cloudflare itself** sees each request's internet address, as any host does. We keep none. The vault uses the address for one minute, to slow down strangers, and what stays for the rest of the day when somebody begins without an invite stands above.

**The log** has one line for a request, with five fields: what happened, the name of the call, the status, how long it took, and the protocol's version. No ids, no addresses, no words. One function writes it ([`log.ts`](../workers/shared/src/log.ts)), and tests read every line. Cloudflare's own request logs and traces are off.

"Forget everything" empties a vault at once. Cloudflare keeps a recovery copy of a database for 30 days, and we cannot switch that off.

## What a request has to show

| Request | Needs |
| --- | --- |
| Make a vault, sign in, find a vault with a paper key, use a mailbox | Nothing but what is in it. Counted by address |
| Read boxes, parts, files and the lists of who may open the vault | A token |
| Everything else: send, fold, forget, let in, take out, leave a note, get tickets | A token, and a signature over this very request by the key of the holder whose token it is |

A browser's change of who may open the vault needs a second signature as well, by a passkey or a paper key, once the vault has one. The time in a change is held against the server's clock.

So whoever steals a token and no key can fetch locked boxes, and can change, delete and use up nothing. Taking that holder out ends the token at once. ([083](decisions/083-a-token-reads-a-key-writes.md))

The signature names the call, the session and the bytes sent.

## Limits for one person

They are in `LIMITS` in [`protocol.ts`](../packages/sync/src/protocol.ts). A day is a UTC day.

| | Most |
| --- | --- |
| Boxes a day, all devices together | 2,000 |
| Other rows a day: parts of a file or a snapshot, files dropped, reminders, notes, changes to a ring | 3,000 |
| New holders a day · mailboxes a day | 7 · 20. One that waits for a day counts as two, and its notes hold 7 KB in all |
| The whole vault · while one device alone can open it · in the first week of one without an invite | 100 MB · 5 MB · 20 MB |
| All changes to both rings, which count towards the vault · one change | 8 MB · 56,500 bytes |
| Groups that one person makes · in the first week without an invite | 8, and one more with each month · 2 |
| What a group may hold · new holders in it a day · model calls | 10 MB · 24 · none |
| Reminders waiting for one browser | 200 |
| Parts in one snapshot · holders in one ring | 200 · 32 |
| Lines open at once, and as many that have not shown a token yet | 20 |

Three things never wait for tomorrow: taking a holder out, switching reminders off, and forgetting everything. Taking a holder out does not wait for room either, and nothing else in the same request goes uncounted with it ([086](decisions/086-a-change-to-a-ring-has-a-known-size.md)). What is on the server already is not written again and costs nothing. Forgetting a vault ends its invite, so the same one opens no second vault with a new day's allowance. Without an invite the next one counts among the new ones of the day. One in which nothing was ever written goes 30 days after somebody last signed in to it.

A paper key counts as a way in once the person has said that it is written down. Until then no second device is let in and the vault stays small. One that nobody confirms ends after a day, when something else opens the vault.

## Settings

| Where | Name | Now | Meaning |
| --- | --- | --- | --- |
| `workers/vault/wrangler.jsonc` | `APP_HOST` | `vidura.day` | Where the app lives. Every sign-in names it |
| | `ALSO_HOSTS` | `vidura-app.pages.dev` | Other addresses that still answer, with spaces between ([moving.md](moving.md)). One that somebody has used is never taken out in a hurry |
| | `FILES` | `r2` | Where locked files sit: in the person's own database, or in a bucket bound as `BUCKET`. See [Files in a bucket](#files-in-a-bucket) |
| | `VERSION`, and in the relay too | empty | Set by the script that puts it online: the commit. Every answer names it in the header `x-vidura-version` |
| | `JOIN` | `open` | **The switch of the door.** `open`: anybody begins after signing in with Google. Any other word: only with an invite. Whoever is in never meets it ([244](decisions/244-the-door-is-open.md)) |
| | `NEW_A_DAY`, `NEW_FROM_ONE`, `NEW_FROM_NET` | 300, 20, 60 | How many may begin without an invite in a day (UTC): in all, from one address, and from one network of the first 48 bits of IPv6. `none`: as many as like. Whatever is no number is 0 |
| | `PERSON_DOLLARS` | 2 | What one person may take of the AI in a day |
| | `FIRST_DOLLARS`, `NEW_DOLLARS` | 2, `none` | Two brakes for a flood, both off: the share of a vault without an invite in its first 24 hours, and what all of the last seven days may take together |
| | `OPEN_FOR_ALL` | `choices` | Parts of the app that are open for everybody who is in, whatever their invite says ([190](decisions/190-one-switch-in-the-vault.md)). A word taken out closes that part again for whoever has no code for it. Medicines do not hang on it ([265](decisions/265-no-switch-before-a-medicine.md)) |
| | `LIMIT_READ`, `LIMIT_WORDS`, `LIMIT_PAPER` | 1000, 200, 200 | Tickets for model calls that one person gets in a day. Only against a loop: `PERSON_DOLLARS` is what holds the cost. A page takes ten or five at a time and loses those it did not use when it is closed |
| | `ratelimits` | 60, 120 and 600 a minute | `BY_ADDRESS`: from one address before signing in, and refused tokens. `BY_LINK`: from one address, looking into a mailbox. `BY_SESSION`: one signed-in device. On IPv6 the first 64 bits are the address. The same numbers stand in `PER_MINUTE` in `protocol.ts`, and [a test](../packages/sync/test/suite.ts) counts them |
| `workers/relay/wrangler.jsonc` | `DAY_DOLLARS` | `none` | What the whole service may spend on models in a day (UTC). `none` since each person has a share; a number stops everybody at once again when it is used up |
| `packages/sync/src/protocol.ts` | `LIMITS`, `TIMES` | | Sizes and times that both sides must agree on |
| `apps/front/android.json` | `certs`, `app` | the final one, none | SHA-256 of the phone app's signing certificate, and the published app that the site offers ([phone-app.md](phone-app.md)) |

## Files in a bucket

R2 gives 10 GB and has a list of its own to pay from, so files no longer fill the 5 GB that all vaults share. The bucket `vidura-files` is made, and the settings here bind it. Whoever runs a service of their own does it in this order:

1. `npx wrangler r2 bucket create vidura-files`. Leave it as it is made: no public address, no `r2.dev` address, no domain, no CORS rule. Only the vault reaches it, through a binding, after it has checked who asks.
2. In `workers/vault/wrangler.jsonc`: `"r2_buckets": [{ "binding": "BUCKET", "bucket_name": "vidura-files" }]`, and `"FILES": "r2"`. The deploy token needs **Workers R2 Storage: Edit** as well.
3. Deploy. The script stops before anything is changed when the bucket is not bound or not there, or has a public address or a domain. Look at the bucket's settings once more: *Public access* has to say that there is none.

- **What lies there:** locked parts and nothing about them. A key is the vault object's id, the file's random id and a number.
- **The switch goes both ways.** Each part is found where it was put. After switching back to `object`, keep the binding for as long as anything lies in the bucket. **Do not roll the vault back past the bucket; mend forward.** A version that does not bind it cannot open what lies there.
- **The list of parts stays in the vault.** Before the first part of a file goes out, the vault notes that it is on its way. A file that is never finished goes by itself after two to three days, in the bucket and in the database.
- **"Forget everything"** asks the bucket for all that lies under this vault's name and deletes it, before the vault itself goes, with the files that lie in it from before the switch. When the bucket does not answer, or is not bound while the list names parts in it, nothing is said to be gone. R2 keeps no recovery copy.
- **A vault that Cloudflare puts back to an earlier day** can list a part that has been deleted since. It is then said to be missing. A part it no longer lists is found by "Forget everything".

Tested with a bucket in Cloudflare's local runtime: every question that is asked of the server, once with files in the bucket and once in the vault, and [what only a bucket can get wrong](../workers/vault/test/r2.workerd.test.ts). Not tried with a real one.

## Secrets

Set with `npx wrangler secret put NAME --config workers/<worker>/wrangler.jsonc`.

| Worker | Name | What it is | If it is lost or changed |
| --- | --- | --- | --- |
| vault | `ID_KEY` | 32 random bytes, base64url. Signs vault ids | **Every vault becomes unreachable. Keep a copy offline** |
| vault, relay | `TICKET_KEY` | Random, the same in both | Today's tickets stop working |
| vault | `OWNER_KEY` | Random, 32 characters or more. Makes invites | Make a new one |
| vault | `VAPID` | A P-256 key as JWK, with its private half. Signs what goes to the maker of a browser ([how it is made](#the-key-for-reminders)) | Each browser that rang asks its maker for a new place the next time Vidura is opened in it. Until then it is silent |
| vault, relay | `COUNT_KEY` | Random, 32 characters or more, the same in both. Reads the sums and what people told us, and opens nothing else | Make a new one. Without it nobody can read them, and counting goes on |
| vault | `USE_STEPS` | The owner's weights and steps of use, as JSON: `read`, `words`, `paper`, `at` (the first is 1) | Without it only "took a ticket this month" or not is counted |
| vault | `WAKE_KEY` | **Not set.** The key of a service account at Google that may send messages to our app, as Google's JSON ([262](decisions/262-a-ring-looks-before-it-goes-on.md)) | Without it Google wakes no phone, and each looks by itself |
| relay | `MODEL_KEY` | The model provider's key | The relay answers "resting", and the app works without a model |

### The key for reminders

It is made and set in one step, and never shown. The vault has to be there already:

```sh
node -e "crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']).then((k) => crypto.subtle.exportKey('jwk', k.privateKey)).then((j) => process.stdout.write(JSON.stringify(j)))" | npx wrangler secret put VAPID --config workers/vault/wrangler.jsonc
```

`Deploy, look` says whether it is set, and the deployment asks the vault for its open half and stops when that is no key. Nothing else is needed for rings in a browser: no account at Google, and no switch.

Before setting `MODEL_KEY`, set a monthly spending limit at the provider. With `DAY_DOLLARS` at `none` it is the only stop for all together.

## Deploying

Only from `main`, with the **Deploy** workflow. [going-online.md](going-online.md) is the page to it. It runs all checks and builds in a job without a secret. Then a script ([`online.ts`](../workers/online.ts)), beside which only wrangler runs, looks at everything first and puts the vault, the relay and the page online, with a question to the real address after each. Last, a job that holds only the owner's key walks through the live service as a made-up person ([`live.ts`](../workers/live.ts)). `look` does only what comes before and changes nothing. Which job may hold which secret is written down in [`tools/safe/workflows.ts`](../tools/safe/workflows.ts), and `npm run check` fails when a workflow does something else.

**Never make a preview deployment of the Pages project.** A preview lives at `something.vidura-app.pages.dev`, below the real address, and a page there can use a real person's passkey. [`move.mjs`](../apps/front/test/move.mjs) shows it in Chromium. Keep the project unconnected to Git, because the connection makes previews by itself. If one exists, delete it at once: `npx wrangler pages deployment delete <id> --project-name vidura-app`.

A real deployment has an address of its own there too, and keeps it. So the workflow takes all but the last two down.

The workflow needs a GitHub environment named `production`, limited to `main`, with these secrets:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`: an account token with **Workers Scripts: Edit** and **Cloudflare Pages: Edit**, for this one account, and nothing else. With `FILES = "r2"` also **Workers R2 Storage: Edit**. A token cannot be limited to one Worker, so it could also change the account's other projects. A token made in somebody's own profile, with the same rights and for this one account, works too.

No workflow uses `OWNER_KEY` any more (decision 252), so it can be taken out of that environment. It stays a secret of the vault, for invites that are made by hand.

The **Usage** workflow needs `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_READ_TOKEN`, a second token with **Account Analytics: Read**, **Cloudflare Pages: Read** and **Workers Scripts: Read** and nothing else: no right to R2, also with a bucket. Both are secrets of a GitHub environment named `reading`, limited to `main` and without a reviewer, and not of the repository. Make the environment before the token is put in. The workflow **Look** uses it once a day, and **Deploy** too, to look whether there is room.

When something goes wrong, start with [when-it-goes-wrong.md](when-it-goes-wrong.md).

By hand, from a clean and newest `main`: `npm run check`, `npm run build --workspace apps/web`, `npm run build --workspace apps/front`, then `node workers/online.ts --look`, and the same without `--look`.

To make invites:

```sh
OWNER_KEY=... node workers/invite.ts https://vidura.day 5 14     # five codes, good for 14 days
OWNER_KEY=... node workers/invite.ts https://vidura.day 50 14 forum     # the same with a word for the batch, to see later how many of them came
```

Nobody needs an invite while `JOIN` is `open`. When help with choices is taken out of `OPEN_FOR_ALL`, an invite opens it for one person ([190](decisions/190-one-switch-in-the-vault.md)):

```sh
OWNER_KEY=... node workers/invite.ts https://vidura.day 1 14 "" choices     # for one person
```

Open that link once on a device that is in the vault already, or make a new vault with it.

Do not give a batch of one a word: it would name somebody. The word `check` is for our own checks, which are counted nowhere.

To read the sums, for the owner's page: `COUNT_KEY=... node workers/sums.ts https://vidura.day sums.json`, and with `words` behind it what people told us. [`sums.example.json`](../workers/sums.example.json) shows the file with invented numbers.

## Limits of the free plan

The account is on the paid plan since 23 December 2026, so nothing stops at these numbers any more. They are kept as our own warning: **Usage** still looks at half of them. What ends a request now is "Processor time", below.

They are counted for the whole Cloudflare account, which has other projects. A day is a UTC day.

| | A day | A normal person uses about ([R1's estimate](research/r1.md)) |
| --- | --- | --- |
| Requests | 100,000 | 40 |
| Rows written | 100,000 | 140 |
| CPU time for a request | 10 ms | below 8 ms, see below |
| Storage | 5 GB in all | 8 MB a year, and files |
| R2, if files lie there | 10 GB in all; a month 1,000,000 writes and 10,000,000 reads; deleting is free | files; 1 for each part written or read |

Rows written, counted in Cloudflare's runtime and checked by [a test](../workers/vault/test/rules.workerd.test.ts):

| Step | Rows |
| --- | --- |
| Push one box · again after a lost answer · 100 boxes | 2 · 0 · 101 |
| Pull | 0 |
| Fold 102 boxes into 6 parts | 117 |
| Sign in | 1 |
| Let in or take out a holder | 3 or more |
| Some tickets, ten at most | 2 |
| One model call | 3, and one more after others were turned away · 2 in the vault, for the share of the day |
| The first visit of a month, or another step of use | 1 more in the vault, and 1 or 2 at the door |
| An answer about use · words | 2 · 3, with their ticket |
| A reminder · the next one due | 1 · 2 |
| One part of a file · in a bucket, the first of several, one between, the last · forget one of three parts | 2 in the vault itself · 3, 2, 3 · 4 |
| A file of one part, in a bucket, as it is now. One more when it is the first that waits | 4 |
| Open a mailbox · leave a note · fetch one | 2 · 1 · 0 |
| A stranger with a made-up id, code or ticket | 0, and no database is made |

CPU time, measured on the live service on 21 December 2026 with about 80 calls, before requests were signed. Making a vault was held against that version since, and takes a little less now ([going-online.md](going-online.md), "How long an account takes"). The 10 ms count for the Worker. For the database behind it Cloudflare [allows 30 seconds](https://developers.cloudflare.com/durable-objects/platform/limits/).

| Step | In the Worker, most | In the database, middle and most |
| --- | --- | --- |
| Make a vault | 8 ms | 1 and 2 ms |
| Sign in | 1 ms | 3 to 6 ms |
| Push 100 boxes | 1 ms | 9 and 11 ms |
| Pull | 1 ms | 1 and 7 ms |
| Store 1 MB, as a file or a part of a snapshot | 2 ms | 6 and 9 ms |
| Ask the relay (without a model yet) | 1 ms | |

### Processor time

`limits.cpu_ms` ends one request, one message or one alarm that takes longer. **Vault: 5,000. Relay: 1,000.** The vault's holds for its Worker and for each database. Waiting, for the model or the bucket, does not count. Without the two lines Cloudflare ends a request only after 30 seconds.

Measured on 23 December 2026 with [`heaviest.ts`](../workers/shared/tools/heaviest.ts), in the local runtime, each request as large as our own rules let it be. All parts of the service are counted together, so each of them takes less:

| Request | Processor time, most |
| --- | --- |
| The end of a fold that takes 86,000 boxes away, in a full vault | 212 ms |
| Sixteen of the largest changes to the rings, in one request | 70 ms |
| 100 boxes of 38 KB, near the 4 MB of one request | 34 ms |
| Forget everything | 30 ms |
| A part of a file, 1 MB | 28 ms |
| Sign in to a full vault that slept | 18 ms |
| The relay: the first question of a new Worker · a later one | 23 ms · 7 ms |

So the limit lies more than twenty times above the dearest request, and forty times for the relay. Cloudflare's machines were about as fast as ours when both measured the same call. A device whose request was ended asks again. Whoever makes a request larger in `LIMITS` measures again.

Few samples: watch the real figures as people come. The **Usage** workflow looks three times a day and fails when half of a limit is gone. Then: look at which project it is; if it is a stranger with a loop, wait for midnight, since vaults are safe and the app works offline; if it is real use, move to the $5 plan.
