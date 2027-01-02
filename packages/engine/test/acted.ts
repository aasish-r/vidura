// A life for the tests about medicines, rings and whose they are (#192). Each sentence comes with the acts that the AI gives back for it: the tests hold what becomes of the records, and nothing reads the words.
// `of` names what is on record where the model would give its sign: "Telma", or "Amma's Telma". 
import { type Day, kindName } from '@vidura/core';
import type { Done } from '../../assistant/src/acting.ts';
import type { Go, Turn } from '../src/api.ts';
import type { Agenda, Entry } from '../src/phone.ts';
import type { Options } from '../src/host.ts';
import { onRecord } from '../src/medicines.ts';
import { createEngine } from '../src/host.ts';

export const ms = (at: string): number => Date.parse(`${at}:00+05:30`), clockOf = (x: number): string => new Date(x + 19_800_000).toISOString().slice(0, 16);
export interface More { sure?: boolean; ask?: string; options?: string[]; hard?: true }
export type Act = Partial<Done> & { of?: string };
export async function life(from: string, o: Partial<Options> & { /** Nobody has said yes to the AI. */ model?: false } = {}, /** The engine of another version (version.ts). */ engine = createEngine) {
  const { model, ...own } = o, t = { now: ms(from) }; let next: { acts: Act[]; more: More } | undefined, why: string | undefined; const sent: { job: string; input: Record<string, string> }[] = [];
  const relay = async (job: string, input: unknown) => {
    sent.push({ job, input: input as Record<string, string> }); if (job !== 'act' || !next || why) return { ok: false, why: why ?? 'offline' }; const i = input as Record<string, string | undefined>, rows = [i.open, i.goals].flatMap((x) => (x ?? '').split('\n'));
    const sign = (name: string): string | undefined => (/^[MTGP]\d+$/.test(name) ? name : onRecord(e.ctx()).find((m) => m.called === name)?.sign ?? rows.find((r) => r.replace(/^[TG]\d+ /, '').startsWith(name))?.split(' ')[0]);
    return { ok: true, out: { acts: next.acts.map(({ of, ...b }) => { const a = b.do === 'choice' ? { weight: 'everyday', ...b } : b; if (!of) return a; const id = sign(of); if (!id) throw new Error(`${of} stands on no list`); return { ...a, id }; }), sure: true, ...next.more } };
  };
  const e = engine({ clock: () => (t.now += 7), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), ...own, relay: relay as never });
  await e.run({ do: 'ringing', ring: 'yes' }); if (model !== false) await e.run({ do: 'connect', source: 'model', on: true });
  const agenda = async (): Promise<Agenda> => { await e.idle(); let a: Agenda | undefined; const stop = e.agenda((x) => { a = x; }); await new Promise((r) => setTimeout(r, 2)); stop(); return a!; };
  const doses = (a: string, b = a) => e.store.between(a as Day, b as Day).filter((h) => h.act === 'do' && !!h.slot && h.effects.concat(e.store.find(h.thing)?.does ?? []).some((f) => f.unit === 'dose'));
  const asks = async (words: string, acts: Act[] = [], more: More = {}): Promise<Turn> => { next = { acts, more }; const x = await e.say(words); await e.idle(); next = undefined; return e.once('turn', { id: x.id }) as Promise<Turn>; };
  return {
    e, t, sent, agenda, /** Every sentence from here on finds no way to the AI, or finds it again. */ cut: (w?: string) => { why = w; },
    to: (at: string) => { t.now = ms(at.length === 5 ? `${clockOf(t.now).slice(0, 10)}T${at}` : at); },
    asks,
    say: asks,
    /** Said while this page is open. */
    on: async (here: Go, words: string, acts: Act[]): Promise<Turn> => { next = { acts, more: {} }; const x = await e.say(words, here); await e.idle(); next = undefined; return e.once('turn', { id: x.id }) as Promise<Turn>; },
    async tap(x: Turn, key: string, acts?: Act[], more: object = {}) { if (acts) next = { acts, more: {} }; const d = await e.run({ do: 'choose', turn: x.id, key, ...more } as never); await e.idle(); next = undefined; return d; },
    undo: async (x: { change?: string }) => { const d = await e.run({ do: 'undo', change: x.change! }); await e.idle(); return d; },
    turn: (id: string) => e.once('turn', { id }) as Promise<Turn>,
    /** What rings on the phone and waits for no tap, a tablet's first ring only: "12-23 15:36 Call Asha". */
    rung: async (which: (x: Entry) => boolean = () => true) => (await agenda()).entries.filter((x) => !x.after && !/^(?:open|hour)[@/]/.test(x.id) && which(x)).map((x) => `${clockOf(x.at).slice(5).replace('T', ' ')} ${x.title}`),
    /** Every dose of these days that is still to be taken: "23 08:00 Telma". */
    open: (a: string, b = a) => doses(a, b).filter((h) => h.state === 'planned').map((h) => `${h.when.start!.slice(8, 16).replace('T', ' ')} ${e.store.find(h.thing)!.name}`).sort(),
    /** And every one of them, with what became of it. */
    all: (a: string, b = a) => doses(a, b).map((h) => `${(h.when.start ?? h.when.day).slice(8, 16).replace('T', ' ')} ${e.store.find(h.thing)?.name ?? h.text} ${h.state}`).sort(),
    dose: (day: string, at?: string) => doses(day).find((h) => !at || h.when.start?.slice(11, 16) === at)!,
    /** What stands on record as a medicine, with its hours. */
    meds: () => onRecord(e.ctx()).map((m) => `${m.called} ${m.is.needed ? 'when needed' : m.is.times.join('+')}${m.is.on.length ? ` on ${m.is.on.join(',')}` : ''}${m.is.until ? ` until ${m.is.until}` : ''}`).sort(),
    things: (role?: string) => [...e.store.things()].filter((x) => x.state !== 'dropped' && (!role || kindName(x) === role)).map((x) => x.name),
    haps: () => [...e.store.haps()].filter((h) => h.act !== 'said'),
  };
}
export type Life = Awaited<ReturnType<typeof life>>;
