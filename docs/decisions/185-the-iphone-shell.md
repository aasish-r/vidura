# 185 The iPhone app is the same page in a second shell, and iOS keeps its locks

For [#139](https://github.com/aasish-r/vidura/issues/139). What iOS allows, with a source for each: [research/iphone.md](../research/iphone.md).

**Decision.** The web app in a Capacitor shell, as on Android ([030](030-the-phone-is-the-web-app-in-a-kotlin-shell.md)). The page's half is one file for both phones (`packages/phone/src/shell.ts`), and what rings is one table that both are held to.

**What differs from Android, and why**

- **The next 64 rings are handed over beforehand.** iOS runs no code of ours when something rings, and keeps the soonest 64. The list is written anew when the page writes it, after each button, and when the app comes to the front.
- **The locked screen.** Where the phone hides words while it is locked, they go along and "A reminder, 16:21" stands in their place. Where it shows them also when locked, only that line is handed over.
- **No cipher of ours.** iOS locks each file by its class. What comes in can be written on a locked phone and read only on an open one, which took a key of our own on Android. The three secrets lie in the keychain, open only on an unlocked phone, and stay on this one. The sealed one asks for a face or a finger each time and is gone with a new one ([031](031-keys-on-the-phone.md)).
- **Capacitor's file server is not used.** It would hand the page any file that the app can read. Ours knows the page's own files.
- **A first start clears old keys.** They may outlive an app that was deleted. Only where there is neither our mark nor a store of the web view.
- **"Forget everything" names each thing,** because iOS has no call that empties an app: what rings, the keys, the page's store, our files, the clipboard. Then the app closes.

**The four questions**

1. *Newly readable:* iOS holds the words of the next rings in its own store.
2. *By whom:* somebody with the unlocked phone, who can read the records as well.
3. *What stops the others:* the two texts above, and buttons that ask for an unlocked phone.
4. *If that fails:* the words of a reminder are read. The records stay shut without their key.

**Weighed**

1. *A shell of our own, without Capacitor.* The page needs three calls of it, so some hundred lines would do. Fewer lines of others in the app, and one more thing that only we keep in order. Not now: Android has it, and one bridge for both is worth more.
2. *SwiftUI.* Every screen is built twice.
3. *Only the web app on the Home Screen.* It cannot ring without a server that knows when.
4. *AlarmKit for what matters most.* It sounds on a silent phone too, from iOS 26 and with a question of its own. A later choice of the lead's.

**New in the app:** `@capacitor/ios`, in the version of Android's, as source from the lock file.

Held by: `apps/ios/test/shell.test.ts` "every key stays on this phone"

**What would change our mind.** Somebody with more than 64 rings waiting who misses one. Or Capacitor's next version, if our own files can no longer stand in the place of its server.
