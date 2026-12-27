# Vidura's extension for Chrome

It counts which website is in front and for how long, and nothing else. Why it is as it is: [decision 220](../../docs/decisions/220-time-on-websites.md).

## Loading it by hand, on a Mac

1. Double-click `vidura-0.1.0.zip`. A folder called `vidura` appears. Put it where it can stay, for example in Documents: Chrome reads it from there at every start.
2. In Chrome, open `chrome://extensions` and switch on "Developer mode", top right.
3. Click "Load unpacked" and choose the folder `vidura`.
4. Click the piece of the puzzle beside the address, and the pin beside "Vidura".
5. Open vidura.day, go to "What Vidura reads", and tap "Connect" beside "Screen time". From now on it counts.

The first whole day is in Vidura on the morning after it. The small window shows today at once. To end it: "On" beside "Screen time", or take the extension away in `chrome://extensions`. Either way what it still held is gone.

## For us

`node apps/extension/build.ts` makes the folder and the zip in `dist`. Tests: `apps/extension/test` without a browser, `apps/web/e2e/extension.spec.ts` in a real Chromium.
