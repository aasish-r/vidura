# The iPhone app

The web app's screens in a Capacitor shell, and the Swift for what a page cannot do: the same shape as [Android's](../android/README.md). Swift moves facts and rings bells. It holds no rule about a person's life. What iOS allows stands in [docs/research/iphone.md](../../docs/research/iphone.md).

| File | What it does |
| --- | --- |
| `App` | The start, the one window, files and links from outside |
| `Screen` | The web view, the page's own files and nothing else, the cover in the list of open apps |
| `Rings`, `Bell` | What rings, what was answered, and the next 64 handed to the phone |
| `Inbox` | Facts on their way in, written on a locked phone and read on an open one |
| `Keychain`, `Files` | The three secrets, and how each file of ours is locked |
| `Opening` | Why the app was opened: a reminder, a file, a link |
| `Plugins`, `Passkeys` | The calls of the page |

The page's half is the same file for both phones: [`packages/phone/src/shell.ts`](../../packages/phone/src/shell.ts). What this app cannot do yet it says there: calendar, health, screen time, an ear of its own, a tile. **What rings is one table for both phones,** [`rings.json`](../../packages/phone/test/rings.json): change a rule in Swift or Kotlin and the other one is red until it follows.

## Build

```sh
npm ci --ignore-scripts && npm run build -w @vidura/web && node apps/ios/build.ts      # anywhere
open apps/ios/Vidura.xcodeproj                                                          # on a Mac, Xcode 26 or later
```

Capacitor comes from `node_modules` as source, in the version of the lock file. Its own command-line tool is not used. Xcode reads the folders itself, so a new Swift file needs no change in the project.

`ios.yml` builds and tries it in a simulated iPhone. It is started by hand only (`docs/testing.md`), with `breaks` to break one rule at a time as well.

## Not proven in a simulator

A real Face ID, the keychain behind it, silence and Focus, a locked phone, passkeys, and Photos handing a picture over.
