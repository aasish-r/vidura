// The device the app runs on: a browser, or the phone's shell. Screens and the engine reach everything a phone can do through here.
import { canPrf, shell } from './can-prf.ts';
import { signal } from '@preact/signals';
import type { Device, Engine, Out } from '@vidura/engine';
import type { Agenda, Fact, Leave, Opened, Phone, SourceName, SourceState } from '@vidura/phone';
import { phoneHere } from '@vidura/phone/here';
import { join, type Reader, reader } from '@vidura/phone/join';
import { demoAt } from './keep.ts';
import { doorIn, placeIn } from './opened.ts';
import { COPY } from './copy.ts';
import { came } from './mail-said.ts';
import { speaksOften } from './say/spoken.ts';
import { go } from './router.ts';
import { address, placeAt } from './routes.ts';

declare const __HOSTS__: string[];
/** Passkeys belong to Vidura's address. In the shell the page's own is `localhost`, so there it is the one the app was built for. */
export const phone: Promise<Phone> = phoneHere('Capacitor' in globalThis ? __HOSTS__[0] : location.hostname, typeof __HOSTS__ === 'undefined' ? [] : __HOSTS__);      // no build made this page: a test on Node

/** The person asked to speak before the page was there, from the tile. The say bar takes it from here. */
export const askedToSpeak = signal(false);

/** Goes to where the app was opened for. */
export function follow(o: Opened) {
  if (o.by === 'listen') askedToSpeak.value = true;
  // Any app can start this one with words of its own, so what is not a place in Vidura leads nowhere. And through the address, so that a place this version does not have leads to today.
  else if (o.by === 'reminder' && o.go) { const to = placeIn(o.go); if (to) go(placeAt(address(to))); }
  // An invite, or the link for a second device. Its page reads the address before anything else does, so the page is loaded at it.
  else if (o.by === 'link') { const to = doorIn(o.url); if (to) location.replace(to); }
}

/** Something is to ring at this moment, and the phone was never asked for leave. The say bar asks, with the hour in the question. */
export const wantsToRing = signal<number | undefined>(undefined);
/** Nothing can ring on this device. no: notifications are off for Vidura in the phone's settings. cannot: a page in a browser. */
export const silent = signal<'no' | 'cannot' | undefined>(undefined);
/** Tells the engine what the phone allows, so that no answer promises more. Set once the engine is there. */
let tell = (_: Leave | undefined): void => {}, may: Leave | undefined;
const hush = (ring: Leave) => { may = ring; tell(ring); silent.value = ring === 'no' || ring === 'cannot' ? ring : undefined; return ring; };
/** The phone's own page where notifications are switched on again. */
export const letItRing = async () => (await phone).settings('reminders');
async function mayRing(p: Phone, a: Agenda) {
  const first = a.entries.find((x) => x.about && !x.after), ring = first && hush((await p.reminders.leave()).ring);
  wantsToRing.value = first && ring === 'ask' ? first.at : undefined;
}
export type Can = Device;
/** Safari on an iPhone or an iPad, and not opened from an icon. Only there does an icon keep the records from being cleared. */
export const safariPage = (n: { userAgent: string; maxTouchPoints: number; standalone?: boolean }) =>
  n.standalone === false && (/iPhone|iPad|iPod/.test(n.userAgent) || (/Macintosh/.test(n.userAgent) && n.maxTouchPoints > 1)) && /Version\/[\d.]+.* Safari\//.test(n.userAgent);
/** What this device could still do for them. The engine offers only that. */
export async function can(): Promise<Can> {
  const p = await phone, { ring } = await p.reminders.leave(), finger = shell || await canPrf(), tile = await speaksOften() && await p.tile() === 'ask';
  return { ...(finger ? { finger: true as const } : {}), ...(ring === 'ask' || ring === 'cannot' ? { ring } : {}), ...(safariPage(navigator) ? { home: true as const } : {}), ...(tile ? { tile: true as const } : {}) };
}

/** The phone's own question. true: Vidura may ring now. */
export async function allowRinging(): Promise<boolean> { wantsToRing.value = undefined; return hush((await (await phone).reminders.ask()).ring) === 'yes'; }

/** The phone's own question about "Say it". */
export const addTile = async () => (await phone).offerTile().catch(() => 'cannot' as const);

/** What one row of "What Vidura reads" means on the phone. */
const READS: Record<Out<'reads'>['rows'][number]['source'], SourceName[]> = { calendar: ['calendar'], health: ['sleep', 'steps', 'weight', 'cycle', 'exercise'], screen: ['screen'], mail: ['mail'], files: [] };

/** What came of each source when the phone last looked. Empty in a browser, and until it has looked. It stays on this phone. */
export const sources = signal<Partial<Record<SourceName, SourceState>>>({});
let desk: Reader | undefined;
type Row = keyof typeof READS;
export type RowState = { is: 'on' | Exclude<SourceState, 'had'>; came: SourceName[]; some: boolean };
/** One row stands for several sources. It is on as soon as one of them gave something; else the reason that says most is told. */
export function rowState(source: Row, all = sources.value): RowState | undefined {
  const mine = READS[source].filter((n) => all[n]); if (!mine.length) return undefined;
  const came = mine.filter((n) => all[n] === 'had'), any = (s: SourceState) => mine.some((n) => all[n] === s);
  return { is: came.length ? 'on' : any('refused') ? 'refused' : any('empty') ? 'empty' : any('failed') ? 'failed' : any('ask') ? 'ask' : any('no') ? 'no' : 'cannot', came, some: came.length > 0 && mine.some((n) => !['had', 'empty'].includes(all[n]!)) };
}
/** Somebody may have been in the phone's settings meanwhile, or the phone gives now what it refused before. */
export const lookAgain = (asked?: true) => desk?.again(asked) ?? Promise.resolve();
/** "Connect" on a source that is switched on and that this phone does not allow: its own question, or its settings once it will not ask again. */
export async function askPhone(source: Row): Promise<void> {
  const p = await phone, may = await p.sources.leave(), names = READS[source].filter((n) => may[n] !== 'yes' && may[n] !== 'cannot');
  if (names.some((n) => may[n] === 'ask')) await desk?.ask(names); else await p.settings(source === 'health' || source === 'screen' ? source : 'app').catch(() => {});
}

/** Facts from the phone to the engine, and what is to ring back to the phone. */
export async function joinPhone(engine: Promise<Engine>, offer: (words: string) => Promise<void>) {
  const p = await phone;
  if (demoAt !== null) return;                                              // someone else's life: none of it rings here, and nothing of this phone's goes into it
  p.on((n) => { if (n.is === 'opened') follow(n.opened); });
  // They may have been switched on in the settings meanwhile.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (shell || silent.value)) void p.reminders.leave().then((x) => hush(x.ring)); });
  const e = await engine, none = async () => null;
  // Not through `run`: it is no change of the person's. A browser needs no word about itself.
  tell = (ring) => { if (shell && ring && ring !== 'cannot') void e.run({ do: 'ringing', ring }); };
  if (shell) void p.reminders.leave().then((x) => hush(x.ring));
  join(p, {
    // Shared text goes in the say bar, to be read and sent by the person: a stranger wrote it. The rest is for the records.
    take: async (facts, bytes) => {
      const offered: string[] = [], rest: Fact[] = [];
      for (const f of facts) if (f.source === 'share' && f.kind === 'text') { await offer(f.body.text); offered.push(f.id); } else rest.push(f);
      return rest.length ? [...offered, ...await e.take(rest, bytes)] : offered;   // the engine may still be opening. An app that is closed in that time would put the same words in the bar twice
    },
    agenda: (draw) => e.agenda((a) => { draw(a); tell(may); void mayRing(p, a); }),   // said again each time: the engine may be a new one
  });
  const read = reader(p, (facts) => e.take(facts, none), (states) => { sources.value = states; }, (gone) => { came.value = gone ? { line: COPY.mail.gaveBack } : { line: COPY.mail.notBack, revoke: true }; });
  desk = read;
  e.watch('reads', {}, ({ rows }) => { void read.list(rows.filter((r) => r.on).flatMap((r) => READS[r.source])); });
}
