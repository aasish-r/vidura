// What was said, word for word, and what each sentence became.
import { type Change, type Day, dayNo, type Happening, type Id, isThing, type Rec } from '@vidura/core';
import type { Go, Row, Turn } from '../api.ts';
import { EXAMPLES, L } from '../lines.ts';
import type { DayViews } from '../views/day.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { dayRow, goTo, spent, taskRow } from './rows.ts';

export const saidOn = (c: Ctx, d: Day): Happening[] => c.s.between(d, d).filter((h) => h.act === 'said');
/** The records a sentence made, and the changes it caused. */
const causes = (c: Ctx, id: Id): { made: Rec[]; changed: Change[] } => ({ made: c.s.witnessedBy(id).filter((r) => r.id !== id), changed: [...c.s.log.values()].filter((x) => x.from === id && !x.undoes) });
const changedIds = (c: Ctx, id: Id): Id[] => [...new Set(causes(c, id).changed.flatMap((x) => x.ops.filter((o) => o.f === 'when' || o.f === 'state').map((o) => o.id)))].filter((x) => x !== id);
/** Kept as words and as nothing else: no record, no change, no answer. */
export const onlyWords = (c: Ctx, h: Happening): boolean => !h.reply?.line && !causes(c, h.id).made.length && !changedIds(c, h.id).length;

function becameText(c: Ctx, h: Happening): string {
  const { made } = causes(c, h.id), moved = changedIds(c, h.id).filter((id) => !made.some((r) => r.id === id)), r = made.find((x) => !isThing(x) || x.role !== 'known') ?? made[0];
  if (moved.length) return L.became.moved(moved.length);
  if (made.length > 1 && !made.every((x) => !isThing(x))) return L.became.some(made.length);
  if (r && !isThing(r)) { const s = spent(r); return s ? L.became.entry(c.f.money(s.n, s.unit), c.s.thing(s.into).name.toLowerCase()) : L.became.planned; }
  if (r && isThing(r)) return L.became.thing(r.role);
  return h.reply?.line ? L.became.answered : L.became.words;
}
/** The rows of what a sentence made or changed. */
export const becameRows = (c: Ctx, id: Id): Row[] => {
  const { made } = causes(c, id), all = [...made.map((r) => r.id), ...changedIds(c, id)];
  return [...new Set(all)].map((x) => c.s.get(x)).filter((r): r is Rec => !!r).map((r) => isThing(r) ? r.role === 'task' ? taskRow(c, r) : { id: r.id, name: r.name, note: L.kinds[r.role] ?? r.role, ...(goTo(c, r) ? { go: goTo(c, r)! } : {}) } : { ...dayRow(c, r), ...(r.when.day !== c.today ? { note: c.f.day(r.when.day, { from: c.today }) } : {}) });
};
export const atText = (c: Ctx, h: Happening): string => `${h.when.day === c.today || dayNo(c.today) - dayNo(h.when.day) < 7 ? c.f.day(h.when.day, { long: true }).split(/,? /)[0] : c.f.day(h.when.day, { from: c.today })}${h.when.start ? `, ${c.f.clock(h.when.start)}` : ''}`;
/** What the reply kept, drawn again. The rows are read fresh, because a record may have moved since. */
export const turnOf = (c: Ctx, h: Happening): Turn => ({ ...(h.reply as Partial<Turn> | undefined), id: h.id, said: h.text ?? '', at: atText(c, h), state: (h.reply?.state as Turn['state'] | undefined) ?? 'kept', became: becameRows(c, h.id) });

export const saidViews: Pick<Impl<DayViews>, 'words' | 'said' | 'turn' | 'couldSay'> = {
  words: (c, { day }) => ({ title: c.f.day(day, { long: true }), rows: saidOn(c, day).map((h) => ({ id: h.id, name: h.text ?? '', note: becameText(c, h), ...(h.when.start ? { time: { from: c.f.clock(h.when.start) } } : {}), go: h.reply?.line ? { to: 'turn' as const, id: h.id } : { to: 'said' as const, id: h.id } })) }),
  said(c, { id }) {
    const h = c.s.get(id); if (!h || isThing(h)) return { when: '', said: '', editable: false, became: [], onlyWords: true };
    return { when: atText(c, h), said: h.text ?? '', editable: h.by === c.w.me && onlyWords(c, h), became: becameRows(c, id), onlyWords: onlyWords(c, h) };
  },
  turn(c, { id }) { const h = c.s.get(id); return h && !isThing(h) ? turnOf(c, h) : { id, said: '', at: '', state: 'kept', became: [] }; },
  couldSay(c, { here }) {
    const hour = c.now.slice(11), first = ![...c.s.haps()].length, on = (go: Go | undefined): { hint: string; could: string[] } => {
      switch (go?.to) {
        case 'notes': case 'note': return { hint: L.hint.note, could: EXAMPLES.notes };
        case 'tasks': case 'task': return { hint: L.hint.any, could: EXAMPLES.tasks };
        case 'track': return { hint: L.hint.any, could: EXAMPLES[go.page ?? 'goals'] };
        case 'entries': case 'haveOwe': return { hint: EXAMPLES.money[0], could: EXAMPLES.money };
        case 'health': return { hint: L.hint.any, could: EXAMPLES.body };
        case 'week': return { hint: L.hint.week, could: EXAMPLES.week };
        case 'known': case 'card': case 'fact': case 'you': return { hint: L.hint.any, could: EXAMPLES.you };
        default: return first ? { hint: L.hint.first, could: EXAMPLES.first } : { hint: L.hint.any, could: hour >= '19:00' ? EXAMPLES.evening : EXAMPLES.day };
      }
    };
    return on(here);
  },
};
