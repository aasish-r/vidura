// The one way from a screen to the engine. Screens watch views, run commands and say sentences.
import { signal } from '@preact/signals';
import type { Command, Done, Engine, In, Out, Status, ViewName } from '@vidura/engine';
import { useEffect, useState } from 'preact/hooks';
import { COPY } from './copy.ts';
import { demoAt, forgetDrawer } from './keep.ts';
import { phone } from './phone.ts';

export const status = signal<Status | undefined>(undefined);
/** The engine could not be started. The records are untouched; the page says so and offers to try again. */
export const failed = signal(false);

let started: (e: Engine) => void;
/** Screens may ask before the engine is there. Their questions wait here, and the page is drawn meanwhile. */
export const engine = new Promise<Engine>((resolve) => { started = resolve; });

/** Has this browser promised not to clear the records by itself? undefined: not known yet, or nothing is kept so far. The phone's shell never clears them. */
export const promised = signal<boolean | undefined>('Capacitor' in globalThis ? true : undefined);
/** Only a page can ask for that: a worker has no such call. Firefox puts the question to the person, so there it is asked from a button that says why. */
export async function askToKeep() { promised.value = await navigator.storage?.persist?.().catch(() => false) ?? false; }
const ASKS_ALOUD = /Firefox\//.test(navigator.userAgent);
/** Once there is something to lose, and not before. */
function keepThem(s: Status) {
  if (demoAt !== null || promised.value !== undefined || !s.ready || s.first || s.forgets || s.trouble) return;
  promised.value = false;
  void (ASKS_ALOUD ? navigator.storage.persisted().then((yes) => { promised.value = yes; }, () => {}) : askToKeep());
}

export async function connect(start: () => Promise<Engine>) {
  try {
    const e = await start();
    e.status((s) => { status.value = s; keepThem(s); });
    started(e);
  } catch {
    failed.value = true;
  }
}

/** The last answer to each question, so that going back draws at once. Memory only: nothing is written down. */
const last = new Map<string, unknown>();
function remember(key: string, out: unknown) {
  last.delete(key);
  last.set(key, out);
  if (last.size > 40) last.delete(last.keys().next().value!);
}

/** What a view says now, and again whenever it changes. `undefined` until the first answer. */
export function useView<K extends ViewName>(view: K, input: In<K>): Out<K> | undefined {
  const key = view + JSON.stringify(input);
  const [drawn, draw] = useState<{ key: string; out: Out<K> }>();
  useEffect(() => {
    let over = false, stop = () => {};
    void engine.then((e) => {
      if (!over) stop = e.watch(view, input, (out) => { remember(key, out); draw({ key, out }); });
    });
    return () => { over = true; stop(); };
  }, [key]);
  return drawn?.key === key ? drawn.out : (last.get(key) as Out<K> | undefined);
}

/** What was said when everything was forgotten. From then on the window shows that and nothing else. */
export const emptied = signal<string | undefined>(undefined);
/** What the browser or the phone did not let go of, said under it. */
export const stillHere = signal<string | undefined>(undefined);
/** true: it was done. A browser may refuse, or never answer because another window holds on. */
const went = (part: () => Promise<unknown>) => Promise.race([(async () => part())().then((x) => x !== false, () => false), new Promise<boolean>((no) => { setTimeout(no, 4000, false); })]);
/** The records are gone; what the page itself still holds goes too, before the person is told so. One part that will not go never keeps the others. */
async function letGo(line: string) {
  last.clear();
  const typed = await went(forgetDrawer);
  await went(async () => { sessionStorage.clear(); });
  const own = demoAt !== null || await went(async () => (await phone).forget());                               // in the phone's shell the app ends here
  history.replaceState(null, '', location.pathname + location.search);
  stillHere.value = !typed ? COPY.left.typed : !own ? COPY.left.phone : undefined;
  emptied.value = line;
}

/** What Ctrl+Z took back, or why it could not. It stands on the page until somebody goes on: to another page, or to another change. */
export const tookBack = signal<string | undefined>(undefined);
/** For Ctrl+Z: the change that came of what the person did last in this window. */
export const lastChange = signal<string | undefined>(undefined);
let acts = 0, newest = 0;
/** Called at the press or at Enter, and what it gives once the change is there. An answer that took its time never stands before something done since. */
export function act(): (change: string | undefined) => void { const mine = ++acts; return (change) => { if (mine < newest) return; newest = mine; lastChange.value = change; }; }
export async function run(c: Command): Promise<Done> {
  const made = act(), d = await (await engine).run(c);
  if (d.ok && c.do === 'forgetEverything') await letGo(d.line ?? '');
  if (d.ok) { made(c.do === 'undo' ? undefined : d.change); tookBack.value = undefined; }
  return d;
}
