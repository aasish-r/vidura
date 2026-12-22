// What Vidura knows, where each line came from, what an answer used, and what leaves the device.
import { type Happening, type Id, isThing, type Thing } from '@vidura/core';
import type { Row } from '../api.ts';
import { spoken, upper } from '../format.ts';
import { L, SEALS } from '../lines.ts';
import { replyOf } from '../reply.ts';
import type { YouViews } from '../views/you.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { someNames } from './line.ts';
import { dayRow, goTo, nameOf } from './rows.ts';
import { atText } from './said.ts';

export const ON_CARD = 20;
const facts = (c: Ctx): Thing[] => c.s.things('known').filter((t) => !t.sealed && !t.with);
const live = (t: Thing) => t.state !== 'dropped';
/** How a known line reads. The form of address is stored as the word itself. */
export const factText = (c: Ctx, t: Thing): string => t.id === 'address' ? (t.text ? L.iCallYou(t.text) : L.noAddress) : t.name;
export const cardLines = (c: Ctx): Thing[] => facts(c).filter((t) => live(t) && (t.always || t.id === 'address')).sort((a, b) => (a.id === 'address' ? -1 : b.id === 'address' ? 1 : (a.made ?? '') + a.id < (b.made ?? '') + b.id ? -1 : 1));

type Shelf = 'people' | 'goals' | 'money' | 'body' | 'work' | 'you' | 'other';
const SHELVES: Shelf[] = ['people', 'goals', 'money', 'body', 'work', 'you', 'other'];
/** Every known line is about something, so it finds its own shelf. */
function shelf(c: Ctx, t: Thing): Shelf {
  if (t.page === 'body') return 'body'; if (t.page === 'money') return 'money'; const a = c.s.find(t.about); if (!a || a.id === c.w.me) return 'you';
  if (a.role === 'person' || a.role === 'group') return 'people'; if (a.role === 'service' || a.page === 'money' || a.line?.kind === 'account' || a.line?.kind === 'spend') return 'money'; if (a.page === 'body') return 'body';
  for (let p: Thing | undefined = a; p; p = c.s.find(p.parent)) { if (p.id === 'work') return 'work'; if (p.role === 'goal') return 'goals'; } return a.role === 'project' ? 'goals' : 'other';
}
/** Where a line came from, in a few words. */
function whence(c: Ctx, t: Thing): string {
  const day = t.made && spoken(c.f, t.made.slice(0, 10), c.today), src = t.from?.[0], of = src && c.s.get(src.id); if (t.via === 'worked') return L.workedOut;
  return of && isThing(of) && of.role === 'note' ? L.fromNote(of.name) : day ? L.saidOn(day) : L.youToldMe;
}
const factRow = (c: Ctx, t: Thing): Row => ({ id: t.id, name: factText(c, t), note: whence(c, t), go: { to: 'fact', id: t.id } });
const usedBy = (c: Ctx, id: Id): Happening[] => c.s.touching(id).filter((h) => h.act === 'said' && h.effects.some((e) => e.kind === 'uses' && e.thing === id)).sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? 1 : -1));
const READS = ['calendar', 'health', 'mail', 'screen'] as const;
const reads = (c: Ctx, k: string): boolean => { const t = c.s.find(`reads:${k}`); return !!t && t.state !== 'dropped'; };
const handed = (c: Ctx): Thing[] => c.s.things('file').filter((t) => !t.with && !t.parent);

export const youViews: Impl<YouViews> = {
  you(c) {
    const here = c.place.kind, n = facts(c).filter(live).length, shut = c.s.things().filter((t) => t.sealed).length, on = READS.filter((k) => reads(c, k)).length + (handed(c).length ? 1 : 0);
    return {
      name: c.s.find(c.w.me)?.name || L.you, address: c.address ? L.callsYou(c.address) : L.noAddress, devices: c.place.devices ?? [{ id: 'this', name: here === 'phone' ? L.thisPhone : L.thisDevice, note: '', thisOne: true }],
      rows: [{ id: 'known', name: L.aboutYou, right: c.f.count(n, 'thing', 'things'), go: { to: 'known' } }, { id: 'sealed', name: L.sealed, note: L.sealedNote, right: c.f.count(shut, 'thing', 'things'), go: { to: 'sealed' } }, { id: 'reads', name: L.whatIRead, right: L.someOn(on, READS.length + 1), go: { to: 'reads' } },
        { id: 'leaves', name: L.whatLeaves(here), go: { to: 'leaves' } }, { id: 'recovery', name: L.recoveryKey, right: c.place.paper ? L.keyKept : L.keyNone, go: { to: 'recovery' } }],
    };
  },

  known(c, { about }) {
    const all = facts(c), now = all.filter(live), always: Row = { id: 'card', name: L.always, note: L.goWithAll(cardLines(c).length), go: { to: 'card' } }, before = all.filter((t) => !live(t)).sort((a, b) => ((a.closed ?? a.made ?? '') < (b.closed ?? b.made ?? '') ? 1 : -1));
    const base = { always, groups: [] as Row[], rows: [] as Row[], before: [] as Row[] }, byDay = (ts: Thing[]) => [...ts].sort((a, b) => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? -1 : 1)).map((t) => factRow(c, t));
    if (about === undefined) {
      const groups = SHELVES.map((k) => ({ k, ts: now.filter((t) => shelf(c, t) === k) })).filter((x) => x.ts.length).map(({ k, ts }): Row => { const names = [...new Set(ts.map((t) => (t.about === c.w.me ? '' : c.s.find(t.about)?.name ?? '')))].filter(Boolean).sort(); return { id: k, name: L.shelves[k], ...(k !== 'you' && names.length ? { note: someNames(names) } : {}), right: String(ts.length), go: { to: 'known', about: k } }; });
      return { ...base, title: L.whatIKnow, note: now.length ? L.knownNote(c.f.count(now.length, 'thing', 'things')) : L.knowNothing, groups: [...groups, ...(before.length ? [{ id: 'before', name: L.notInUse, note: L.replaced, right: String(before.length), go: { to: 'known' as const, about: 'before' } }] : [])] };
    }
    if (about === 'before') return { ...base, title: L.notInUse, note: L.replaced, before: before.map((t) => factRow(c, t)) };
    if (about === 'people') {
      const who = new Map<Id, number>(); for (const t of now) if (shelf(c, t) === 'people') who.set(t.about!, (who.get(t.about!) ?? 0) + 1);
      return { ...base, title: L.shelves.people, note: L.withSubject, groups: [...who].map(([id, n]) => ({ id, name: c.s.thing(id).name, ...(c.s.thing(id).text ? { note: c.s.thing(id).text! } : {}), right: String(n), go: { to: 'known' as const, about: id } })).sort((a, b) => (a.name < b.name ? -1 : 1)) };
    }
    if ((SHELVES as string[]).includes(about)) return { ...base, title: L.shelves[about as Shelf], note: L.withSubject, rows: byDay(now.filter((t) => shelf(c, t) === about)) };
    const t = c.s.find(about), mine = (x: Thing) => x.about === about, rows = now.filter(mine);
    return { ...base, title: t?.name ?? '', note: [t?.role === 'person' && t.text ? `${upper(t.text)}.` : '', `${upper(L.things(rows.length))}.`, L.withSubject].filter(Boolean).join(' '), rows: byDay(rows), before: before.filter(mine).map((x) => factRow(c, x)) };
  },

  card(c) { const all = cardLines(c); return { rows: all.map((t) => factRow(c, t)), free: Math.max(0, ON_CARD - all.length), line: L.cardLine(all.length) }; },

  fact(c, { id }) {
    const t = c.s.find(id); if (t?.role !== 'known' || t.sealed) return { text: '', about: '', from: { text: '' }, since: '', replaces: [], usedIn: [], always: false };
    const src = t.from?.map((x) => c.s.get(x.id)).find((r) => !!r), go = goTo(c, src), was = c.s.find(t.replaces);
    return {
      text: factText(c, t), about: t.about === c.w.me ? L.you : c.s.find(t.about)?.name ?? '', always: !!t.always || t.id === 'address', since: t.made ? `${c.f.day(t.made.slice(0, 10), { long: true }).replace(/^\S+ /, '')} ${t.made.slice(0, 4)}` : L.unknown,
      from: { text: t.via === 'worked' ? L.workedOut : src ? isThing(src) ? L.yourNote(src.name) : L.quote(src.text ?? '') : L.youToldMe, ...(go ? { go } : {}) },
      replaces: was ? [{ id: was.id, name: was.name, note: L.neverUsed }] : [], usedIn: usedBy(c, id).slice(0, 20).map((h) => ({ id: h.id, name: h.text ?? '', right: c.f.day(h.when.day, { from: c.today }), go: { to: 'turn', id: h.id } })),
    };
  },

  used(c, { answer }) {
    const h = c.s.get(answer), r = h && !isThing(h) ? replyOf(h) : undefined; if (!h || isThing(h) || !r) return { title: '', left: L.nothingSent, card: [], rows: [] };
    const { card, rows } = usedIn(c, h), n = card.length + rows.length, no = new Set(c.s.between(h.when.day, c.today).filter((x) => x.act === 'answer' && x.instead === h.id).map((x) => x.thing));
    return {
      title: L.usedFor(h.text ?? ''), card, rows: rows.map((x) => (no.has(x.id) ? { ...x, note: L.notForThis } : x)),
      left: r.sent?.length ? L.wentToModel(n) : L.nothingSent, ...(r.sent?.length ? { request: r.sent.map((x) => x.text).join('\n\n') } : {}),
    };
  },

  sealed: (c) => ({ note: L.keys.sealedNote[c.place.lock ?? 'none'], rows: Object.entries(SEALS).map(([kind, name]) => ({ kind, name, use: L.sealUse[kind], set: !!c.s.find(`sealed:${kind}`)?.sealed })) }),

  reads(c) {
    const n = handed(c).length, phone = c.place.kind === 'phone';
    return { rows: [...READS.map((k) => ({ source: k, name: L.reads[k].name, note: phone || k === 'mail' ? L.reads[k].note : L.onlyOnPhone, on: reads(c, k), can: phone || k === 'mail' })), { source: 'files' as const, name: L.reads.files.name, note: n ? `${L.reads.files.note}, ${c.f.count(n, 'so far', 'so far')}` : L.reads.files.note, on: n > 0, can: true }] };
  },

  leaves(c) {
    const sent = [...c.s.haps()].filter((h) => h.act === 'said' && replyOf(h)?.sent?.length).sort((a, b) => ((a.when.start ?? '') < (b.when.start ?? '') ? 1 : -1)).slice(0, 30);
    return { promises: L.promises(c.place.kind), log: sent.map((h) => ({ id: h.id, name: h.text ?? '', right: atText(c, h), go: { to: 'used', answer: h.id } })) };
  },

  recovery(c) {
    const more = !!c.place.ways?.some((w) => w.name === L.keys.passkey) || (c.place.devices?.length ?? 0) > 1, to = c.address ? `, ${c.address}` : '';
    return { about: L.keyAbout(c.place.kind, more), can: !!c.place.vault, state: c.place.paper ? 'kept' : 'none', note: c.place.paper ? L.keyIsKept : more ? L.keyLast(to) : L.keyWarning(c.place.kind, to) };
  },

  devices(c) {
    const ds = c.place.devices ?? [], ways = c.place.ways ?? [];
    return {
      ...(c.place.alone ? { line: L.keys.alone } : {}), copy: c.place.copy ?? L.copy.none, link: !!c.place.vault && ways.length > 0, passkey: !!c.place.vault && !ways.some((w) => w.name === L.keys.passkey),
      devices: ds.map((d) => ({ id: d.id, name: d.name, note: d.note, ...(d.thisOne ? {} : { go: { to: 'device' as const, id: d.id } }) })), ways: ways.map((w) => ({ id: w.id, name: w.name, note: w.note, go: w.name === L.keys.paper ? { to: 'recovery' as const } : { to: 'device' as const, id: w.id } })),
    };
  },
  device(c, { id }) {
    const d = c.place.devices?.find((x) => x.id === id), w = c.place.ways?.find((x) => x.id === id), x = d ?? w; if (!x) return { name: L.keys.wayGone, note: '', thisOne: false, is: 'gone', lost: [] };
    return { name: x.name, note: x.note, thisOne: !!d?.thisOne, is: d ? 'device' : x.name === L.keys.paper ? 'paper' : 'passkey', lost: d ? L.keys.lost : [] };
  },
};

/** Everything an answer took, by record and by figure. The count under the answer is the length of this. */
export function usedIn(c: Ctx, h: Happening): { card: Row[]; rows: Row[] } {
  const r = replyOf(h); if (!r?.sent?.length) return { card: [], rows: [] };
  const card = r.sent.some((x) => x.job === 'weigh') ? cardLines(c).filter((t) => t.id !== 'address') : [], on = new Set(card.map((t) => t.id));
  const rows = [...new Set(r.uses ?? [])].filter((id) => !on.has(id)).map((id): Row => {
    const x = c.s.get(id), go = goTo(c, x); if (!x) return { id, name: L.goneSince };                    // it was used then, and has been forgotten since
    return { id, name: isThing(x) ? factText(c, x) : x.act === 'said' ? L.quote(x.text ?? '') : nameOf(c.s, x), note: isThing(x) ? x.role === 'known' ? whence(c, x) : L.kinds[x.role] ?? x.role : x.act === 'said' ? L.saidOn(spoken(c.f, x.when.day, c.today)) : dayRow(c, x).time?.from ?? c.f.day(x.when.day, { from: c.today }), ...(go ? { go } : {}) };
  });
  return { card: card.map((t) => factRow(c, t)), rows: [...rows, ...(r.facts ?? []).map((f, i) => ({ id: `figure:${i}`, name: f.text }))] };
}
