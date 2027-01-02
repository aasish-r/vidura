// A sentence, from the first letter to the answer. The rule: it is on the screen at once, and it is never lost.
import { signal } from '@preact/signals';
import type { Go, Turn, Typed } from '@vidura/engine';
import { act, engine, run, status } from '../engine.ts';
import { COPY } from '../copy.ts';
import { keep, leftBehind, readAll } from '../keep.ts';
import { go, place } from '../router.ts';
import type { Place } from '../routes.ts';
import { allBack, DRAFT, draft, type Half, hearing, heardOut, putBack, sent, settle, write } from './draft.ts';
import { beginning, greeted } from './first.ts';

/** On its way to the engine. `id` is also the turn's id, so sending again after a crash files it once. */
interface Sent { id: string; text: string; at: number; here?: Go; /** What stood in the fields of a form. */ typed?: Typed }

/** Answers of this visit, by turn. Older ones come from the engine's `turn` view. */
export const answers = signal<ReadonlyMap<string, Turn>>(new Map());

/** Each sentence waits in a place of its own, so two windows never overwrite each other's. */
const waitingAs = (s: Sent) => `sent:${s.id}`;

export function show(t: Turn) {
  const all = new Map([...answers.value, [t.id, t]]);
  if (all.size > 30) all.delete(all.keys().next().value!);
  answers.value = all;
}

/** The page of something said in a bad moment was left. It is held here no longer, and the engine shows it to nobody who comes back to its address. */
export function putAway(id: string): boolean {
  const t = answers.value.get(id); if (!t?.apart && t?.state !== 'care') return false;
  const all = new Map(answers.value); all.delete(id); answers.value = all; void run({ do: 'putAway', turn: id }).catch(() => {}); return true;
}
/** Is this sentence still on its way to the engine? Then its answer comes to its page by itself. */
export const onItsWay = async (id: string): Promise<boolean> => (await readAll<Sent>('sent:')).some((s) => s.id === id);

/** Where a sentence was said, in the engine's words. */
export function asGo(p: Place): Go | undefined {
  if (p.to === 'today' || p.to === 'older') return status.value && { to: 'day', day: status.value.dayAt };
  return p.to === 'turn' && answers.value.get(p.id)?.state === 'care' ? { to: 'care' } : p;
}

/** On a phone the bar is let go of when a sentence leaves. If it is held all the same, somebody has begun the next one, and a page that comes now does not take it from them. */
export const bar = { held: () => false };                          // the bar itself answers this, once it is there

async function deliver(s: Sent, made = act()) {
  const e = await engine;
  // Whatever Ctrl+Z takes back is what the person did last. An answer that is only looked at again did nothing.
  const live = (t: Turn) => { show(t); if (t.change && t.state === 'done') made(t.change); };
  const t = await e.say(s.text, s.here, live, s.id, s.typed), at = place.value;
  live(t);
  // "What do you know about me?" is answered by a page. Nobody is taken there who has gone on to something else.
  if (t.go && at.to === 'turn' && at.id === t.id) go(t.go, { replace: true, stay: bar.held() });
  void keep(waitingAs(s), undefined);
}

/** The engine's word for: the rules for reading a sentence did not load, so nothing of it was read, written down or sent. Over messages only the kind of a fault crosses, as its text. */
const isNotRead = (e: unknown) => e instanceof Error && (e.name === 'NotRead' || e.message === 'NotRead');
/** The words go back to where they were said from, above whatever was begun since. They leave the place where they waited in the same write, so they are not sent a second time at the next start. `away`: until they lie there, there is nothing to take out. */
async function backInTheBar(s: Sent, away: Promise<void>) {
  await away; await putBack({ text: s.text, at: s.at }, waitingAs(s)).catch(() => {});      // a drawer that takes nothing: they stand in the bar all the same
  const none = !navigator.onLine || (s === tried && tries < PAUSES.length); toRead = none ? s : undefined; if (none && navigator.onLine) setTimeout(readAgain, PAUSES[tries++]);
  show({ ...answers.value.get(s.id)!, state: 'kept', line: none ? COPY.noConnection : COPY.notReadYet });              // said once it is true, also for somebody who closes the page that very moment
}
/** The sentence that lies in the bar only because there is no connection. It is read when there is one, as was said. */
let toRead: Sent | undefined, tried: Sent | undefined, tries = 0;
/** A phone says that it is online some moments before anything can be fetched. In milliseconds. */
const PAUSES = [500, 2000, 5000, 15_000];
addEventListener('online', () => { tries = 0; readAgain(); });
function readAgain() {
  const s = toRead; toRead = undefined; if (!s) return; tried = s;
  // Whoever has changed the words, or speaks just now, has them in hand and sends them.
  if (draft.value.trim() !== s.text || hearing.value) { show({ ...answers.value.get(s.id)!, line: COPY.notReadYet }); return; }
  const away = keep(waitingAs(s), s); sent(away); show({ ...answers.value.get(s.id)!, state: 'reading', line: undefined }); leave(s, away);
}
/** So long, in milliseconds, a sentence waits for its place in the drawer before the engine gets it. Where the browser takes longer over its store, it goes without. */
const PUT = 300;
function leave(s: Sent, away: Promise<void>) {
  // First into the drawer: a page that ends in between would leave it filed there, and standing in the bar as half-written here.
  Promise.race([away, new Promise((r) => { setTimeout(r, PUT); })]).then(() => deliver(s)).catch((e: unknown) => (isNotRead(e) ? backInTheBar(s, away) : show({ ...answers.value.get(s.id)!, state: 'kept', line: undefined })));   // it still waits in the drawer: tried again at the next start
}

/** Sends a sentence. Half a sentence that stands in the bar meanwhile stays there. `here`: where it was said. `stay`: the next one is being written already. `instead`: the answer takes the place of this page. `typed`: a form that says what it is. */
export function send(text: string, here = asGo(place.value), stay = false, instead = place.value.to === 'turn', typed?: Typed) {
  const said = text.trim();
  if (!said) return;
  const s: Sent = { id: crypto.randomUUID(), text: said, at: Date.now(), here, ...(typed ? { typed } : {}) }, away = keep(waitingAs(s), s);
  if (draft.value.trim() === said) sent(away);
  show({ id: s.id, said, at: status.value?.moment ?? '', state: 'reading', became: [] });
  go({ to: 'turn', id: s.id }, { replace: instead, stay });   // an answer takes the place of the answer it follows
  leave(s, away);
}

/** Enter, or the arrow: sends what stands in the bar. While Vidura listens the last words are still on their way, so they are waited for. */
export function sendDraft() {
  settle(true);
  const here = asGo(place.value);                                  // a page may be left meanwhile, and what was said on a note belongs to that note
  if (hearing.value) void heardOut().then((all) => { if (all) sendNow(here, bar.held()); }); else sendNow(here);
}
function sendNow(here: Go | undefined, stay = false) {
  const said = draft.value.trim();
  if (!said || beginning.value !== 'hello') { send(said, here, stay); return; }
  // While the question stands, it may be the answer to it. The words stay in the bar until that is known, a moment later.
  void greeted(said).then((yes) => { if (draft.value.trim() !== said) return; if (yes) write(''); else send(said, here, bar.held()); });
}

/** At the start: puts back a half-written sentence, and then sends what the last visit did not get to send. Answers once the sentence is back. */
export async function resume() {
  const away = () => readAll<Sent>('sent:'), onTheirWay = async () => (await away()).filter((s) => !answers.value.has(s.id)).sort((a, b) => a.at - b.at);
  // What this start has sent itself is on its way no more, and the page before it may end only then: its words still stood in the bar there.
  const gone = new Set<string>(), send = async () => { for (const s of await onTheirWay()) { gone.add(s.text); await deliver(s).catch(() => {}); } };
  // The app may have closed between putting a sentence away and emptying the bar. It is on its way then, and not half-written, also when this page shows its answer already.
  const { later } = await leftBehind<Half>(DRAFT, async (half, from) => gone.has(half.text.trim()) || (await away()).some((s) => s.text === half.text.trim()) ? false : putBack(half, from));
  allBack();
  void send();
  // The page before this one ends when it ends. It may have been sending something.
  void later.then(() => { allBack(); return send(); });
}
