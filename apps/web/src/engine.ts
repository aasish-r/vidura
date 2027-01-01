// The one way from a screen to the engine. Screens watch views, run commands and say sentences.
import { computed, signal } from '@preact/signals';
import type { Command, Done, Engine, In, Out, Status, ViewName } from '@vidura/engine';
import { type Forgetting, heldBefore } from '@vidura/engine/client';
import { useEffect, useRef, useState } from 'preact/hooks';
import { COPY } from './copy.ts';
import { demoAt, drawerAgain, forgetDrawer } from './keep.ts';
import { breaks, heals } from './mistakes.ts';
import { phone } from './phone.ts';
import { draft } from './say/draft.ts';

export const status = signal<Status | undefined>(undefined);
/** The engine could not be started. The records are untouched; the page says so and offers to try again. */
export const failed = signal(false);
const been = signal(demoAt !== null && demoAt !== 'new');
/** Is it known who is there: somebody who has been here, or the first minute? Until then nothing of the app is shown. A day that comes before the rest is read is somebody's too. */
export const known = computed(() => been.value || failed.value || !!status.value?.ready || !!status.value?.dayAt || !!status.value?.trouble);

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

/** How many things were given to the engine and are not answered yet. While there is one, this window is not loaded anew by itself. */
export const underWay = signal(0);
function counted(e: Engine): Engine {
  const count = <A extends unknown[], T>(f: (...a: A) => Promise<T>) => (...a: A): Promise<T> => { underWay.value++; return f(...a).finally(() => { underWay.value--; }); };
  return { ...e, run: count(e.run), say: count(e.say), keys: count(e.keys), groups: count(e.groups) };
}

export async function connect(start: () => Promise<Engine>) {
  if (demoAt === null) void heldBefore().then((yes) => { if (yes) been.value = true; });
  try {
    const e = await start();
    // What was drawn before the records had come is no picture to come back to: it says that they are on their way (issue 182).
    let whole = false;
    e.status((s) => { failed.value = false; if (!whole && s.sync === 'synced') { whole = true; last.clear(); } status.value = s; keepThem(s); }, () => { failed.value = true; });
    started(counted(e));
  } catch {
    failed.value = true;
  }
}

/** The last answer to each question, so that going back draws at once. Memory only: nothing is written down. A page that nobody may come back to is not among them. */
const last = new Map<string, unknown>();
function remember(key: string, out: unknown) {
  last.delete(key); if ((out as { apart?: true } | undefined)?.apart) return;
  last.set(key, out);
  if (last.size > 40) last.delete(last.keys().next().value!);
}

/** What a view says now, and again whenever it changes. `undefined` until the first answer. */
export function useView<K extends ViewName>(view: K, input: In<K>): Out<K> | undefined {
  const key = view + JSON.stringify(input);
  const [drawn, draw] = useState<{ key: string; out: Out<K> }>();
  useEffect(() => {
    let over = false, stop = () => {}; const part = `${key} ${crypto.randomUUID()}`;
    void engine.then((e) => {
      if (!over) stop = e.watch(view, input, (out) => { heals(part); remember(key, out); draw({ key, out }); }, () => { breaks(part); });
    });
    return () => { over = true; stop(); heals(part); };
  }, [key]);
  return drawn?.key === key ? drawn.out : (last.get(key) as Out<K> | undefined);
}

/** What was asked for, and until it is there what stood here before, so that nothing goes empty in between. `old`: it is that. What does not come within a second leaves its place empty all the same. */
export function useStill<K extends ViewName>(view: K, input: In<K>): { out: Out<K>; input: In<K>; old: boolean } | undefined {
  const out = useView(view, input), key = JSON.stringify(input), was = useRef<{ out: Out<K>; input: In<K> } | undefined>(undefined), [late, over] = useState<string>();
  if (out) was.current = { out, input };
  useEffect(() => { if (out) return; const t = setTimeout(() => { over(key); }, 1000); return () => { clearTimeout(t); }; }, [key, !out]);
  return out ? { out, input, old: false } : was.current && late !== key ? { ...was.current, old: true } : undefined;
}

/** What was said when everything was forgotten. From then on the window shows that and nothing else. */
export const emptied = signal<string | undefined>(undefined);
/** What the browser or the phone did not let go of, said under it. */
export const stillHere = signal<string | undefined>(undefined);
/** true: it was done. A browser may refuse, or never answer because another window holds on. */
const went = (part: () => Promise<unknown>) => Promise.race([(async () => part())().then((x) => x !== false, () => false), new Promise<boolean>((no) => { setTimeout(no, 4000, false); })]);
/** false: words that were being typed may still lie in this browser. */
let typed = false, clearing: Promise<void> | undefined;
/** What the page itself holds goes before anyone is told that all is gone. One part that will not go never keeps the others. */
const letGo = () => (clearing ??= (async () => {
  last.clear(); draft.value = ''; tookBack.value = undefined;
  await went(() => forgetDrawer().then((x) => { typed = x; return x; }));                                    // also when it goes later than anyone waits
  await went(async () => { sessionStorage.clear(); });
})());
async function gone(line: string) {
  if (emptied.value !== undefined) return;
  const own = demoAt !== null || await went(async () => (await phone).forget());                               // in the phone's shell the app ends here
  history.replaceState(null, '', location.pathname + location.search);
  stillHere.value = !typed ? COPY.left.typed : !own ? COPY.left.phone : undefined;
  emptied.value = line;
}
/** The same in every window of this browser, whichever of them was asked. */
export const forgetting: Forgetting = { letGo, gone(line) { void letGo().then(() => gone(line)); }, back() { clearing = undefined; drawerAgain(); } };

/** What Ctrl+Z took back, or why it could not. It stands on the page until somebody goes on: to another page, or to another change. */
export const tookBack = signal<string | undefined>(undefined);
/** For Ctrl+Z: the change that came of what the person did last in this window. */
export const lastChange = signal<string | undefined>(undefined);
let acts = 0, newest = 0;
/** Called at the press or at Enter, and what it gives once the change is there. An answer that took its time never stands before something done since. */
export function act(): (change: string | undefined) => void { const mine = ++acts; return (change) => { if (mine < newest) return; newest = mine; lastChange.value = change; }; }
export async function run(c: Command): Promise<Done> {
  const made = act(), d = await (await engine).run(c);
  if (d.ok && (c.do === 'forgetEverything' || c.do === 'leaveHere')) { await letGo(); await gone(d.line ?? ''); }
  if (d.ok) { made(c.do === 'undo' ? undefined : d.change); tookBack.value = undefined; }
  return d;
}
