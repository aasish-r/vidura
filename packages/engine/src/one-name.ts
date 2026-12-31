// Two things may have one name (docs/decisions/229). Whoever adds a second one is told that the first stays, and whoever moves one is told which hour is gone, so that neither is lost unseen.
import { addDays, type Clock, fold, type Happening, isDose, isThing, type Rec } from '@vidura/core';
import type { Deed, When } from '@vidura/assistant';
import { nameOf } from './answers/rows.ts';
import { happening } from './commands.ts';
import type { Ctx } from './views/types.ts';

const whenOf = (h: Happening): When => ({ day: h.when.day, ...(h.when.start ? { at: h.when.start.slice(11, 16) as Clock } : {}) });
const alone = (deeds: Deed[]): Deed | undefined => (deeds.length === 1 && deeds[0].dose === undefined ? deeds[0] : undefined);
/** The hour that a move takes something from. Asked before the change, with what will be written. */
export function hadHour(c: Ctx, deeds: Deed[], next: (Rec | { id: string; gone: true })[]): When | undefined {
  if (alone(deeds)?.do !== 'move') return undefined;
  for (const r of next) {
    if (!('by' in r)) continue; if (isThing(r)) { const at = c.s.find(r.id)?.rule?.at; if (at && r.rule?.at && r.rule.at !== at) return { at }; continue; }
    const was = happening(c, r.id); if (was?.state === 'planned' && was.when.start && r.state === 'planned' && r.when.start !== was.when.start) return whenOf(was);
  }
  return undefined;
}
/** What stands under the very same name already, where a new one is written down: the nearest of them. Asked before the change. */
export function sameName(c: Ctx, deeds: Deed[]): When | undefined {
  const d = alone(deeds); if (d?.do !== 'task' && d?.do !== 'event') return undefined; const name = fold(d.what.trim()), at = (h: Happening) => h.when.start ?? `${h.when.day}T24`;
  const all = c.s.between(c.today, addDays(c.today, 180)).filter((h) => { const t = c.s.find(h.thing); return h.act === 'do' && h.state === 'planned' && h.via !== 'read' && !h.sealed && !h.with && !t?.with && !t?.sealed && at(h) > c.now && !isDose(c.s, h) && fold(nameOf(c.s, h).trim()) === name; });
  const [first] = all.sort((a, b) => (at(a) < at(b) ? -1 : 1)); return first && whenOf(first);
}
