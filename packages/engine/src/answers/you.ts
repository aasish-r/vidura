// What Vidura knows, where each line came from, what an answer used, and what leaves the device.
import { own } from '../own-lock.ts';
import { sealedAt, sealedValues } from '../sealed.ts';
import { addDays, dayNo, dow, type Happening, type Id, isThing, type Thing, goesBy, livedOn } from '@vidura/core';
import type { Row } from '../api.ts';
import { spoken, upper, weekday } from '../format.ts';
import { L, SEALS } from '../lines.ts';
import { type Message, QUESTIONS, WORDS_MAX } from '@vidura/assistant/counting';
import { replyOf } from '../reply.ts';
import type { YouViews } from '../views/you.ts';
import { sentOf, whole } from '../went.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { shortDate } from './drawing.ts';
import { copied } from './first.ts';
import { someNames } from './line.ts';
import { dayRow, goTo, nameOf, outsider } from './rows.ts';
import { atText } from './said.ts';

export const ON_CARD = 20;
const facts = (c: Ctx): Thing[] => c.s.things('known').filter((t) => !t.sealed && !t.with);
const live = (t: Thing) => t.state !== 'dropped';
/** How a known line reads. The form of address is stored as the word itself. */
export const factText = (c: Ctx, t: Thing): string => goesBy(t.id, 'address') ? (t.text ? L.iCallYou(t.text) : L.noAddress) : t.name;
/** Those of them that leave with an answer. How to address her is put in here, on the device, and is never sent. */
const cardSent = (c: Ctx): Thing[] => cardLines(c).filter((t) => !goesBy(t.id, 'address'));
export const cardLines = (c: Ctx): Thing[] => facts(c).filter((t) => live(t) && (t.always || goesBy(t.id, 'address'))).sort((a, b) => (goesBy(a.id, 'address') ? -1 : goesBy(b.id, 'address') ? 1 : (a.made ?? '') + a.id < (b.made ?? '') + b.id ? -1 : 1));

type Shelf = 'people' | 'goals' | 'money' | 'body' | 'work' | 'you' | 'other';
const SHELVES: Shelf[] = ['people', 'goals', 'money', 'body', 'work', 'you', 'other'];
/** Every known line is about something, so it finds its own shelf. */
function shelf(c: Ctx, t: Thing): Shelf {
  if (t.page === 'body') return 'body'; if (t.page === 'money') return 'money'; const a = c.s.find(t.about); if (!a || a.id === c.w.me) return 'you';
  if (a.role === 'person' || a.role === 'group') return 'people'; if (a.role === 'service' || a.page === 'money' || a.line?.kind === 'account' || a.line?.kind === 'spend') return 'money'; if (a.page === 'body') return 'body';
  for (let p: Thing | undefined = a; p; p = c.s.find(p.parent)) { if (goesBy(p.id, 'work')) return 'work'; if (p.role === 'goal') return 'goals'; } return a.role === 'project' ? 'goals' : 'other';
}
/** Where a line came from, in a few words. */
export function whence(c: Ctx, t: Thing): string {
  const day = t.made && spoken(c.f, livedOn(c.w, t.made), c.today), src = t.from?.[0], of = src && c.s.get(src.id); if (t.via === 'worked') return L.workedOut;
  return of && isThing(of) && of.role === 'note' ? outsider(c, of) ? L.fromShared(of.name) : L.fromNote(of.name) : day ? L.saidOn(day) : L.youToldMe;
}
const factRow = (c: Ctx, t: Thing): Row => ({ id: t.id, name: factText(c, t), note: whence(c, t), go: { to: 'fact', id: t.id } });
const usedBy = (c: Ctx, id: Id): Happening[] => c.s.touching(id).filter((h) => h.act === 'said' && h.effects.some((e) => e.kind === 'uses' && e.thing === id)).sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? 1 : -1));
const READS = ['calendar', 'health', 'mail', 'screen'] as const;
const reads = (c: Ctx, k: string): boolean => { const t = c.s.find(`reads:${k}`); return !!t && t.state !== 'dropped'; };
/** Has anything ever come from it? That it was switched on is the person's wish and says nothing about it. */
const CAME: Record<(typeof READS)[number], (h: Happening) => boolean> = {
  calendar: (h) => h.via === 'read' && (h.id.startsWith('cal:') || (h.act === 'do' && !h.effects.length)), mail: () => false,
  health: (h) => h.via === 'measured' && (/^(slept|steps|weight|cycle|moved):/.test(h.id) || h.effects.some((e) => ['sleep', 'steps', 'weight', 'cycle', 'exercise'].includes(e.thing))),
  screen: (h) => h.via === 'measured' && (h.id.startsWith('screen:') || h.effects.some((e) => e.thing === 'screen')),
};
/** The stamp of the newest record that came from each, in one walk through all of them. Kept until something is written. */
const newest = (c: Ctx): Partial<Record<(typeof READS)[number], string>> => c.s.once('came from', () => {
  const out: Partial<Record<(typeof READS)[number], string>> = {};
  for (const r of c.s.recs.values()) { if ((r.via !== 'read' && r.via !== 'measured') || r.gone || isThing(r)) continue; for (const k of READS) if (CAME[k](r)) { const at = c.s.wrote(r.id, 'act') ?? ''; if (at >= (out[k] ?? '')) out[k] = at; } }
  return out;
});
const came = (c: Ctx, k: (typeof READS)[number]): boolean => reads(c, k) && newest(c)[k] !== undefined;
/** When the phone last brought something new from it, for a device that cannot read it itself. */
const lastNew = (c: Ctx, k: (typeof READS)[number]): string | undefined => { const last = newest(c)[k]; return last ? c.wrote?.(last).when : undefined; };
/** What can be read at all. Mail waits for its switch, so nobody is offered it; one that is on is shown, so that it can be turned off. */
const readable = (c: Ctx) => READS.filter((k) => k !== 'mail' || reads(c, k));
const handed = (c: Ctx): Thing[] => c.s.things('file').filter((t) => !t.with && !t.parent);

/** How many lines a page about one thing shows before "All 14". */
const MOST = 6, WEEKS = 13;
/** What the days themselves show about somebody: what is done with them on the same weekday in most of the last thirteen weeks, and how long it takes. */
function shown(c: Ctx, about: Id): Row[] {
  const by = new Map<string, Happening[]>(), out: Row[] = [];
  for (const h of c.s.between(addDays(c.today, -7 * WEEKS), addDays(c.today, -1))) { const t = c.s.find(h.thing), name = nameOf(c.s, h); if (h.act !== 'do' || h.state !== 'done' || !h.when.start || !name || (h.about !== about && t?.about !== about)) continue; by.set(name, [...by.get(name) ?? [], h]); }
  const middle = <T>(xs: T[]): T => [...xs].sort((a, b) => (a < b ? -1 : 1))[Math.floor(xs.length / 2)];
  for (const [name, hs] of [...by].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const days = Array.from({ length: 7 }, (_, d) => hs.filter((h) => dow(h.when.day) === d)), most = days.reduce((a, b) => (b.length > a.length ? b : a)), weeks = new Set(most.map((h) => Math.floor((dayNo(c.today) - 1 - dayNo(h.when.day)) / 7))).size; if (weeks <= WEEKS / 2) continue;
    out.push({ id: `shown:${name}`, name: L.mostDays(name, weekday(most[0].when.day), c.f.clock(middle(most.map((h) => h.when.start!.slice(11))))), note: L.weeksOf(weeks, WEEKS) });
    const long = most.map((h) => h.when.minutes).filter((x): x is number => !!x); if (long.length > WEEKS / 2) out.push({ id: `length:${name}`, name: L.takesAbout(c.f.minutes(Math.round(middle(long) / 5) * 5).replace(/^(\d+)m$/, '$1 minutes')), note: L.fromDays });
  }
  return out;
}

export const youViews: Impl<YouViews> = {
  you(c) {
    const here = c.place.kind, n = facts(c).filter(live).length, shut = c.s.things().filter((t) => t.sealed).length, can = readable(c), on = can.filter((k) => came(c, k)).length + (handed(c).length ? 1 : 0);
    return {
      name: c.s.find(c.w.me)?.name || L.you, address: c.address ? L.callsYou(c.address) : L.noAddress,
      groups: [{ title: L.aboutYouHead, rows: [{ id: 'known', name: L.aboutYou, right: n ? c.f.count(n, 'thing', 'things') : L.none, go: { to: 'known' } }, { id: 'sealed', name: L.sealed, note: L.sealedNote, right: shut ? c.f.count(shut, 'thing', 'things') : L.none, go: { to: 'sealed' } }] },
        { title: L.connected, rows: [{ id: 'reads', name: L.whatIRead, right: L.someOn(on, can.length + 1), go: { to: 'reads' } }] },
        { title: here === 'phone' ? L.thisPhone : L.thisDevice, rows: [{ id: 'leaves', name: L.whatLeaves(here), go: { to: 'leaves' } }, { id: 'devices', name: L.keys.yourDevices, note: [c.place.vault && !copied(c) ? L.keys.onlyHere : '', c.place.copy ?? L.copy.none].filter(Boolean).join(' '), go: { to: 'devices' } }, { id: 'recovery', name: L.recoveryKey, ...(c.place.eight ? { note: L.keys.eightAsk } : {}), right: c.place.paper ? L.keyKept : L.keyNone, go: { to: 'recovery' } }] }],
      exits: [{ id: 'export', name: L.exits.all, note: L.exits.allNote, say: L.exits.all }, { id: 'forget', name: L.exits.none, note: L.exits.noneNote, say: L.exits.none }],
    };
  },

  known(c, { about }) {
    const all = facts(c), now = all.filter(live), always: Row = { id: 'card', name: L.always, note: L.goWithAll(cardSent(c).length), go: { to: 'card' } }, before = all.filter((t) => !live(t)).sort((a, b) => ((a.closed ?? a.made ?? '') < (b.closed ?? b.made ?? '') ? 1 : -1));
    const base = { always, groups: [] as Row[], rows: [] as Row[], before: [] as Row[] }, byDay = (ts: Thing[]) => [...ts].sort((a, b) => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? -1 : 1)).map((t) => factRow(c, t));
    if (about === undefined) {
      const groups = SHELVES.map((k) => ({ k, ts: now.filter((t) => shelf(c, t) === k) })).filter((x) => x.ts.length).map(({ k, ts }): Row => { const names = [...new Set(ts.map((t) => (t.about === c.w.me ? '' : c.s.find(t.about)?.name ?? '')))].filter(Boolean).sort(); return { id: k, name: L.shelves[k], ...(k !== 'you' && names.length ? { note: someNames(names) } : {}), right: String(ts.length), go: { to: 'known', about: k } }; });
      return { ...base, title: L.whatIKnow, note: now.length ? L.knownNote(c.f.count(now.length, 'thing', 'things')) : L.knowNothing, groups: [...groups, ...(before.length ? [{ id: 'before', name: L.notInUse, note: L.replaced, right: String(before.length), go: { to: 'known' as const, about: 'before' } }] : [])] };
    }
    if (about === 'before') return { ...base, title: L.notInUse, note: L.replaced, before: before.map((t) => factRow(c, t)) };
    if (about === 'people') {
      const who = new Map<Id, number>(); for (const t of now) if (shelf(c, t) === 'people') who.set(t.about!, (who.get(t.about!) ?? 0) + 1);
      return { ...base, title: L.shelves.people, note: L.withSubject, groups: [...who].map(([id, n]) => ({ id, name: c.s.find(id)?.name ?? '', ...(c.s.find(id)?.text ? { note: c.s.find(id)!.text! } : {}), right: String(n), go: { to: 'known' as const, about: id } })).sort((a, b) => (a.name < b.name ? -1 : 1)) };
    }
    if ((SHELVES as string[]).includes(about)) return { ...base, title: L.shelves[about as Shelf], note: L.withSubject, rows: byDay(now.filter((t) => shelf(c, t) === about)), ...(now.filter((t) => shelf(c, t) === about).length > MOST ? { all: L.allOf(now.filter((t) => shelf(c, t) === about).length) } : {}) };
    const t = c.s.find(about), mine = (x: Thing) => x.about === about, rows = now.filter(mine), worked = t ? shown(c, t.id) : [];
    return {
      ...base, title: t?.name ?? '', note: [t?.role === 'person' && t.text ? `${upper(/^(a|an|the|my|your) /i.test(t.text) ? t.text : L.yourWho(t.text))}.` : '', `${upper(L.things(rows.length + worked.length))}.`].filter(Boolean).join(' '), rows: byDay(rows), before: before.filter(mine).map((x) => factRow(c, x)),
      ...(rows[0] ? { kind: L.shelves[shelf(c, rows[0])] } : {}), ...(worked.length ? { worked } : {}), ...(rows.length > MOST ? { all: L.allOf(rows.length) } : {}), ...(t ? { foot: L.comesWith(t.name) } : {}),
    };
  },

  card(c) { const all = cardLines(c); return { rows: all.map((t) => factRow(c, t)), free: Math.max(0, ON_CARD - all.length), line: L.cardLine(cardSent(c).length, !!all[0] && goesBy(all[0].id, 'address')), foot: L.cardFoot(ON_CARD, all.length) }; },

  fact(c, { id }) {
    const t = c.s.find(id); if (t?.role !== 'known' || t.sealed) return { text: '', about: '', from: { text: '' }, since: '', replaces: [], usedIn: [], always: false, source: '', words: '', ask: '', foot: '' };
    const src = t.from?.map((x) => c.s.get(x.id)).find((r) => !!r), go = goTo(c, src), was = c.s.find(t.replaces);
    return {
      source: t.via === 'worked' ? L.workedOut : L.youToldMe, words: goesBy(t.id, 'address') ? t.text ?? '' : t.name, ask: was ? L.forgetWithOld : L.forgetFact, foot: L.factFoot(c.place.kind, !!c.joined, !!src && isThing(src) && src.role === 'note'),
      text: factText(c, t), about: t.about === c.w.me ? L.you : c.s.find(t.about)?.name ?? '', always: !!t.always || goesBy(t.id, 'address'), since: t.made ? `${c.f.day(livedOn(c.w, t.made), { long: true }).replace(/^\S+ /, '')} ${livedOn(c.w, t.made).slice(0, 4)}` : L.unknown,
      from: { text: t.via === 'worked' ? L.workedOut : src ? isThing(src) ? outsider(c, src) ? L.fromShared(src.name) : L.yourNote(src.name) : L.quote(src.text ?? '') : L.youToldMe, ...(go ? { go } : {}) },
      replaces: was ? [{ id: was.id, name: was.name, note: L.neverUsed }] : [], usedIn: usedBy(c, id).slice(0, 20).map((h) => ({ id: h.id, name: h.text ?? '', lead: shortDate(c, h.when.day), go: { to: 'turn', id: h.id } })),
    };
  },

  used(c, { answer }) {
    const h = c.s.get(answer), r = h && !isThing(h) ? replyOf(h) : undefined; if (!h || isThing(h) || !r) return { title: '', left: L.nothingSent, card: [], groups: [], when: '' };
    const { card, rows } = usedIn(c, h), no = new Set(c.s.between(h.when.day, c.today).filter((x) => x.act === 'answer' && x.instead === h.id).map((x) => x.thing)), sent = sentOf(h).length > 0;
    const of = (id: Id) => { const x = c.s.get(id); return !x || (!isThing(x) && x.act !== 'said') ? 'day' : !isThing(x) || x.role === 'note' ? 'words' : x.role === 'known' ? 'known' : 'day'; };
    const drawn = rows.map((x) => {
      const t = c.s.find(x.id), known = t?.role === 'known'; if (no.has(x.id)) return { ...x, note: L.notForThis }; if (!c.s.get(x.id) || (known && !live(t))) return x;
      return { ...x, ways: [...(known ? [{ how: 'untrue' as const, label: L.wrongFact }] : []), { how: 'not-for-this' as const, label: L.rightNotThis }] };
    });
    return {
      title: L.usedFor(h.text ?? ''), when: atText(c, h), card, groups: ([['day', L.fromYourDay], ['known', L.fromKnown], ['words', L.fromWords]] as const).map(([k, title]) => ({ title, rows: drawn.filter((x) => of(x.id) === k) })).filter((g) => g.rows.length),
      ...(card.length ? { always: { id: 'card', name: L.always, note: L.cardWent(card.length), go: { to: 'card' as const } } } : {}), ...(sent && outOf(c, h).length ? { out: { title: L.leftOut, rows: [{ id: 'out', name: upper(outOf(c, h).join(', ').replace(/, ([^,]*)$/, ' and $1')), note: L.didNotGo }] } } : {}),
      left: sent ? L.wentToModel(rows.length, card.length) : L.nothingSent, ...(sent ? { request: sentOf(h).map((x) => whole(x, L.wordsGone)).join('\n\n') } : {}),
    };
  },

  sealed: (c) => ({ note: own(L.keys.sealedNote[c.place.lock ?? 'none'], c.place.own), none: c.place.coming || c.place.behind ? L.keys.sealedNotHere : L.keys.sealedNone, ...(c.place.sealedGone && Object.keys(SEALS).some((k) => sealedAt(c.s, k).thing?.sealed) ? { gone: L.keys.gone } : {}), rows: Object.entries(SEALS).map(([kind, name]) => { const t = sealedAt(c.s, kind).thing, all = sealedValues(c.s, kind); return { kind, name, use: L.sealUse[kind], set: !!t?.sealed, ...(t ? { id: t.id } : {}), ...(all.length > 1 ? { apart: all.map(({ at }) => { const w = c.wrote?.(at); return { key: at, note: w ? L.keys.sealedOn(w.where, w.when) : '' }; }) } : {}) }; }) }),

  reads(c) {
    const n = handed(c).length, kind = c.place.kind, phone = kind === 'phone', can = readable(c), at = c.address ? `, ${c.address}` : '';
    const row = (k: (typeof READS)[number]) => { const on = reads(c, k), has = came(c, k), able = phone || k === 'mail'; return { source: k, name: L.reads[k].name, note: able ? L.reads[k].note : has ? L.byPhone(lastNew(c, k)) : L.onlyOnPhone, on, came: has, can: able, ...(on && (able || !has) ? { right: has ? L.on : L.notYet } : {}) }; };
    return {
      line: L.readsLine(kind, can.length + 1, at), foot: L.readsFoot, leaves: { id: 'leaves', name: L.whatLeaves(kind), go: { to: 'leaves' } },
      rows: [...can.map(row), { source: 'files' as const, name: L.reads.files.name, note: L.reads.files.note, on: n > 0, came: n > 0, can: true, ...(n ? { right: c.f.count(n, 'file', 'files') } : {}) }],
    };
  },

  leaves(c) {
    const sent = [...c.s.haps()].filter((h) => h.act === 'said' && sentOf(h).length).sort((a, b) => ((a.when.start ?? '') < (b.when.start ?? '') ? 1 : -1)).slice(0, 30);
    return { title: L.whatLeavesTitle(c.place.kind), promises: L.promises(c.place.kind, !!c.joined, c.model, c.counts?.state), ...(c.counts ? { counts: countsOf(c, c.counts), tell: { title: L.tell.title, note: L.tell.note, max: WORDS_MAX } } : {}), foot: L.leavesFoot(c.place.kind), log: sent.map((h) => ({ id: h.id, name: h.text ?? '', right: atText(c, h), go: { to: 'used', answer: h.id } })) };
  },

  recovery(c) {
    const more = !!c.place.ways?.some((w) => w.name === L.keys.passkey) || (c.place.devices ?? []).filter((d) => !d.closed).length > 1, to = c.address ? `, ${c.address}` : '';
    return { ...(c.place.asked ? { asked: c.place.asked } : {}), ...(c.place.came ? { came: c.place.came } : {}), ...(c.place.eight ? { eight: L.keys.eight } : {}), ...(c.place.devices?.some((d) => d.thisOne && d.guest) ? { without: L.keys.withoutGuest(c.place.devices.find((d) => d.thisOne)!.number ?? '') } : {}), about: L.keyAbout(c.place.kind, more), can: !!c.place.vault, state: c.place.paper ? 'kept' : 'none', note: c.place.paper ? L.keyIsKept : more ? L.keyLast(to) : L.keyWarning(c.place.kind, to) };
  },

  devices(c) {
    const ds = c.place.devices ?? [], ways = c.place.ways ?? [];
    return {
      ...(c.place.alone ? { line: L.keys.alone } : ds.some((d) => d.thisOne && d.guest) ? { line: L.keys.myNumber(ds.find((d) => d.thisOne)!.number ?? '') } : {}), copy: c.place.copy ?? L.copy.none, link: !!c.place.vault && ways.some((w) => !w.unsure), passkey: !!c.place.vault && !ways.some((w) => w.name === L.keys.passkey),
      devices: ds.map((d) => ({ id: d.id, name: d.name, note: d.note, ...(d.thisOne && !c.place.vault ? {} : { go: { to: 'device' as const, id: d.id } }) })), ways: ways.map((w) => ({ id: w.id, name: w.name, note: w.note, go: w.name === L.keys.paper && !w.unsure ? { to: 'recovery' as const } : { to: 'device' as const, id: w.id } })),
    };
  },
  device(c, { id }) {
    const d = c.place.devices?.find((x) => x.id === id), w = c.place.ways?.find((x) => x.id === id), x = d ?? w; if (!x) return { name: L.keys.wayGone, note: '', thisOne: false, is: 'gone', lost: [] };
    return { name: x.name, note: x.note, thisOne: !!d?.thisOne, is: d ? 'device' : x.name === L.keys.paper ? 'paper' : 'passkey', lost: d ? L.keys.lost : [], ...(d?.key && !d.thisOne ? { key: L.keys.keyToo } : {}), ...(d?.number && (d.thisOne || !d.guest) ? { number: L.keys.number(d.number) } : {}), ...(d?.guest && !d.thisOne && !c.place.devices!.some((x) => x.thisOne && x.guest) ? { guest: L.keys.yours } : {}), ...(c.place.guest && !d?.thisOne ? { wait: L.keys.guest } : {}) };
  },
};

/** What goes next, what went, and the whole list. The list is the one the device draws from, so that nothing can be asked that does not stand here. */
function countsOf(c: Ctx, k: NonNullable<Ctx['counts']>): NonNullable<YouViews['leaves']['out']['counts']> {
  const month = (m: string) => `${c.f.month(m, { long: true })} ${m.slice(0, 4)}`;
  const row = (id: string, m: Message, truth: boolean | undefined, right?: string): Row => ({ ...('stay' in m
    ? { id, name: m.stay ? L.counts.here(m.stay, !!m.relies) : L.counts.saidYes, note: upper(L.counts.with(month(m.joined), m.on)) }
    : { id, name: QUESTIONS[m.ask].ask, note: [`${L.counts.answer(m.yes)}${truth !== undefined && truth !== m.yes ? `, ${L.counts.turned}` : ''}`, L.counts.with('', m.on)].join(', ') }), ...(right ? { right } : {}) });
  const of = (about: 'product' | 'life') => Object.values(QUESTIONS).filter((q) => q.about === about).map((q) => q.ask);
  return {
    ...(k.next ? { next: row('next', k.next.m, k.next.truth) } : {}), goes: k.next ? L.counts.goes(c.f.day(k.next.day, { from: c.today })) : '', hold: L.counts.hold, went: k.went.map((x, i) => row(`went:${i}`, x.m, x.truth, c.f.day(x.day, { from: c.today }))),
    list: [{ title: L.counts.product, note: L.counts.productNote, rows: of('product') }, { title: L.counts.life, note: L.counts.lifeNote, rows: of('life') }, { title: L.counts.stay, note: L.counts.stayNote, rows: L.counts.stays }],
  };
}

/** What there is and what did not go: health, notes and money, named only when the answer had nothing of theirs. */
function outOf(c: Ctx, h: Happening): string[] {
  const r = replyOf(h)!, ids = [...r.uses ?? [], ...(r.facts ?? []).map((f) => f.about)], used = ids.map((id) => c.s.get(id ?? '')).filter((x) => !!x), things = [...c.s.things()], bodily = (t: Thing | undefined) => t?.page === 'body' || t?.line?.kind === 'body';
  const has = (of: (t: Thing) => boolean) => things.some((t) => !t.sealed && !t.with && of(t)), went = (of: (t: Thing) => boolean) => used.some((x) => isThing(x) ? of(x) : [x.thing, ...x.effects.map((e) => e.thing)].some((id) => { const t = c.s.find(id); return !!t && of(t); }));
  return [has(bodily) && !went(bodily) && !/\b(sleep|asleep|slept|weight)\b/i.test((r.facts ?? []).map((f) => f.text).join(' ') + (r.sums ?? []).map((x) => x.covers).join(' ')) ? L.health.toLowerCase() : '', has((t) => t.role === 'note') && !went((t) => t.role === 'note') ? L.yourNotes : ''].filter(Boolean);
}

/** Everything an answer took, by record and by figure. The count under the answer is the length of this. */
export function usedIn(c: Ctx, h: Happening): { card: Row[]; rows: Row[] } {
  const r = replyOf(h), sent = sentOf(h); if (!r || !sent.length) return { card: [], rows: [] };
  const card = sent.some((x) => x.job === 'weigh') ? cardSent(c) : [], on = new Set(card.map((t) => t.id));
  const rows = [...new Set(r.uses ?? [])].filter((id) => !on.has(id)).map((id): Row => {
    const x = c.s.get(id), go = goTo(c, x); if (!x) return { id, name: L.goneSince };                    // it was used then, and has been forgotten since
    return { id, name: isThing(x) ? factText(c, x) : x.act === 'said' ? L.quote(x.text ?? '') : nameOf(c.s, x), note: isThing(x) ? x.role === 'known' ? whence(c, x) : L.kinds[x.role] ?? x.role : x.act === 'said' ? L.saidOn(spoken(c.f, x.when.day, c.today)) : dayRow(c, x).time?.from ?? c.f.day(x.when.day, { from: c.today }), ...(go ? { go } : {}) };
  });
  return { card: card.map((t) => factRow(c, t)), rows: [...rows, ...(r.facts ?? []).map((f, i) => ({ id: `figure:${i}`, name: f.text }))] };
}
