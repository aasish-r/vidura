// A sentence, from the first letter to the answer. The rule: it is on the screen at once, and it is never lost.
import { signal } from '@preact/signals';
import type { Go, Turn } from '@vidura/engine';
import { engine, lastChange, status } from '../engine.ts';
import { keep, read, readAll } from '../keep.ts';
import { go, place } from '../router.ts';
import type { Place } from '../routes.ts';
import { opens } from '../screens/left.ts';

/** On its way to the engine. `id` is also the turn's id, so sending again after a crash files it once. */
interface Sent { id: string; text: string; at: number; here?: Go }

export const draft = signal('');
/** Answers of this visit, by turn. Older ones come from the engine's `turn` view. */
export const answers = signal<ReadonlyMap<string, Turn>>(new Map());

const DRAFT = 'draft';
/** Each sentence waits in a place of its own, so two windows never overwrite each other's. */
const waitingAs = (s: Sent) => `sent:${s.id}`;

/** A sentence left half-written is put back for a day. After that it is more likely to surprise than to help. */
interface Half { text: string; at: number }
const DAY = 864e5;

export function write(text: string) {
  draft.value = text;
  void keep(DRAFT, text ? { text, at: Date.now() } satisfies Half : undefined);
}

export function show(t: Turn) {
  const all = new Map([...answers.value, [t.id, t]]);
  if (all.size > 30) all.delete(all.keys().next().value!);
  answers.value = all;
  if (t.change && t.state === 'done') lastChange.value = t.change;
}

/** Where a sentence was said, in the engine's words. */
export function asGo(p: Place): Go | undefined {
  if (p.to === 'today') return status.value && { to: 'day', day: status.value.dayAt };
  return p.to === 'turn' && answers.value.get(p.id)?.state === 'care' ? { to: 'care' } : p;
}

async function deliver(s: Sent) {
  const e = await engine;
  const t = await e.say(s.text, s.here, show, s.id), at = place.value;
  show(t);
  // "What do you know about me?" is answered by a page. Nobody is taken there who has gone on to something else.
  if (opens(t.go) && at.to === 'turn' && at.id === t.id) go(t.go, { replace: true });
  void keep(waitingAs(s), undefined);
}

export function send(text: string) {
  const said = text.trim();
  if (!said) return;
  const s: Sent = { id: crypto.randomUUID(), text: said, at: Date.now(), here: asGo(place.value) };
  // The sentence is put away before the bar is emptied, so at every moment one of the two holds it.
  void keep(waitingAs(s), s).then(() => { if (!draft.value) void keep(DRAFT, undefined); });
  draft.value = '';
  show({ id: s.id, said, at: status.value?.moment ?? '', state: 'reading', became: [] });
  go({ to: 'turn', id: s.id }, { replace: place.value.to === 'turn' });   // an answer takes the place of the answer it follows
  deliver(s).catch(() => show({ ...answers.value.get(s.id)!, state: 'kept', line: undefined }));   // it still waits in the drawer: tried again at the next start
}

/** At the start: puts back a half-written sentence, and then sends what the last visit did not get to send. Answers once the sentence is back. */
export async function resume() {
  const [half, waiting] = await Promise.all([read<Half>(DRAFT), readAll<Sent>('sent:')]);
  if (half && Date.now() - half.at > DAY) void keep(DRAFT, undefined);
  else if (half && !draft.value) draft.value = half.text;
  void (async () => { for (const s of waiting.sort((a, b) => a.at - b.at)) await deliver(s).catch(() => {}); })();
}
