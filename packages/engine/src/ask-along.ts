// Asking somebody in a group for one thing while a plan is looked at. Nothing goes out before the plan is kept. What went is written on the sentence, so whoever takes the plan back takes the asking back too.
// What the group gets is the name of the thing, its day and its hour. Neither the plan nor why it is asked goes there. It stays the person's own until the other one takes it.
import { mayGo } from '@vidura/assistant/shelf-said';
import { addDays, type Happening, type Id, isDose } from '@vidura/core';
import { nameOf } from './answers/rows.ts';
import { happening } from './commands.ts';
import { A } from './ask-lines.ts';
import { spoken } from './format.ts';
import type { Reply } from './reply.ts';
import type { Asking, Shelf, ShelfItem, Shelves } from './shelf.ts';
import type { Ctx } from './views/types.ts';

/** Chosen on the page and not sent: these turns of a thing, for this person in this group. */
export interface Along { /** The line it was chosen in. */ line: string; of: Id[]; on: string; who: Id }
/** Sent with the plan. `h`: the turn it is for. `id`: what stands for it in the group. */
export interface Gave { line: string; h: Id; on: string; id: Id; who: Id }
/** Somebody who can be asked, by the name that this person has for them. */
export interface Askable { on: string; who: Id; name: string; group: string }

const plannedTurn = (c: Ctx, id: Id): Happening | undefined => { const h = happening(c, id); return h?.act === 'do' && h.state === 'planned' ? h : undefined; };
/** As for a copy that is shared by a sentence: what somebody else wrote, what is locked, and whatever speaks of a body, of money or of a secret stays here. Whom it is about ("Pick up Divya") may be in its name: the person reads that very name in the line before they tap, and the field itself never goes. */
function mayLeave(c: Ctx, h: Happening): boolean {
  const t = c.s.find(h.thing); if (isDose(c.s, h) || h.via === 'read' || h.effects.some((f) => f.kind !== 'serves') || (t && (t.sealed || t.locked || t.with || t.via === 'read' || t.does?.length))) return false;
  return mayGo([nameOf(c.s, h), t?.text ?? ''].join('\n'), [...c.s.things('line')].filter((l) => l.line?.unit === 'dose'));
}
/** Everybody who can be asked for all of these turns. Nobody, where there is no group, or where one of them may not go. */
export function whoCould(c: Ctx, of: Id[]): Askable[] {
  const all = of.map((id) => plannedTurn(c, id)); if (!all.length || all.some((h) => !h || !mayLeave(c, h))) return [];
  return (c.groups?.all() ?? []).filter((g) => !g.over && !g.stuck).flatMap((g) => g.people.filter((p) => !p.me && !p.unsure && p.name).map((p) => ({ on: g.id, who: p.id, name: p.name, group: g.called || g.name })));
}

const inGroup = (all: Shelf[], g: Gave): { on?: Shelf; item?: ShelfItem; name: string } => { const on = all.find((x) => x.id === g.on); return { ...(on ? { on } : {}), ...((item) => (item ? { item } : {}))(on?.items.find((i) => i.id === g.id)), name: on?.people.find((p) => p.id === g.who)?.name ?? '' }; };
/** Somebody else said yes to it, or did it. */
const isTaken = (i: ShelfItem | undefined): boolean => !!i && (!!i.holder && !i.holder.me || i.done);

/** With "Keep": what was chosen goes into the groups. What could not go is named, and stays with the person. What somebody took under an earlier yes to this plan is not asked for again. */
export function sendAlong(c: Ctx, shelves: Shelves | undefined, along: Along[], had: Gave[] = []): { gave: Gave[]; line?: string } {
  const gave: Gave[] = [], not: string[] = [];
  for (const a of along) {
    const stands = had.filter((g) => a.of.includes(g.h) && !!shelves && isTaken(inGroup(shelves.all(), g).item)), left = a.of.filter((id) => !stands.some((g) => g.h === id)), hs = left.flatMap((id) => plannedTurn(c, id) ?? []); gave.push(...stands); if (!hs.length) continue;
    try {
      const on = shelves?.all().find((g) => g.id === a.on); if (!shelves || !on || !on.people.some((p) => p.id === a.who && !p.me) || !hs.every((h) => mayLeave(c, h))) throw new Error('nobody to ask');
      const before = new Set(on.items.map((i) => i.id)); shelves.add(a.on, hs.map((h): Asking => ({ role: 'task', name: nameOf(c.s, h), meant: a.who, due: { day: h.when.day, ...(h.when.start ? { at: h.when.start.slice(11, 16) as never } : {}) } })));
      // In the order in which they were handed in: `made` is the same for all of them, and the ids count up.
      const made = shelves.all().find((g) => g.id === a.on)!.items.filter((i) => !before.has(i.id)); gave.push(...hs.map((h, i) => ({ line: a.line, h: h.id, on: a.on, id: made[i].id, who: a.who })));
    } catch { not.push(nameOf(c.s, hs[0])); }
  }
  return { gave, ...(not.length ? { line: A.notAsked([...new Set(not)]) } : {}) };
}

const sentences = (c: Ctx): { look: NonNullable<Reply['look']>; gave: Gave[]; gone: boolean }[] => c.s.between(addDays(c.today, -90), c.today).flatMap((h) => { const r = h.act === 'said' ? h.reply as Reply | undefined : undefined, l = r?.look; if (!l?.gave?.length) return []; const at = l.change ?? r!.change; return [{ look: l, gave: l.gave, gone: !!at && c.s.undone(at as never) }]; });
/**
 * Every plan that was taken back, however that was done and on whichever of their devices: what it asked for leaves the groups. What somebody had taken or done by then stays there on their name, because they said yes to it,
 * and the line says so. Looked at after an Undo and when the groups open; a second look changes nothing.
 */
export function takeBackAsked(c: Ctx, shelves: Shelves): string | undefined {
  const took: { who: string; what: string; group: string }[] = [];
  for (const { gave } of sentences(c).filter((x) => x.gone)) for (const g of gave) {
    const { on, item, name } = inGroup(shelves.all(), g); if (!on || !item || on.over) continue;
    if (isTaken(item)) { if (!item.done) took.push({ who: item.holder?.name ?? name, what: `${item.name}${item.day ? `, ${spoken(c.f, item.day as never, c.today)}` : ''}`, group: on.called || on.name }); } else shelves.forget(g.on, g.id);
  }
  return took.length ? A.tookIt(took) : undefined;
}

export type AskStands = 'asked' | 'taken' | 'done' | 'yours';
/** How it stands with one turn that was asked for, as the group says it now. Nothing of it is written on the person's own record. */
export function standsNow(c: Ctx, g: Gave): { how: AskStands; name: string; text: string } {
  const { item, on, name: called } = inGroup(c.groups?.all() ?? [], g), name = (item?.holder && !item.holder.me ? item.holder.name : called) || A.somebody, how: AskStands = !on ? 'asked' : !item ? 'yours' : item.done ? 'done' : isTaken(item) ? 'taken' : item.asked ? 'asked' : 'yours';
  return { how, name, text: A[how](name) };
}
/** What stands beside a turn on its day, for as long as its plan holds. */
export function askedFor(c: Ctx): Map<Id, string> { return new Map(sentences(c).filter((x) => !x.gone).flatMap((x) => x.gave.map((g) => [g.h, standsNow(c, g).text] as const))); }
