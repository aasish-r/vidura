// The device the app runs on: a browser, or the phone's shell. Screens and the engine reach everything a phone can do through here.
import { canPrf, shell } from './can-prf.ts';
import { signal } from '@preact/signals';
import type { Device, Engine, Out, Status } from '@vidura/engine';
import type { Agenda, Fact, Leave, Opened, Phone, Reached, SourceName, SourceState } from '@vidura/phone';
import type { Computer } from '@vidura/phone/computer';
import { phoneHere } from '@vidura/phone/here';
import { maySpeak, type Stands } from '@vidura/phone/may-speak';
import { join, type Reader, reader } from '@vidura/phone/join';
import { demoAt, keep, readAll } from './keep.ts';
import { doorIn, placeIn } from './opened.ts';
import { byPhone } from './google-on.ts';
import { came, reading } from './mail-said.ts';
import { speaksOften } from './say/spoken.ts';
import { go } from './router.ts';
import { address, placeAt } from './routes.ts';
import { send } from './say/say.ts';

declare const __HOSTS__: string[];
/** How it stands with the records, for a page that rings by itself. */
let now: Stands;
/** Passkeys belong to Vidura's address. In the shell the page's own is `localhost`, so there it is the one the app was built for. */
const device: Promise<Phone> = phoneHere('Capacitor' in globalThis ? __HOSTS__[0] : location.hostname, typeof __HOSTS__ === 'undefined' ? [] : __HOSTS__, (medicine) => maySpeak(now, medicine), (id) => { const at = Math.floor(Date.now() / 60_000); void keep(`rang:${String(at).padStart(9, '0')}:${crypto.randomUUID()}`, { at, is: 'rang', id }); },
  // Written by the thread that shows a ring (noted.ts), and taken away once it is in the records.
  { all: () => readAll('pressed:'), done: async (ids) => { for (const id of ids) if (id.startsWith('pressed:')) await keep(id, undefined); } });      // no build made this page: a test on Node
/** The extension that counts time on websites (issue 189). A page has a way to it only where the browser has one that lets our address speak to it, and nothing of it is fetched anywhere else. */
const counter: Promise<Computer | undefined> = demoAt === null && !shell && typeof (globalThis as { chrome?: { runtime?: { sendMessage?: unknown } } }).chrome?.runtime?.sendMessage === 'function'
  ? Promise.all([device, import('@vidura/phone/computer'), import('./whose.ts')]).then(([p, c, w]) => c.withComputer(p, w.whose), () => undefined) : Promise.resolve(undefined);
export const phone: Promise<Phone> = counter.then((c) => c?.phone ?? device);
/** Time on websites can be read in this browser. */
export const counts = signal(false);

/** The person asked to speak before the page was there, from the tile. The say bar takes it from here. */
export const askedToSpeak = signal(false);

/** Goes to where the app was opened for. */
export function follow(o: Opened) {
  if (o.by === 'listen') askedToSpeak.value = true;
  // Any app can start this one with words of its own, so what is not a place in Vidura leads nowhere. And through the address, so that a place this version does not have leads to today.
  else if (o.by === 'reminder' && o.go) { const to = placeIn(o.go); if (to) go(placeAt(address(to))); }
  // Words written over another app during a focus, that nobody should be left alone with (#191). Said here like any sentence, so the page with the numbers comes by the road it always takes.
  else if (o.by === 'care') send(o.words);
  // An invite, or the link for a second device. Its page reads the address before anything else does, so the page is loaded at it.
  else if (o.by === 'link') { const to = doorIn(o.url); if (to) location.replace(to); }
}

/** Something is to ring at this moment, and the phone was never asked for leave. The say bar asks, with the hour in the question. */
export const wantsToRing = signal<number | undefined>(undefined);
/** Nothing can ring on this device. no: notifications are off for Vidura in the settings of the phone or the browser. ask: this browser was not asked yet. cannot: nobody can wake this page. */
export const silent = signal<'no' | 'ask' | 'cannot' | undefined>(undefined);
/** Tells the engine what the phone allows, so that no answer promises more. Set once the engine is there. */
let tell = (_: Leave | undefined): void => {}, may: Leave | undefined;
/** `placed`: our server knows where this browser is reached. A page rings only then, whatever the browser allows. */
let placed = false;
const hush = (ring: Leave) => { may = ring; tell(ring); silent.value = shell ? (ring === 'yes' || ring === 'ask' ? undefined : ring) : ring === 'yes' ? (placed ? undefined : 'cannot') : ring; return ring; };
/** Did the ring to try it come from the browser's maker? `sent`: it is on its way. `lost`: not after more than a minute. */
export const tried = signal<'sent' | 'came' | 'lost' | undefined>(undefined);
const TRIES = 75_000;
/** The phone's own page where notifications are switched on again. */
/** What this phone or this browser noted of its rings while the app was closed. Only for whoever asks what went wrong; the engine looks at each line before it believes it. */
export const notes = async (): Promise<unknown[]> => (demoAt !== null ? [] : shell ? await (await phone).reminders.notes?.().catch(() => []) ?? [] : readAll('rang:'));
export const letItRing = async () => (await phone).settings('reminders');
async function mayRing(p: Phone, a: Agenda) {
  const first = a.entries.find((x) => x.about && !x.after), ring = first && hush((await p.reminders.leave()).ring);
  wantsToRing.value = shell && first && ring === 'ask' ? first.at : undefined;      // a page asks under the answer, and only for what it may ring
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

let desks: Engine | undefined;
/** Tells the engine, and through it our server, where this browser is reached. */
async function reached(e: Engine, at: Reached | null): Promise<boolean> { const { ok } = await e.run({ do: 'ringHere', at, page: new URL('./', location.href).href }); if (ok) placed = !!at; if (may) hush(may); return ok; }
/** The phone's own question, or the browser's. `failed`: the yes was given, and the browser's maker or our server did not answer. */
export async function allowRinging(): Promise<'yes' | 'no' | 'failed'> {
  wantsToRing.value = undefined; const { reminders } = await phone, { ring } = await reminders.ask(); if (ring !== 'yes' || !reminders.reach) return hush(ring) === 'yes' ? 'yes' : 'no';
  // The engine hears of the yes only with the place, or the answer above would say for a moment that this page cannot ring.
  const came = reminders.came?.(), e = desks, key = (await e?.run({ do: 'ringHere' }))?.key, at = key && await reminders.reach(new Uint8Array(key)), done = !!e && !!at && await reached(e, at); hush(ring); if (!done) return 'failed';
  if (came) { tried.value = 'sent'; void came.then(() => { tried.value = 'came'; }); setTimeout(() => { if (tried.value === 'sent') tried.value = 'lost'; }, TRIES); } return 'yes';
}
/** Each time the page opens: is this browser still reached? A leave that was taken back is said, and one that only lost its way finds it again by itself. */
async function stillRings(e: Engine): Promise<void> {
  const { reminders: r } = await phone; if (!r.reached || !r.reach || may === undefined || may === 'cannot') return; if (may !== 'yes') { await reached(e, null); return; }
  // With the server's key of today: a place that was made for another one stands there still, and nothing comes to it.
  const { key } = await e.run({ do: 'ringHere' }), at = key ? await r.reach(new Uint8Array(key)) : await r.reached();
  // Its maker gives it no place any more: then nothing comes here, and nothing may say that it does.
  await reached(e, at);
}

/** THE SWITCH for places, off: nothing is told to the engine, so every reminder goes by its hour and nobody is asked where they are. On once the AI, which alone reads what people say since 27 December 2026 (#192), gives a place with a reminder: "when I get home" makes none today. Whoever turns it on writes the two paragraphs of decision 171 into privacy.html. `localStorage.places = 'try'` turns it on in one app, for the tests. */
const PLACES: boolean = false, trying = (): boolean => { try { return localStorage.getItem('places') === 'try'; } catch { return false; } };
/** What the phone may do about places, told to the engine so that no answer promises more. No places here: the engine says by itself that the hour counts. */
async function maySee(e: Engine): Promise<void> { const { places } = await phone; if (places && (PLACES || trying())) await e.run({ do: 'placing', where: await places.leave() }); }
/** "I am there now". The reason was read, or the phone asks for nothing any more. `no`: no leave, so nothing was looked up. `lost`: the phone does not know where it is. The position goes to the records and is shown nowhere. */
export async function thereNow(place: string): Promise<'known' | 'no' | 'lost'> {
  const { places } = await phone, e = desks; if (!places || !e) return 'no'; const may = await places.leave() === 'yes' ? 'yes' : await places.ask(); await e.run({ do: 'placing', where: may }); if (may !== 'yes') return 'no';
  const spot = await places.now(); return spot && (await e.run({ do: 'placeIs', id: place, spot })).ok ? 'known' : 'lost';
}
/** Is there still something to explain before the phone asks? */
export const mayBeSeen = async (): Promise<boolean> => (await (await phone).places?.leave()) === 'yes';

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
/** Can the phone read mail at all? Asked when somebody wants it, and before anything is switched on. A phone that does not answer soon is not waited for. */
export const cannotMail = async (): Promise<boolean> => (await Promise.race([phone.then((p) => p.sources.leave(['mail'])).catch(() => undefined), new Promise<undefined>((go) => { setTimeout(go, 4000); })]))?.mail === 'cannot';
/** The phone, and the page knows while it reads mail. Only where it may: a look at a leave that is not there is no reading. */
const told = (p: Phone): Phone => (!byPhone ? p : { ...p, sources: { ...p.sources, read: async (names, days, asked) => {
  if (!names.includes('mail') || (await p.sources.leave()).mail !== 'yes') return p.sources.read(names, days, asked);
  // What came of the one before, or of a stop, is over with the next reading.
  came.value = undefined; reading.value = true; try { const since = (await desks?.run({ do: 'mail', look: true }))?.since; return await p.sources.read(names, days, asked, !!since && !since.have.length && since.after === undefined); } finally { reading.value = false; }
} } });
/** "Connect" on a source that is switched on and that this phone does not allow: its own question, or its settings once it will not ask again. */
export async function askPhone(source: Row): Promise<void> {
  const p = await phone, may = await p.sources.leave();
  // Mail has no page in the phone's settings. Where Google has nothing to ask, it is only read.
  if (source === 'mail') { came.value = undefined; await (may.mail === 'ask' || may.mail === 'no' ? desk?.ask(['mail']) : desk?.again(true)); return; }
  const names = READS[source].filter((n) => may[n] !== 'yes' && may[n] !== 'cannot');
  if (names.some((n) => may[n] === 'ask')) await desk?.ask(names); else await p.settings(source === 'health' || source === 'screen' ? source : 'app').catch(() => {});
}

/** The time in apps, switched on and allowed by the phone. A source that is switched on just now asks the phone by itself (`reader`), and only one that was on already has to be asked for here: or Android's page would open twice. */
export async function allowScreen(connect: () => Promise<{ ok: boolean }>): Promise<boolean> {
  const was = (await desks?.once('reads', {}))?.rows.some((r) => r.source === 'screen' && r.on); if (!(await connect()).ok) return false; if (was) await askPhone('screen'); return true;
}

/** Facts from the phone to the engine, and what is to ring back to the phone. */
export async function joinPhone(engine: Promise<Engine>, offer: (words: string) => Promise<void>, show?: (note: string) => void) {
  const p = await phone;
  if (demoAt !== null) return;                                              // someone else's life: none of it rings here, and nothing of this phone's goes into it
  p.on((n) => { if (n.is === 'opened') follow(n.opened); });
  // They may have been switched on in the settings meanwhile.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (shell || silent.value)) { void p.reminders.leave().then((x) => hush(x.ring)); if (desks) void maySee(desks).catch(() => {}); } });
  const e = await engine, none = async () => null;
  // It is no change of the person's, and is not kept.
  desks = e; tell = (ring) => { if (ring && ring !== 'cannot') void e.run({ do: 'ringing', ring }).catch(() => { /* records that do not open answer nothing, and the page says so elsewhere */ }); };
  void p.reminders.leave().then((x) => hush(x.ring)); void maySee(e).catch(() => { /* the hour counts */ });
  if (shell) void import('./hears.ts').then((x) => { x.hears(e, p); });      // it lies in the app itself
  // Not before the copy is up to date: opening the page waits for nobody, and what the others wrote comes first.
  else { let looked = 0; e.status((s) => { now = s; if (s.sync === 'synced' && !looked++) void stillRings(e).catch(() => { /* at the next opening */ }); }); }
  join(p, {
    // Shared text goes in the say bar, to be read and sent by the person: a stranger wrote it. The rest is for the records.
    take: async (facts, bytes) => {
      const offered: string[] = [], rest: Fact[] = [];
      for (const f of facts) if (f.source === 'share' && f.kind === 'text') { await offer(f.body.text); offered.push(f.id); } else rest.push(f);
      const taken = rest.length ? await e.take(rest, bytes) : [], picture = rest.findLast((f) => f.source === 'share' && f.kind === 'file' && f.body.type.startsWith('image/') && taken.includes(f.id)); if (picture) show?.(`in:${picture.id}:note`);   // they shared it a moment ago, so they see where it went (inbox.ts names it)
      return [...offered, ...taken];   // the engine may still be opening. An app that is closed in that time would put the same words in the bar twice
    },
    // In a browser the engine notes it itself, when the hours lie at the server.
    ...(shell ? { handed: () => { void e.run({ do: 'handed' }).catch(() => { /* it is only a note */ }); } } : {}),
    ...(e.news ? { news: (draw: Parameters<NonNullable<Engine['news']>>[0]) => e.news!(draw) } : {}),
    agenda: (draw) => e.agenda((a) => { draw(a); tell(may); void mayRing(p, a); }),   // said again each time: the engine may be a new one
  });
  const read = reader(told(p), (facts) => e.take(facts, none), (states) => { sources.value = states; if (states.mail === 'failed') void e.run({ do: 'mailFailed' }).catch(() => { /* it is only a note */ }); }, (gone) => { void import('./mail-copy.ts').then(({ M }) => { came.value = gone ? { line: M.gaveBack } : { line: M.notBack, revoke: true }; }); }, async (how) => {
    // A yes: whatever was said of this phone before is over, and it reads at once. All others say what it was and what comes next; that Google does not know the app stands on the page by itself.
    came.value = undefined; if (how === 'yes') { await e.run({ do: 'connect', source: 'mail', on: true }); } else if (how !== 'cannot') { const { M } = await import('./mail-copy.ts'); came.value = { line: M.asked[how] }; }
  });
  desk = read;
  void counter.then(async (c) => { if (!c || !await c.there()) return; counts.value = true; const tell = () => { void c.tell((ids) => e.once('sites', { ids })).catch(() => { /* its window goes by our first guess */ }); }; tell(); document.addEventListener('visibilitychange', () => { if (document.hidden) tell(); }); }).catch(() => {});
  e.watch('reads', {}, ({ rows }) => { void read.list(rows.filter((r) => r.on).flatMap((r) => READS[r.source])); });
}
