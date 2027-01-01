# Moving to vidura.day

**Since 1 January 2027** nobody comes in with a passkey, a key on paper or a code any more ([270](decisions/270-the-older-ways-in-go.md)). What this page says of them holds for accounts from before Google: on a device that is in, their old lock still opens what it opened, so both addresses and the rules below stay.

A passkey belongs to one address, and so do a browser's stored keys. So a move is done with both addresses answering, and the old one is kept for as long as any passkey made there is in use.

**What moves by itself:** every vault, every file, every session on a phone. Neither the vaults nor the bucket of files know the address, so nothing about them changes. **What people do:** nothing, if they stay at the old address. At the new one they come in with the passkey they have. The app offers to make one only to somebody who has none, so an old passkey stays the one in use, and the old address has to stay for it.

**Who does not move by themselves:** a person without an invite. Their records are in one browser, at the old address, and nowhere else. A browser gives them to no other address, and the app cannot take a saved copy back in yet. At the new address such a person meets an empty Vidura and may think that everything is lost. Nothing is: it is all still at the old one. The steps below have a part for them (step 8).

**The order for the day, what to look at, how to go back, and every value for the zone** stand in [going-online.md](going-online.md), "The day of the move to vidura.day". Here is why.

## Before

1. Own `vidura.day` and add it to the same Cloudflare account. The free plan is enough.
2. Choose a quiet hour. Nothing stops working during the move, but people may ask you questions.

## The steps

1. **Join the name to the project.** Cloudflare dashboard → Workers & Pages → `vidura-app` → Custom domains → Set up a domain → `vidura.day`. Wait until it says *Active*. The app now opens at both addresses, and nobody can sign in at the new one yet.
2. **Change two settings** in `workers/vault/wrangler.jsonc`, merge to `main`:

   ```jsonc
   "APP_HOST": "vidura.day",
   "ALSO_HOSTS": "vidura-app.pages.dev",
   ```

   The vault then takes sign-ins from both. The front's build reads the same two lines and writes both addresses into `/.well-known/webauthn`, which is how the old address allows the new one to use its passkeys. The app gets the same list. A browser's sheet asks for one address at a time, so for somebody who comes in the app asks for a passkey of its own address first and then for one of the other. It keeps in mind which one answered until the page is closed.
3. **Deploy**: Actions → Deploy → Run workflow, on `main`.
4. **Check the files.** Both must answer 200, as JSON, without a redirect, and name both addresses:

   ```sh
   curl -i https://vidura-app.pages.dev/.well-known/webauthn
   curl -i https://vidura.day/.well-known/webauthn
   ```

5. **Try it yourself** with your own passkey: open `https://vidura.day`, "I have used Vidura before", close the first sheet, touch the reader for the second, and see your records.
6. **Add the firewall rule** the old address could not have: dashboard → `vidura.day` → Security → a rate limiting rule for paths that start with `/v1/`, 100 requests in 10 seconds from one address, block. The free plan includes one such rule.
7. **The phone app**: release a version that calls `https://vidura.day`. Older versions keep working, because the old address still answers.
8. **The people without an invite.** The server knows nothing of them, so the app itself has to tell them. Two lines go out on the day of step 3. They are existing kinds of line and no new screen. Their words and places are for the design lead to settle. **They are not settled, so they are not in this version.** On 23 December 2026 nobody but the owner is known to have records, and the owner has an account.
   - **At the old address:** where Vidura lives now, and that the records on this device stay here until an invite gives them a locked copy.
   - **On the first page at the new address, while the move lasts:** one plain link to the old address, for somebody who has records there.

   To somebody who asks: "Your records are at the old address, in the browser you used. Go on there. With an invite they get a locked copy, and then they open at the new address too." They must not clear that browser's data or give up the old icon before that.

## Rules that do not end

- **Never put a redirect on the old address.** Browsers and Android do not follow one for `/.well-known/`, and every old passkey would stop working.
- **Never delete the Pages project or give its name up.** Whoever takes the name can ask for the passkeys made there.
- **Never make a preview deployment**, at either address.
- Take `vidura-app.pages.dev` out of `ALSO_HOSTS` only when nobody uses it any more. The server cannot tell: it does not know at which address a passkey was made.

## If step 5 fails

Some browsers do not know about related addresses (Firefox before 152), and some password managers get them wrong. The old address still opens the vault. Link the new address from there like a second device, or use the phone, or the paper key.

To undo the move, turn the two settings round and deploy: the old address in `APP_HOST`, the new one in `ALSO_HOSTS`. Whatever was made at the new address goes on. With `ALSO_HOSTS` empty, passkeys made there would rest, and a phone app that calls the new address could not sign in.

## How this is tested

- [`move.mjs`](../apps/front/test/move.mjs), in GitHub Actions: a passkey made at the old address gives the same two secret values at the new one, once the two settings have changed and not before, and the app's own code finds it there. The same with the settings turned back. Another site is refused.
- [`move.workerd.test.ts`](../workers/vault/test/move.workerd.test.ts): with the two settings changed, a device signs in from either address, and from no other.

Not tested: real fingerprint readers, Safari, and password managers.
