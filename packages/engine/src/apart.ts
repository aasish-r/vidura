// Facts that cannot all be right. A correction puts a new line in the place of the old one, so two devices that corrected the same fact leave two lines, or none, or one that has
// two owners; and somebody who says "allergic to nuts" and later "not allergic to nuts" has said both. Which one is right, only the person knows: the bell asks, and until then an
// answer says all of them (#75, number 10, and what C4 found after it).
import { fold, type Id, type Rec, type Thing } from '@vidura/core';
import { called, mine, renamed } from './called.ts';
import { L } from './lines.ts';
import { lifts, warns } from './warning.ts';
import type { Ctx } from './views/types.ts';

export const VERSIONS = 'versions', BOTH = 'both';
/** `versions`: lines that all come from one. `whose`: one line, and two people it could be about (`owners`). `against`: one says yes and the other no. */
export interface Doubt { id: Id; is: 'versions' | 'whose' | 'against'; all: Thing[]; owners?: Id[] }
const GENERAL = /^(?:not|no|longer|any|more|anymore|is|isnt|has|have|the|to|from|of|and|or|at|all|gone|over|nahi|hai|se|ko|a|an|my|me|he|she|they|his|her|now|really|allerg\p{L}*|alerg\p{L}*|intoleran\p{L}*|it|was|that|but|only)$/u;
const stuff = (t: Thing, names: string): Set<string> => { const n = new Set(fold(names).split(' ')); return new Set((fold(`${t.name} ${t.text ?? ''}`).match(/[\p{L}\p{M}]+/gu) ?? []).filter((w) => w.length > 1 && !GENERAL.test(w) && !n.has(w))); };
export const settledOf = (a: Id, b: Id): Id => `apart:${[a, b].sort().join('+')}`;
/** Everything that is open, in one order on every device. */
export function doubts(c: Ctx): Doubt[] {
  const all = c.s.things('known').filter((t) => !t.sealed && !t.gone), by = new Map(all.map((t) => [t.id, t])), out: Doubt[] = [], order = (ts: Thing[]) => ts.sort((a, b) => (a.id < b.id ? -1 : 1));
  const chain = (t: Thing): Thing[] => { const up: Thing[] = [], seen = new Set<Id>([t.id]); for (let at = t.replaces; at && !seen.has(at); at = by.get(at)?.replaces) { seen.add(at); const was = by.get(at); if (!was) break; up.push(was); } return up; }, root = (t: Thing): Id => { const last = chain(t).at(-1) ?? t; return last.replaces ?? last.id; };
  const differ = (ts: Thing[]) => new Set(ts.map((t) => `${t.about} ${fold(t.name)}`)).size > 1, later = new Set(all.map((t) => t.replaces).filter((x) => !!x));
  for (const [id, line] of Map.groupBy(all.filter((t) => t.replaces || later.has(t.id)), root)) {
    const live = line.filter((t) => t.state !== 'dropped'), ends = line.filter((t) => !later.has(t.id));
    if (live.length > 1) { if (differ(live)) out.push({ id, is: 'versions', all: order(live) }); continue; }
    // Two devices each kept another one, and so took away each other's: nothing stands, and that is no answer.
    if (!live.length) { if (ends.length > 1 && differ(ends)) out.push({ id, is: 'versions', all: order(ends) }); continue; }
    // One device said that it was somebody else, the other changed the words.
    const owners = [...new Set([live[0], ...chain(live[0])].map((t) => t.about).filter((x): x is Id => !!x && (x === c.w.me || c.s.find(x)?.role === 'person')))]; if (owners.length > 1) out.push({ id, is: 'whose', all: live, owners: owners.sort() });
  }
  // Here both were right, and there only one was: the other went without a word. It is told again until somebody has said it once more.
  for (const m of c.s.things('service')) { const two = /^apart:(.+)\+(.+)$/.exec(m.id)?.slice(1).map((x) => by.get(x)); if (!two || m.gone) continue; const [a, b] = two; if (a && b && !later.has(a.id) && !later.has(b.id) && (a.state === 'dropped') !== (b.state === 'dropped') && !out.some((d) => d.all.includes(a) || d.all.includes(b))) out.push({ id: m.id, is: 'versions', all: order([a, b]) }); }
  const said = new Set(out.flatMap((d) => d.all.map((t) => t.id))), live = all.filter((t) => t.state !== 'dropped' && !said.has(t.id) && warns(`${t.name}\n${t.text ?? ''}`));
  for (const mineToo of Map.groupBy(live, (t) => t.about ?? '').values()) {
    const no = mineToo.filter((t) => lifts(t.name)); if (!no.length) continue; const name = c.s.find(mineToo[0].about)?.name ?? '';
    for (const n of order(no)) for (const y of order(mineToo.filter((t) => !no.includes(t)))) { const a = stuff(n, name), b = stuff(y, name); if ((!a.size || !b.size || [...a].some((w) => b.has(w))) && !c.s.find(settledOf(n.id, y.id))) out.push({ id: settledOf(n.id, y.id), is: 'against', all: [y, n] }); }
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : 1));
}
const nameOf = (c: Ctx, id: Id): string => (id === c.w.me ? L.yourself : c.s.find(id)?.name ?? L.someoneGone);
export const askApart = (c: Ctx) => doubts(c).map((d) => ({ id: `${VERSIONS}:${d.id}`, title: d.is === 'against' ? L.against : L.apart, asks: { paper: d.id, key: VERSIONS, text: d.is === 'whose' ? L.apartWhose : L.apartAsk,
  options: d.is === 'whose' ? d.owners!.map((p) => ({ key: p, label: `${nameOf(c, p)}: ${d.all[0].name}` })) : [...d.all.map((t) => ({ key: t.id, label: called(c, t) })), { key: BOTH, label: L.apartBoth }] } }));

/** It is about somebody else: the line, and every line it came from, or two owners would be found in it again. */
export function given(c: Pick<Ctx, 's' | 'w'>, t: Thing, to: Id, name = c.s.find(to)?.name): Thing[] {
  const was = c.s.find(t.about), old = was?.role === 'person' && was.id !== c.w.me ? was.name : undefined, say = (s: string) => (!old ? s : to === c.w.me ? mine(s, old) : name ? renamed(s, old, name) : s);
  const next: Thing = { ...t, about: to, name: say(t.name), ...(t.text === undefined ? {} : { text: say(t.text) }) }, up: Thing[] = [], seen = new Set<Id>([t.id]);
  for (let at = c.s.find(t.replaces); at && !seen.has(at.id); at = c.s.find(at.replaces)) { seen.add(at.id); if (at.role === 'known' && at.about !== to) up.push({ ...at, about: to }); } return [next, ...up];
}
/** What to write once it was said. The others stay as history. With "both" each stands by itself, and nobody asks again. */
export function settled(c: Ctx, id: Id, option: string): Rec[] {
  const d = doubts(c).find((x) => x.id === id); if (!d) return []; const back = (t: Thing, more: object = {}) => ({ ...t, state: undefined, closed: undefined, ...more }) as unknown as Thing;
  if (d.is === 'whose') return d.owners!.includes(option) ? given(c, d.all[0], option) : [];
  // Kept beside them: these two were looked at, and both are right.
  const looked = d.all.flatMap((a, i) => d.all.slice(i + 1).map((b): Thing => ({ id: settledOf(a.id, b.id), role: 'service', name: L.apartBoth, by: c.w.me, via: 'said', made: c.now })));
  if (option === BOTH) return d.is === 'against' ? looked : [...d.all.map((t) => back(t, { replaces: undefined })), ...looked];
  const once = looked.flatMap((m) => { const was = c.s.find(m.id); return was ? [{ ...was, gone: true as const }] : []; });
  return d.all.some((t) => t.id === option) ? [...d.all.map((t) => (t.id === option ? back(t) : { ...t, state: 'dropped' as const, closed: c.now })), ...once] : [];
}
