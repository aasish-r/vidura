# 211: Google is the way in

The owner, 27 December 2026: "I only want sign in with google. If google account is compromised then let my app also be compromised." (issue 171). This takes the place of the ways in that anybody sees. The code of those from before stays, switched off by one setting: `way` in `apps/front/google.json`.

**What it is.** A key of 32 random bytes, made on the first device. It lies in the hidden folder that this app has in the person's own Google Drive (`drive.appdata`), and in the locked drawer of each device that signed in. It counts as a lock like a fingerprint's, and opens everything, what is sealed too. Our server has never seen it, and Google has never seen the locked records.

| Weighed | Why not |
| --- | --- |
| The key on paper itself in the folder | Only one of those counts at a time. Whoever has one in a drawer would lose it, and it would have to be confirmed |
| Half of the key with us | Much more to build, and the owner does not want the protection it buys |
| Asking Google each time a lock is needed | People would be sent away to look at one number. So the key stays on the device |

Held by: `apps/web/e2e/world/google-way.spec.ts` "an invite and two taps on the first device", "what is sealed opens with it too", "a device that is shut out", "an answer nobody asked for", "whoever adds the account finds them on the next device", "gets no second key beside them", "stay whatever goes wrong", "no other folder gets a key for them", "a new invite begins anew beside it"; `apps/front/test/front.test.ts` "the way in with a Google account"

**What follows from that**
- **Whoever gets into the Google account gets in,** and without that account nothing opens. The page about privacy says both.
- **A lost device knows the key.** So shutting one out goes over Google once: a new key is made, and the old one ends together with the device. A device that is still signed in to that Google account can come back; the page of the device says so.
- **Records from before Google** stay. The page You has the button for them, which puts a key into the folder and beside the ways they have. Not where Google opened them once (then it is another account), and not in a folder that opens other records, because a new device goes into the newest and would never see those. For one version, on 27 December 2026, the same tap cleared them away instead, by the owner's word, so that the owner could begin anew without clearing by hand. That is out again: a used invite counted as something that comes in their place, and nobody has such records any more.
- **In a browser nothing asks before something sealed is shown.** The key lies in that browser's drawer, so whoever sits at an open one sees everything. The owner wants one simple way in and knows this; the page about privacy says it.
- **Two vaults, one account:** the newest key is tried first. One that opens nothing any more is passed over and left where it is.
- **To Google and back:** none of Google's scripts is in our page. The leave for the folder comes behind the `#` of `/g`, the one address whose policy lets the page speak to Drive, and the app is loaded afresh afterwards. Google is asked for no name and no address.
- **Since 31 December 2026 nobody gets in without it,** also where records lie on the device already ([237](237-nobody-in-without-signing-in.md)).

**Since 31 December 2026 whoever has no records begins them with the button, without an invite** ([239](239-the-door-is-open.md)). Another account than last time therefore begins empty records, and the page after it says so.

**What would change our mind:** Google closes this road (it advises its own script for new apps), or people lose their account and with it everything.
