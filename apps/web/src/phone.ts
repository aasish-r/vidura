// The device the app runs on: a browser, or the phone's shell. Screens and the engine reach everything a phone can do through here.
import { signal } from '@preact/signals';
import type { Command, Done, Engine, Go, Out } from '@vidura/engine';
import type { Agenda, Bytes, Fact, Opened, Phone, SourceName } from '@vidura/phone';
import { phoneHere } from '@vidura/phone/here';
import { join, reader } from '@vidura/phone/join';
import { demoAt } from './keep.ts';
import { go } from './router.ts';
import { address, placeAt } from './routes.ts';

declare const __HOST__: string;
/** Passkeys belong to Vidura's address. In the shell the page's own is `localhost`, so there it is the one the app was built for. */
export const phone: Promise<Phone> = phoneHere('Capacitor' in globalThis ? __HOST__ : location.hostname);

/** The person asked to speak before the page was there, from the tile. The say bar takes it from here. */
export const askedToSpeak = signal(false);

/** Goes to where the app was opened for. */
export function follow(o: Opened) {
  if (o.by === 'listen') askedToSpeak.value = true;
  else if (o.by === 'reminder' && o.go) go(placeAt(address(JSON.parse(o.go) as Go)));   // through the address, so that a place this version does not have leads to today
  // An invite, or the link for a second device. Its page reads the address before anything else does, so the page is loaded at it.
  else if (o.by === 'link') { const u = new URL(o.url); location.replace(u.pathname + u.hash); }
}

/** What was shared from another app. Text goes in the say bar, to be read and sent by the person: a stranger wrote it. A paper is filed. */
async function shared(facts: Fact[], bytes: (id: string) => Promise<Bytes | null>, offer: (words: string) => void, run: (c: Command) => Promise<Done>): Promise<string[]> {
  const done: string[] = [];
  for (const f of facts) {
    if (f.source !== 'share') continue;
    if (f.kind === 'text') { offer(f.body.text); done.push(f.id); continue; }
    const file = await bytes(f.id);
    if (!file || (await run({ do: 'file', name: f.body.name, type: f.body.type, bytes: file })).ok) done.push(f.id);
  }
  return done;
}

/** Something is to ring at this moment, and the phone was never asked for leave. The say bar asks, with the hour in the question. */
export const wantsToRing = signal<number | undefined>(undefined);
async function mayRing(p: Phone, a: Agenda) {
  const first = a.entries.find((x) => x.about);
  wantsToRing.value = first && (await p.reminders.leave()).ring === 'ask' ? first.at : undefined;
}
/** The phone's own question. true: Vidura may ring now. */
export async function allowRinging(): Promise<boolean> { wantsToRing.value = undefined; return (await (await phone).reminders.ask()).ring === 'yes'; }

/** What one row of "What Vidura reads" means on the phone. Mail and files are not read there. */
const READS: Record<Out<'reads'>['rows'][number]['source'], SourceName[]> = { calendar: ['calendar'], health: ['sleep', 'steps', 'weight', 'cycle', 'exercise'], screen: ['screen'], mail: [], files: [] };

/** Facts from the phone to the engine, and what is to ring back to the phone. */
export async function joinPhone(engine: Promise<Engine>, offer: (words: string) => void, run: (c: Command) => Promise<Done>) {
  const p = await phone;
  if (demoAt !== null) return;                                              // someone else's life: none of it rings here, and nothing of this phone's goes into it
  p.on((n) => { if (n.is === 'opened') follow(n.opened); });
  const e = await engine, none = async () => null;
  join(p, {
    take: async (facts, bytes) => [...await shared(facts, bytes, offer, run), ...await e.take(facts.filter((f) => f.source !== 'share'), bytes)],
    agenda: (draw) => e.agenda((a) => { draw(a); void mayRing(p, a); }),
  });
  const read = reader(p, (facts) => e.take(facts, none));
  e.watch('reads', {}, ({ rows }) => { void read(rows.filter((r) => r.on).flatMap((r) => READS[r.source])); });
}
