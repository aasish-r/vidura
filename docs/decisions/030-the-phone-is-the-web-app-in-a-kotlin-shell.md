# 030: The phone is the web app in a Kotlin shell

**Proposed by R3. For the lead to accept.** Evidence: [`docs/research/r3-phone.md`](../research/r3-phone.md).

**Choice.** The Android app is Capacitor 9 with the web app's screens packed inside. It uses the web's database engine: encrypted SQLite in WebAssembly, in a worker with the shared core. Kotlin does what a page cannot, and holds no product rules. The two meet at an inbox (facts in) and an agenda (what to show, and when).

**Options weighed**

1. Expo and React Native. Better lists and gestures. On the Pixel 7 it started faster (249 to 307 ms, against 481 to 562) and dropped fewer frames. But every screen would be redrawn from HTML, its web database has no full-text search as shipped, and the app is seven times larger.
2. Kotlin Compose. The best feel. Every screen is built twice, and an iPhone app starts from nothing.
3. Capacitor with native SQLite. It works and is our fallback. With equal caches it is equally fast, but it puts a bridge between the core and its data, and makes a second database layer.
4. Capacitor with the web's engine. Chosen.

**Why.** One set of screens, one core and one database layer for web and phone. Speed did not decide it: both were fast enough on the phone. We accept a start about a quarter of a second slower to build each screen once.

**What would change our mind.** On the Pixel 7: scrolling that feels wrong by hand, or a say bar that jumps with the keyboard, after a week of trying to fix it (then Expo). A failed crash test, or a count that differs from the vault (then native SQLite).
