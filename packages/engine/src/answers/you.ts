// What Vidura knows, where each line came from, what an answer used, and what leaves the device.
import { toldOfSites } from '../apps-read.ts';
import { brought } from '../brought.ts';
import { own } from '../own-lock.ts';
import { sealedAt, sealedValues } from '../sealed.ts';
import { addDays, dayNo, dow, type Happening, type Id, isThing, isWork, spotOf, type Thing, upwards, goesBy, livedOn, keptForThem, isMemory } from '@vidura/core';
import type { Row } from '../api.ts';
import { upper, weekday } from '../format.ts';
import { P } from '../further-lines.ts';
import { L, SEALS } from '../lines.ts';
import { type Message, QUESTIONS, WORDS_MAX } from '@vidura/assistant/counting';
import { replyOf } from '../reply.ts';
import type { YouViews } from '../views/you.ts';
import { sentOf, whole } from '../went.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { shortDate } from './drawing.ts';
import { cardLines, cardSent, factRow, factText, facts, live, ON_CARD, usedIn, } from './known.ts';
import { copied } from './first.ts';
import { someNames } from './line.ts';
import { atGoogle, came, handed, readable, } from './reads.ts';
import { goTo, nameOf, outsider } from './rows.ts';
import { atText } from './said.ts';


type Shelf = 'people' | 'goals' | 'money' | 'body' | 'work' | 'you' | 'other';
const SHELVES: Shelf[] = ['people', 'goals', 'money', 'body', 'work', 'you', 'other'];
/** Known of somebody who has no name here: a "he" that was never settled, or a person who was forgotten. */
const UNNAMED = 'unnamed';
/** Every known line is about something, so it finds its own shelf. */
function shelf(c: Ctx, t: Thing): Shelf {
  if (t.page === 'body') return 'body'; if (t.page === 'money') return 'money'; const a = c.s.find(t.about); if (!a && keptForThem(t) && t.about !== c.w.me) return 'people'; if (!a || a.id === c.w.me) return 'you';
  if (a.role === 'person' || a.role === 'group') return 'people'; if (a.role === 'service' || a.page === 'money' || a.line?.kind === 'account' || a.line?.kind === 'spend') return 'money'; if (a.page === 'body') return 'body';
  for (const p of upwards(c.s, a)) { if (isWork(p)) return 'work'; if (p.role === 'goal') return 'goals'; } return a.role === 'project' ? 'goals' : 'other';
}
const usedBy = (c: Ctx, id: Id): Happening[] => c.s.touching(id).filter((h) => h.act === 'said' && h.effects.some((e) => e.kind === 'uses' && e.thing === id)).sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? 1 : -1));
/** How many lines a page about one thing shows before "All 14". */
const MOST = 6, WEEKS = 13;
/** What the days themselves show about somebody: what is done with them on the same weekday in most of the last thirteen weeks, and how long it takes. */
function shown(c: Ctx, about: Id): Row[] {
  const by = new Map<string, Happening[]>(), out: Row[] = [];
  for (const h of c.s.between(addDays(c.today, -7 * WEEKS), addDays(c.today, -1))) { const t = c.s.find(h.thing), name = nameOf(c.s, h); if (h.act !== 'do' || h.state !== 'done' || !h.when.start || !name || (h.about !== about && t?.about !== about)) continue; by.set(name, [...by.get(name) ?? [], h]); }
  const middle = <T>(xs: T[]): T => [...xs].sort((a, b) => (a < b ? -1 : 1))[Math.floor(xs.length / 2)];
  for (const [name, hs] of [...by].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const days = Array.from({ length: 7 }, (_, d) => hs.filter((h) => dow(h.when.day) === d)), most = days.reduce((a, b) => (b.length > a.length ? b : a)), weeks = new Set(most.map((h) => Math.floor((dayNo(c.today) - 1 - dayNo(h.when.day)) / 7))).size; if (weeks <= WEEKS / 2) continue;
    out.push({ id: `shown:${name}`, name: P.mostDays(name, weekday(most[0].when.day), c.f.clock(middle(most.map((h) => h.when.start!.slice(11))))), note: P.weeksOf(weeks, WEEKS) });
    const long = most.map((h) => h.when.minutes).filter((x): x is number => !!x); if (long.length > WEEKS / 2) out.push({ id: `length:${name}`, name: P.takesAbout(c.f.minutes(Math.round(middle(long) / 5) * 5).replace(/^(\d+)m$/, '$1 minutes')), note: P.fromDays });
  }
  return out;
}

/** Google is the one way in here (issue 171): nothing speaks of another, and nothing asks for one. */
export const byGoogle = (c: Ctx): boolean => c.place.own === 'google';
export const youViews: Omit<Impl<YouViews>, 'reads'> = {
  brought: (c) => ({ rows: brought(c) }),
  sites: (c, { ids }) => toldOfSites(c, ids),
  you(c) {
    const google = byGoogle(c), here = c.place.kind, n = facts(c).filter(live).length, shut = c.s.things().filter((t) => t.sealed).length, can = readable(c), on = can.filter((k) => came(c, k)).length + (handed(c).length ? 1 : 0);
    return {
      name: c.s.find(c.w.me)?.name || P.you, address: c.address ? P.callsYou(c.address) : L.noAddress,
      groups: [{ title: P.aboutYouHead, rows: [{ id: 'known', name: P.aboutYou, right: n ? c.f.count(n, 'thing', 'things') : P.none, go: { to: 'known' } }, { id: 'sealed', name: P.sealed, note: P.sealedNote, right: shut ? c.f.count(shut, 'thing', 'things') : P.none, go: { to: 'sealed' } }] },
        { title: P.connected, rows: [{ id: 'reads', name: P.whatIRead, right: P.someOn(on, can.length + 1), go: { to: 'reads' } }] },
        { title: here === 'phone' ? P.thisPhone : L.thisDevice, rows: [{ id: 'leaves', name: L.whatLeaves(here), go: { to: 'leaves' } }, { id: 'devices', name: L.keys.yourDevices, note: [c.place.vault && !copied(c) ? L.keys.onlyHere : '', c.place.copy ?? L.copy.none].filter(Boolean).join(' '), go: { to: 'devices' } }, ...(google ? [] : [{ id: 'recovery', name: L.recoveryKey, ...(c.place.eight ? { note: L.keys.eightAsk } : {}), right: c.place.paper ? P.keyKept : P.keyNone, go: { to: 'recovery' as const } }])] }],
      exits: [{ id: 'forget', name: P.exits.none, note: P.exits.noneNote, say: P.exits.none }],
    };
  },

  known(c, { about }) {
    const all = facts(c), now = all.filter(live), always: Row = { id: 'card', name: P.always, note: P.goWithAll(cardSent(c).length), go: { to: 'card' } }, before = all.filter((t) => !live(t)).sort((a, b) => ((a.closed ?? a.made ?? '') < (b.closed ?? b.made ?? '') ? 1 : -1));
    const places = [...c.s.things('place')].filter((t) => !!spotOf(t)).sort((a, b) => (a.name < b.name ? -1 : 1));
    const base = { always, groups: [] as Row[], rows: [] as Row[], before: [] as Row[] }, byDay = (ts: Thing[]) => [...ts].sort((a, b) => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? -1 : 1)).map((t) => factRow(c, t));
    if (about === undefined) {
      const groups = SHELVES.map((k) => ({ k, ts: now.filter((t) => shelf(c, t) === k) })).filter((x) => x.ts.length).map(({ k, ts }): Row => { const names = [...new Set(ts.map((t) => (t.about === c.w.me ? '' : c.s.find(t.about)?.name ?? '')))].filter(Boolean).sort(); return { id: k, name: P.shelves[k], ...(k !== 'you' && names.length ? { note: someNames(names) } : {}), right: String(ts.length), go: { to: 'known', about: k } }; });
      return { ...base, title: P.whatIKnow, note: now.length ? P.knownNote(c.f.count(now.length, 'thing', 'things')) : P.knowNothing, groups: [...groups, ...(places.length ? [{ id: 'places', name: P.shelfPlaces, note: someNames(places.map((t) => t.name)), right: String(places.length), go: { to: 'known' as const, about: 'places' } }] : []), ...(before.length ? [{ id: 'before', name: P.notInUse, note: P.replaced, right: String(before.length), go: { to: 'known' as const, about: 'before' } }] : [])] };
    }
    if (about === 'places') return { ...base, title: P.shelfPlaces, note: P.placesNote, places: places.map((t) => ({ id: t.id, name: t.name, ask: P.forgetPlace(t.name) })) };
    if (about === 'before') return { ...base, title: P.notInUse, note: P.replaced, before: before.map((t) => factRow(c, t)) };
    if (about === 'people') {
      const who = new Map<Id, number>(); for (const t of now) if (shelf(c, t) === 'people') { const id = c.s.find(t.about) ? t.about! : UNNAMED; who.set(id, (who.get(id) ?? 0) + 1); }
      return { ...base, title: P.shelves.people, note: P.withSubject, groups: [...who].map(([id, n]) => ({ id, name: c.s.find(id)?.name ?? P.unnamed, ...(c.s.find(id)?.text ? { note: c.s.find(id)!.text! } : {}), right: String(n), go: { to: 'known' as const, about: id } })).sort((a, b) => (a.name < b.name ? -1 : 1)) };
    }
    if ((SHELVES as string[]).includes(about)) return { ...base, title: P.shelves[about as Shelf], note: about === 'you' ? P.withYou : P.withSubject, rows: byDay(now.filter((t) => shelf(c, t) === about)), ...(now.filter((t) => shelf(c, t) === about).length > MOST ? { all: P.allOf(now.filter((t) => shelf(c, t) === about).length) } : {}) };
    const t = c.s.find(about), mine = (x: Thing) => (about === UNNAMED ? shelf(c, x) === 'people' && !c.s.find(x.about) : x.about === about), rows = now.filter(mine), worked = t ? shown(c, t.id) : [];
    return {
      ...base, title: t?.name ?? (about === UNNAMED ? P.unnamed : ''), note: [t?.role === 'person' && t.text ? `${upper(/^(a|an|the|my|your) /i.test(t.text) ? t.text : P.yourWho(t.text))}.` : '', `${upper(P.things(rows.length + worked.length))}.`].filter(Boolean).join(' '), rows: byDay(rows), before: before.filter(mine).map((x) => factRow(c, x)),
      ...(rows[0] ? { kind: P.shelves[shelf(c, rows[0])] } : {}), ...(worked.length ? { worked } : {}), ...(rows.length > MOST ? { all: P.allOf(rows.length) } : {}), ...(t ? { foot: P.comesWith(t.name) } : {}),
    };
  },

  card(c) { const all = cardLines(c); return { rows: all.map((t) => factRow(c, t)), free: Math.max(0, ON_CARD - all.length), line: P.cardLine(cardSent(c).length, !!all[0] && goesBy(all[0].id, 'address')), foot: P.cardFoot(ON_CARD, all.length) }; },

  fact(c, { id }) {
    const t = c.s.find(id); if (!keptForThem(t)) return { text: '', about: '', from: { text: '' }, since: '', replaces: [], usedIn: [], always: false, source: '', words: '', ask: '', foot: '' };
    const src = t.from?.map((x) => c.s.get(x.id)).find((r) => !!r), go = goTo(c, src), was = c.s.find(t.replaces);
    return {
      source: t.via === 'worked' ? L.workedOut : L.youToldMe, words: goesBy(t.id, 'address') ? t.text ?? '' : t.name, ask: was ? P.forgetWithOld : P.forgetFact, foot: P.factFoot(c.place.kind, !!c.joined, !!src && isThing(src) && src.role === 'note'),
      text: factText(c, t), about: t.about === c.w.me ? P.you : c.s.find(t.about)?.name ?? '', always: !!t.always || goesBy(t.id, 'address'), since: t.made ? `${c.f.day(livedOn(c.w, t.made), { long: true }).replace(/^\S+ /, '')} ${livedOn(c.w, t.made).slice(0, 4)}` : P.unknown,
      from: { text: t.via === 'worked' ? L.workedOut : src ? isThing(src) ? outsider(c, src) ? L.fromShared(src.name) : P.yourNote(src.name) : L.quote(src.text ?? '') : L.youToldMe, ...(go ? { go } : {}) },
      replaces: was ? [{ id: was.id, name: was.name, note: P.neverUsed }] : [], usedIn: usedBy(c, id).slice(0, 20).map((h) => ({ id: h.id, name: h.text ?? '', lead: shortDate(c, h.when.day), go: { to: 'turn', id: h.id } })),
    };
  },

  used(c, { answer }) {
    const h = c.s.get(answer), r = h && !isThing(h) ? replyOf(h) : undefined; if (!h || isThing(h) || !r) return { title: '', left: P.nothingSent, card: [], groups: [], when: '' };
    const { card, rows } = usedIn(c, h), no = new Set(c.s.between(h.when.day, c.today).filter((x) => x.act === 'answer' && x.instead === h.id).map((x) => x.thing)), sent = sentOf(h).length > 0;
    const of = (id: Id) => { const x = c.s.get(id); return !x || (!isThing(x) && x.act !== 'said') ? 'day' : keptForThem(x) ? 'known' : !isThing(x) || x.role === 'note' ? 'words' : 'day'; };
    const drawn = rows.map((x) => {
      const t = c.s.find(x.id), known = isMemory(t); if (no.has(x.id)) return { ...x, note: P.notForThis }; if (!c.s.get(x.id) || (known && !live(t))) return x;
      return { ...x, ways: [...(known ? [{ how: 'untrue' as const, label: P.wrongFact }] : []), { how: 'not-for-this' as const, label: P.rightNotThis }] };
    });
    return {
      title: P.usedFor(h.text ?? ''), when: atText(c, h), card, groups: ([['day', P.fromYourDay], ['known', P.fromKnown], ['words', P.fromWords]] as const).map(([k, title]) => ({ title, rows: drawn.filter((x) => of(x.id) === k) })).filter((g) => g.rows.length),
      ...(card.length ? { always: { id: 'card', name: P.always, note: P.cardWent(card.length), go: { to: 'card' as const } } } : {}), ...(sent && outOf(c, h).length ? { out: { title: P.leftOut, rows: [{ id: 'out', name: upper(outOf(c, h).join(', ').replace(/, ([^,]*)$/, ' and $1')), note: P.didNotGo }] } } : {}),
      left: sent ? P.wentToModel(rows.length, card.length) : P.nothingSent, ...(sent ? { request: sentOf(h).map((x) => whole(x, P.wordsGone)).join('\n\n') } : {}),
    };
  },

  sealed: (c) => ({ note: byGoogle(c) ? P.googleSealed : own(L.keys.sealedNote[c.place.lock ?? 'none'], c.place.own), none: c.place.coming || c.place.behind ? L.keys.sealedNotHere : L.keys.sealedNone, ...(c.place.sealedGone && Object.keys(SEALS).some((k) => sealedAt(c.s, k).thing?.sealed) ? { gone: L.keys.gone } : {}), rows: Object.entries(SEALS).map(([kind, name]) => { const t = sealedAt(c.s, kind).thing, all = sealedValues(c.s, kind); return { kind, name, use: P.sealUse[kind], set: !!t?.sealed, ...(t ? { id: t.id } : {}), ...(all.length > 1 ? { apart: all.map(({ at }) => { const w = c.wrote?.(at); return { key: at, note: w ? L.keys.sealedOn(w.where, w.when) : '' }; }) } : {}) }; }) }),

  leaves(c) {
    const sent = [...c.s.haps()].filter((h) => h.act === 'said' && sentOf(h).length).sort((a, b) => ((a.when.start ?? '') < (b.when.start ?? '') ? 1 : -1)).slice(0, 30);
    return { title: P.whatLeavesTitle(c.place.kind), now: P.goesNow(c.place.kind, !!c.joined, c.model === 'yes', c.counts?.state === 'yes'), promises: P.promises(c.place.kind, !!c.joined, c.model, c.counts?.state, c.place.own === 'google'), ...(atGoogle(c) ? { google: true as const } : {}), ...(c.counts ? { counts: countsOf(c, c.counts), tell: { title: L.tell.title, note: L.tell.note, max: WORDS_MAX } } : {}), foot: P.leavesFoot(c.place.kind), log: sent.map((h) => ({ id: h.id, name: h.text ?? '', right: atText(c, h), go: { to: 'used', answer: h.id } })) };
  },

  recovery(c) {
    const more = !!c.place.ways?.some((w) => w.name === L.keys.passkey || w.name === L.keys.google) || (c.place.devices ?? []).filter((d) => !d.closed).length > 1, to = c.address ? `, ${c.address}` : '';
    return { ...(c.place.asked ? { asked: c.place.asked } : {}), ...c.place.guests?.recovery(c.place), about: P.keyAbout(c.place.kind, more), can: !!c.place.vault, state: c.place.paper ? 'kept' : 'none', note: c.place.paper ? P.keyIsKept : more ? P.keyLast(to) : P.keyWarning(c.place.kind, to) };
  },

  devices(c) {
    const ds = c.place.devices ?? [], ways = c.place.ways ?? [];
    return {
      ...c.place.guests?.devices(c.place), ...(c.place.alone && !c.place.early && !byGoogle(c) ? { line: L.keys.alone } : {}), copy: c.place.copy ?? L.copy.none, link: !!c.place.vault && ways.some((w) => !w.unsure), passkey: !!c.place.vault && !ways.some((w) => w.name === L.keys.passkey), google: ways.some((w) => w.name === L.keys.google),
      ...(c.place.everyone ? { told: c.place.everyone.map(({ fresh: _, off: __, ...row }) => row) } : {}),
      devices: ds.map((d) => ({ id: d.id, name: d.name, note: d.note, ...(d.thisOne && !c.place.vault ? {} : { go: { to: 'device' as const, id: d.id } }) })), ways: ways.map((w) => ({ id: w.id, name: w.name, note: w.note, go: w.name === L.keys.paper && !w.unsure ? { to: 'recovery' as const } : { to: 'device' as const, id: w.id } })),
    };
  },
  device(c, { id }) {
    const d = c.place.devices?.find((x) => x.id === id), w = c.place.ways?.find((x) => x.id === id), x = d ?? w; if (!x) return { name: L.keys.wayGone, note: '', thisOne: false, is: 'gone', lost: [] };
    return { name: x.name, note: x.note, thisOne: !!d?.thisOne, is: d ? 'device' : x.name === L.keys.paper ? 'paper' : 'passkey', lost: d ? [...(d.thisOne && c.doubts?.().length ? [L.waitsToo(c.doubts().length, 'shut')] : []), ...(byGoogle(c) ? P.googleLost : L.keys.lost)] : [], ...(d && c.place.guests?.device(c.place, d)), ...(c.place.guest && !d?.thisOne ? { wait: L.keys.guest } : {}) };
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
  return [has(bodily) && !went(bodily) && !/\b(sleep|asleep|slept|weight)\b/i.test((r.facts ?? []).map((f) => f.text).join(' ') + (r.sums ?? []).map((x) => x.covers).join(' ')) ? L.health.toLowerCase() : '', has((t) => t.role === 'note' && !isMemory(t)) && !went((t) => t.role === 'note' && !isMemory(t)) ? P.yourNotes : ''].filter(Boolean);
}
