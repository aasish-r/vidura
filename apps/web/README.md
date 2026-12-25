# The web app, which is also the phone app's screens

Vite and Preact with signals. `npm run dev -w apps/web`, then open `/?demo` for Meera's life, in memory. Plain `/` is a person's own records. `/?demo=2026-12-18T07:10` opens it at that moment.

## Adding a screen

1. **Its place** is in the contract (`Go` in `packages/engine/src/api.ts`). `src/routes.ts` gives it an address, and will not compile until it does. Everything sits after the `#`, so no server ever sees which record was open.
2. **Its file** goes in the folder of its area: `src/screens/track`, `notes`, `you` or `first`. It gets `at`, the place.
   Then take its name out of `src/screens/left.ts`. Until then nobody can reach the page: no link, no word in the bar, and its address opens the day. After that `src/app.tsx` does not compile until the page is in `SCREENS`. If the first screen's script grows too large, fetch the area with `import()` when it is first opened.
3. **Its words and figures** come from a view. A screen never works out a total, a date or a sentence. If one is missing, the view gives it.

```tsx
export function HealthScreen() {
  const v = useView('health', {});                       // drawn again by itself when the records change
  return (
    <Page ready={!!v}>
      <BackBar />
      <Title>Health</Title>
      {v?.line && <div class="line"><Voice>{v.line}</Voice></div>}
      {v && <div class="gutter"><GroupHead name="Medicines" /><Rows>{v.medicines.map((r) => <ListRow key={r.id} row={r} />)}</Rows></div>}
    </Page>
  );
}
```

`Page` puts the reader back where they were, moves a screen reader to the first line, and names the window. Draw it at once and fill it when `v` is there: no spinner, no skeleton. A page of one of the four words starts with `<TopBar />`, an opened thing with `<BackBar />`. The say bar is already there.

## The parts

`parts.html` shows them all (`npx vite`, then `/parts.html`).

| File | What is in it |
| --- | --- |
| `parts/frame.tsx` | `Page`, `TopBar`, `BackBar`, `SubWords`, and `wide`, true from 840 px |
| `parts/words.tsx` | `Voice` (Vidura speaking), `Title`, `Said`, `Card`, `Button`, `Pair`, `Undo`, `Segmented`, `Field`, `FootNote`, `Hidden` |
| `parts/rows.tsx` | `DayRow`, `NowRow`, `SleepBand`, `StripRow`, `ListRow`, `TaskRow`, `GroupHead`, `Facts` |
| `parts/drawing.tsx` | `Lanes` and `Lane`, `LineSpark`, `Bars`, `ShareBar` |
| `parts/futures.tsx`, `timetable.tsx` | Two futures with "What changes"; the week |
| `parts/link.tsx` | `To`, a real link to a place |
| `engine.ts` | `useView`, `run` for a command, `status` |
| `screens/keys/gate.tsx` | `useLock`: `ask` opens the lock for one step, `gate` is what to draw meanwhile. `LockOffer` in `devices.tsx` offers a passkey or a paper key |
| `say/` | `send` a sentence; `offer` puts words under what stands in the bar and sends nothing. `draft.ts` is the only place that writes to the bar |
| `parts/rewrite.tsx`, `rewrites.ts` | `useRewrite` and `Rewrite`: words changed where they stand, kept until they are saved or left |
| `parts/words.tsx` | `useRefused`: a refusal under its button. `useInPlace`: focus for what opens where its button was. `Undo`, `Forget` |

## Rules the build checks

- Colours are roles from `docs/design/tokens.json`: `var(--ink)`. A raw colour fails `npm run lint`. Type is `font: var(--type-body)`.
- Text sizes are `rem`. Heights are `min-height`. From about 130% text, `[data-text='large']` stacks what stood side by side.
- Fixed words live in `copy.ts`. What Vidura says comes from the engine.
- No inline script or style tag, and no `innerHTML`: the page's policy refuses them. `style={{ width }}` is fine. A worker's address goes through `ownScript`.
- The first screen's script stays under 90 KB compressed, without the engine (`npm run size`).

## Pictures

Every push to `build/**` draws each screen in Chromium and WebKit: light, dark and 200% text at 390 × 844, and 1360 × 900. It runs axe, checks that nothing is wider than the page, and puts each picture beside the drawn one in `pictures/sheets`. Fetch them with `gh run download <run> -n pictures`. Add a screen to `e2e/screens.ts`, or to the list of its area (`e2e/you.ts`), and it is in all of them. Browsers do not run on the shared laptop.

`e2e/world` walks the whole way in browsers against our real workers in Cloudflare's local runtime, with a stand-in for the model: invites, passkeys (Chromium's virtual ones), linking, sealing, the relay, a server that was put back. `npm run world` in CI, after a build. Its three doors are three ports, so each one is a device of its own. Every browser test imports `test` from `e2e/errors.ts`, which fails on an error that nobody caught.

`e2e/breaks.mjs` breaks one rule at a time in CI and expects its test to fail. A new promise gets a line there.

## By hand: does a browser offer to save a sealed fact?

A sealed fact is typed into a field that shows dots, and a browser may take that for a password. No scripted browser shows such an offer, so a person has to look, on the real address, before testers start. In the Android app the web view is closed to password managers, and a test on the emulator holds that.

Do this in Chrome signed in to a Google account, and in Safari on an iPhone or a Mac with iCloud passwords on. Use a made-up PAN such as `AAAAA0000A`, never a real one.

1. Open Vidura with an invite and make a passkey or a paper key. Open the page Sealed.
2. Choose PAN, tap into the field and type nothing. Is a saved password or a code from a message suggested, or filled in?
3. Type the made-up PAN and press "Seal it". Does the browser offer to save a password, now or in its address bar?
4. Go to Day, then load the page again. The offer often comes only when the page changes.
5. Look in the browser's list of passwords for Vidura's address. Then forget the PAN on the page Sealed.

Nothing offered, filled in or listed: write that down with the browser's version. Anything else is a fault: try `autocomplete="one-time-code"` on that field in `src/screens/keys/sealed.tsx`, and keep it only if the offer is gone and no code from a message is suggested.

## The page about privacy

`privacy.html` is a page of its own: no script, so it can be read before anything else runs, and when nothing does. A site serves it at `/privacy`, the phone app at `privacy.html`; `src/privacy.ts` knows which. Its style sheet gets the tokens from `vite.config.ts`. Every sentence on it must be true of the code as it is. When you change what leaves, what is kept or what is logged, change the page in the same commit.

## The demo

`/?demo` is Meera's life in the real engine, in memory. `src/demo/life.ts` makes up one thing only: the model, because a demo has no account to ask one with. A few sentences have their reading written there. Any other sentence that the device cannot read by itself is kept, and says so. `/?demo=2026-12-18T07:10` opens the next morning, after she has lived the evening. `/?demo=new` is the first minute of somebody with nothing yet, who has not said yes to a model.
