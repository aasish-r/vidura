// The device the app runs on: a browser, or the phone's shell. Screens and the engine reach everything a phone can do through here.
import { signal } from '@preact/signals';
import type { Command, Done, Engine, Go } from '@vidura/engine';
import type { Bytes, Fact, Opened, Phone } from '@vidura/phone';
import { phoneHere } from '@vidura/phone/here';
import { type Desk, join } from '@vidura/phone/join';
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

/** Facts from the phone to the engine, and what is to ring back to the phone. */
export async function joinPhone(engine: Promise<Engine>, offer: (words: string) => void, run: (c: Command) => Promise<Done>) {
  const p = await phone;
  if (demoAt !== null) return;                                              // someone else's life: none of it rings here, and nothing of this phone's goes into it
  p.on((n) => { if (n.is === 'opened') follow(n.opened); });
  const e = await engine as Engine & Partial<Desk>;                // an engine without a desk leaves the facts where they are, in the inbox
  join(p, {
    take: async (facts, bytes) => [...await shared(facts, bytes, offer, run), ...await e.take?.(facts.filter((f) => f.source !== 'share'), bytes) ?? []],
    agenda: (draw) => e.agenda?.(draw) ?? (() => {}),
  });
}
