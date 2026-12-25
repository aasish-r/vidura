import { goesBy, isMoney, standing, type Thing } from '@vidura/core';
import { L } from '../lines.ts';
import type { Ctx } from '../views/types.ts';

/** Where a line stands, in words. The one place that says it, so Track, the goal and the line's own page agree. */
export function standingText(c: Ctx, t: Thing): string | undefined {
  const at = standing(c.s, t, c.today), u = t.line!.unit; if (!at) return undefined;
  if (at.is === 'balance') return t.about && t.line!.kind === 'loan' ? c.f.money(Math.abs(at.v), u) : t.line!.kind === 'loan' && at.v < 0 ? L.left(c.f.money(-at.v, u, { short: true })) : c.f.amount(at.v, u, { decimals: t.decimals });
  if (at.is === 'best') return `${c.f.amount(at.v, u, { decimals: t.decimals })} so far`;
  if (at.is === 'mean') { const step = u === 'min' ? 5 : at.v >= 1000 ? 100 : 1; return `${c.f.amount(Math.round(at.v / step) * step, u)}${u === 'min' && goesBy(t.id, 'sleep') ? '' : ' a day'}`; }
  if (at.is === 'total') return isMoney(u) ? `${c.f.money(at.v, u)} in ${c.f.month(c.today)}` : at.n ? `${c.f.number(at.v)} this month` : 'none noted this month';
  return c.f.amount(at.v, u, { decimals: t.decimals });
}
