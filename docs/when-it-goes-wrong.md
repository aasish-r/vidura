# When it goes wrong

One page for the owner. Find the heading, start at step 1, and write down the hour of each thing you do. What the keys are is in [server.md](server.md).

**Three rules for every case.** Stop the harm first and look for the reason afterwards. Use a device and a network you trust. Tell people what happened in plain words, also when it is only possible and not proven.

**What stays safe in all of them:** the server has no key to anybody's records. Whoever takes the server or its keys gets locked boxes, and what [server.md](server.md) lists under "What the server can see". The one exception is below under "The Cloudflare account".

**Which version somebody has** stands at the foot of "What leaves": seven letters, the first of its commit. Our last ten mistakes on a device are noted there and nowhere else. **For now nobody can get at them:** they stood in the file from "Give me everything", which is out of the app. So ask what they did, at what hour, and what stood on the page.

## A key of the server is lost or stolen

You notice it by: a mail from GitHub that a secret was found, the workflow **Usage** in red, invites you did not make, or a laptop that is gone.

New random keys: `openssl rand -base64 32 | tr '+/' '-_' | tr -d '='`. Set one with `npx wrangler secret put NAME --config workers/<worker>/wrangler.jsonc`. It holds at once, without a deployment.

| Key | What a thief could do | Do this, in this order | What it costs people |
| --- | --- | --- | --- |
| `OWNER_KEY` | Make invites, and so vaults that cost us storage. Not enter anybody's | Set a new one in the vault, and use it for new invites | Nothing. Invites that are out still open |
| `TICKET_KEY` | Spend our day's money for the model. Not learn anything | Set the same new one in the relay and then in the vault, one right after the other | Sentences wait for a minute or two and are then read |
| `MODEL_KEY` | Spend money at the provider. Read nothing of ours, since no answers are kept | **Revoke it at the provider first.** Look at the spending there. Make a new one with a limit, and set it in the relay | Until the new one is there, Vidura reads by itself and says that the rest waits |
| `VAPID` | Send a browser a reminder it cannot open | Set a new one in the vault ([how](server.md#the-key-for-reminders)) | Each browser is silent until Vidura is opened in it once. Phones ring by themselves and notice nothing |
| `ID_KEY` | Knock at the door of the vault service at our cost. Not open a vault or a record | **Lost:** put back the copy that you keep offline. **Stolen:** leave it, look at **Usage** each day, and speak to the lead. Changing it in a hurry shuts everybody out ([server.md](server.md)) | Until it is put back every device says that it was shut out. Afterwards each goes on by itself within a quarter of an hour |
| `CLOUDFLARE_API_TOKEN` | Put a changed app online | Treat it as "The Cloudflare account" below, from step 2 | See there |

## The signing key of the phone app

You notice it by: the file or its password is not where it should be, or an app with our name that we did not make.

**Lost, not stolen.** Installed apps go on working, but no update can be installed over them. If the copy is gone too: a new key, a new app beside the old one, and each person brings the records over with "Let another device in" before removing the old app.

**Stolen.** Somebody can build an app that a phone takes for an update of ours, if they get a person to install it.

1. Take the app away ([phone-app.md](phone-app.md), "Back"), then the certificate out of `apps/front/android.json`, merge to `main`, deploy. From then on Vidura's address no longer vouches for apps signed with it, so they get no passkey.
2. Take the three secrets out of the GitHub environment `signing`.
3. Make a new key on a device you trust, and a proof that it follows the old one: `apksigner rotate --out proof --old-signer --ks old.keystore --new-signer --ks new.keystore`.
4. Sign the next version with both and the proof (`--lineage proof --rotation-min-sdk-version 31`), register the new key at Google, put the new certificate into `apps/front/android.json` and `apps/android/registered.json`, deploy, and send the app out.
5. Tell people to update only from the place they know, and what a false app could have seen.

It costs people the phone's passkey between step 1 and the update. The app itself goes on, because its keys lie in the phone.

## An account is taken over

**GitHub.** You notice it by a mail about a new sign-in, a new key or a push you did not make.

1. From a trusted device: new password, look at the second factor and the recovery codes, end all other sessions, remove unknown keys, tokens and apps (Settings, Applications).
2. Look at the last commits on `main`, the last runs of **Deploy** and **Android**, and the repository's collaborators and environments.
3. Replace every secret that GitHub holds: the Cloudflare tokens, the model key for the tests, the signing key (above).
4. If something foreign was deployed: "A bad version is out", and then step 3 of the next part.

**The Cloudflare account.** You notice it by a mail about a sign-in, a deployment you did not start, or the live check failing. This is the worst case: whoever controls what a browser is served can read what that browser opens, while it is open. The phone app carries its own files and is not touched.

1. New password, second factor, end all sessions (My Profile), remove unknown members.
2. Take back all API tokens. Make the two that [server.md](server.md) lists anew.
3. Look at the versions of both Workers and of the Pages project. Write down since when a foreign one was there. Then deploy `main`.
4. Set new keys for everything in the table above, except `ID_KEY`.
5. Tell everybody who used a browser in that time: which hours, that what they opened then may have been read, to take that browser out under "Devices", and to join it again. Sealed facts opened in those hours count as read.

**The model provider.** Revoke all keys there, new password, new key. Masked sentences are not kept there for us, so there is nothing to look up.

**The mail address** that these accounts use comes first of all: whoever has it can reset the others.

## A bad version is out

You notice it by: **Deploy** that stops, its live check, a red **Usage**, people who write, or your own phone. When **Deploy** stopped, its summary names the part that is not right and the way back for it.

1. **Is there a way back?** The run of **Deploy** that brought the bad version says it, in its summary. If it says **"there is no way back"**, skip steps 3 to 5: whoever has opened the new version once can open nothing in the older one until a newer one is there again. Nothing is lost, but everybody stands in front of a closed door. Take out the bad part instead, leave the raised number and its step as they are, and publish that. The numbers are `STEPS` in `packages/engine/src/saved.ts`, `FORMAT` in `packages/sync/src/format.ts` and in `packages/core/src/schema.ts`, `v` of a ring change in `packages/crypto/src/rules.ts`, and the steps in `workers/vault/src/tables.ts`. By hand: `node tools/safe/back.ts <the commit before>`.
2. **Can it lose or show records?** Then go back first and ask afterwards. If not, a mended version is better than going back.
3. **The page:** Cloudflare, Workers & Pages, `vidura-app`, Deployments, the one before, "Rollback to this deployment". Two are kept. Never a preview.
4. **The Workers,** if they were changed: `npx wrangler rollback --config workers/<worker>/wrangler.jsonc`. If the bad version added a step for the tables, going back needs the lead. **Never roll the vault back past the version that first bound the bucket;** mend forward ([server.md](server.md#files-in-a-bucket)). **To what stood there before the first opening there is no way back once somebody has an account** ([going-online.md](going-online.md)). Which version answers now stands in the header `x-vidura-version`.
5. **The phone app** cannot go back: Android takes no lower number. Take it away first ([phone-app.md](phone-app.md), "Back"). Revert the change on `main`, and the next build is the old code with a higher number. Where there is no way back, the old code refuses the records on the phone too: then step 1 holds here as well.
6. Revert the bad part on `main` in any case. Otherwise the next deployment brings the fault back.

It costs people this: a browser that has the bad version fetches the mended one the next time Vidura is opened or come back to, and shows it then or at the load after that ([251](decisions/251-the-newest-version-arrives-by-itself.md)). Say so when you write to them. Records are kept on each device, so nobody loses words because of going back.

**So that there is always a way back:** a step for the tables, or a raised number, goes out alone, one release before the code that needs it.

## Somebody reports a weakness

It comes to **Security, Advisories** of the repository ([SECURITY.md](https://github.com/aasish-r/vidura/blob/main/SECURITY.md)).

1. Answer within a day: thank them, say when they will hear more, and ask them to keep it to themselves until it is mended. Promise nothing else.
2. Nothing in public: no issue, no line on the board. Give it to the lead, who tries it and says how heavy it is.
3. Critical or high: stop invites and joining: `JOIN` to `invite` in `workers/vault/wrangler.jsonc`, and deploy. If records can be read or lost through it now, take the page back to a version without it.
4. Mend it with a test that fails before. The commit says what the code does now.
5. Deploy, and look whether it still works on the live service, with an account of your own.
6. Tell people if anything of theirs could have been seen. The law may ask for a notice within three days, in Europe and in India: ask somebody who knows it on the first day, and not on the third.
7. Then publish the advisory and thank the reporter by name if they want that.

## What has been tried, and what has not

| Step | Tried |
| --- | --- |
| `OWNER_KEY`, `TICKET_KEY` changed; `ID_KEY` put back from its copy | Yes, in Cloudflare's runtime on our own machines, at every check: [`change.workerd.test.ts`](../workers/vault/test/change.workerd.test.ts) |
| The relay without `MODEL_KEY` | Yes: [`resting.workerd.test.ts`](../workers/relay/test/resting.workerd.test.ts) |
| A new signing key that follows the old one, steps 3 and 4 | Yes, with keys made for it and our own app: Android's tool accepts the result from Android 12 on. Not installed over the old app on a phone |
| A changed certificate, or none, in `android.json` | Yes, the file that is made: [`front.test.ts`](../apps/front/test/front.test.ts). Not on a phone |
| The order of going online, with each part failing once, and Cloudflare played | Yes, at every check: [`online.unit.test.ts`](../workers/shared/test/online.unit.test.ts) |
| Going back to a version before one that added columns, with three people in it | Yes, at every check: [`going-online.unit.test.ts`](../workers/shared/test/going-online.unit.test.ts) |
| Whether there is a way back, for each of the five numbers | Yes, the check: [`back.test.ts`](../tools/safe/test/back.test.ts). What happens without one was tried in Chromium and WebKit for the tables on the device: a closed door, and everything there again with the newer version. For the records, what is sent and the ring it was only read |
| Going back to an earlier page or Worker, new tokens, new `VAPID`, the accounts | **No.** They need the live service. Try going back once before the first invite is sent |

## Get ready now

- [ ] A copy of `ID_KEY` and of the signing key with its password, offline, in two places.
- [ ] A second factor for the mail address, GitHub, Cloudflare and the model provider, and their recovery codes on paper.
- [ ] A spending limit at the model provider.
- [ ] The GitHub environments `production` and `signing`: only from `main`, and only after your own yes ("Required reviewers").
- [ ] A way to reach everybody who has an invite. Vidura itself keeps no address of anyone.
- [ ] Going back tried once.
