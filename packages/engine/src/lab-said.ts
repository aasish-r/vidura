// A value of a lab that was told and not read from a report: "haemoglobin 11.4". It stands on the line of its test, in a unit that this test can have. The table is asked on this device.
import type { Day, Happening, Id, LabValue, Rec } from '@vidura/core';
import { figureOf } from './answers/lab.ts';
import { spoken } from './format.ts';
import type { Ctx } from './views/types.ts';

/** A name that is also a thing to buy, or a letter or two, needs its unit. */
const NEEDS_UNIT = new Set(['glu', 'glu.f', 'glu.r', 'glu.pp', 'iron', 'ca', 'mg', 'k', 'na', 'cl', 'prot', 'alb', 'pt', 'lh', 'mono', 'eos', 'fol', 'urea', 'lip', 'ck', 'rf', 'pct']), CELLS = ['/µL', '10³/µL', 'lakh/µL', 'million/µL'];

/** The records for them and what is said. Undefined: one of them is no test, has a unit that is not its own, or could be read two ways. Then all of them are written down as words. */
export async function told(c: Ctx, values: { what: string; n: number; unit?: string; day: Day }[], id: () => Id): Promise<{ recs: Rec[]; line: string } | undefined> {
  const [{ named, num, unitOf, exact, STEP }, { TEXT }, { lineFor }] = await Promise.all([import('@vidura/money/lab'), import('./lab-units.ts'), import('./lab.ts')]), recs: Rec[] = [], lines: string[] = [];
  for (const x of values) {
    const t = named(x.what), n = num(String(x.n), '.'); if (!t || !n || !t.in.length || x.day > c.today || (!x.unit && NEEDS_UNIT.has(t.id))) return undefined;
    const given = x.unit ? unitOf(x.unit, t.cells) : undefined; if (x.unit && !given) return undefined;
    const could = given ? [given] : t.in.flatMap((f) => (f.of === 'cells' ? CELLS : [TEXT(f.of, f.e)]).flatMap((u) => unitOf(u, t.cells) ?? []));
    const fits = could.filter((u) => { const f = t.in.find((y) => y.of === u.of), v = (Number(n.digits) / 10 ** n.decimals) * 10 ** (u.e - (f?.e ?? 0)); return !!f && v >= f.lo && v <= f.hi; }); if (fits.length !== 1) return undefined;
    const figure = exact(n.digits, n.decimals, 0, 0)!, unit = fits[0].text, { line, to, made } = lineFor(c, t.id, unit, undefined, recs.filter((r) => 'role' in r), [figure], 'said'), lab: LabValue = { test: t.id, name: t.name, decimals: STEP, ...(unit ? { unit } : {}) };
    const hap: Happening & { lab: LabValue } = { id: id(), act: 'reading', state: 'done', text: t.name, by: c.w.me, via: 'said', when: { day: x.day }, format: 2, lab, effects: [{ thing: line.id, kind: 'reads', n: to[0]!, unit: line.line!.unit }] };
    recs.push(...(made ? [line] : []), hap); lines.push(`Noted. ${t.name}: ${figureOf(c, hap)}, ${spoken(c.f, x.day, c.today)}.`);
  }
  return { recs, line: [lines[0], ...lines.slice(1).map((l) => l.replace(/^Noted\. /, ''))].join(' ') };
}
