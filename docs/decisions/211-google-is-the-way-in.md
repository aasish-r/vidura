# 211: Google is the way in

The owner, 27 December 2026: "I only want sign in with google. If google account is compromised then let my app also be compromised." (issue 171). This takes the place of the ways in that anybody sees. The code of those from before stays, switched off by one setting: `way` in `apps/front/google.json`.

**What it is.** A key of 32 random bytes, made on the first device. It lies in the hidden folder that this app has in the person's own Google Drive (`drive.appdata`), and in the locked drawer of each device that signed in. It counts as a lock like a fingerprint's, and opens everything, what is sealed too. Our server has never seen it, and Google has never seen the locked records.

| Weighed | Why not |
| --- | --- |
| The key on paper itself in the folder | Only one of those counts at a time. Whoever has one in a drawer would lose it, and it would have to be confirmed |
| Half of the key with us | Much more to build, and the owner does not want the protection it buys |
| Asking Google each time a lock is needed | People would be sent away to look at one number. So the key stays on the device |

Held by: `apps/web/e2e/world/google-way.spec.ts` "an invite and two taps on the first device", "what is sealed opens with it too", "a device that is shut out", "an answer nobody asked for", "the plain first page, one tap there clears them", "never cleared by this road", "stay where nothing would come in their place", "a new invite begins anew beside it"; `apps/front/test/front.test.ts` "the way in with a Google account"

**What follows from that**
- **Whoever gets into the Google account gets in,** and without that account nothing opens. The page about privacy says both.
- **A lost device knows the key.** So shutting one out goes over Google once: a new key is made, and the old one ends together with the device. A device that is still signed in to that Google account can come back; the page of the device says so.
- **Records from before Google** are cleared away by the same tap, by the owner's word of the same day, on the device and on the server. The page says in one line that what was kept before goes. Only for records that never had a key at Google: its id in the ring begins with `google`, every device signs for the ring, and an id that has gone is still named there. The server is asked for what is newer, and without an answer nothing goes. Nor does anything go where nothing would come in its place: no invite and no key that opens. **A limit:** where a lock from before holds the copy on the server, only that lock may take it away. Then the locked copy stays there.
- **Two vaults, one account:** the newest key is tried first. One that opens nothing any more is passed over and left where it is.
- **To Google and back:** none of Google's scripts is in our page. The leave for the folder comes behind the `#` of `/g`, the one address whose policy lets the page speak to Drive, and the app is loaded afresh afterwards. Google is asked for no name and no address.

**What would change our mind:** Google closes this road (it advises its own script for new apps), or people lose their account and with it everything.
