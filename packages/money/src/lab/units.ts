// Units as labs print them. "gm/dl", "g%" and "gms/dL" are one unit, and so are "/cumm" and "cells/µL". What differs only by a power of ten can be changed into each other exactly, in whole numbers.
// Nothing else is: grams into moles needs a weight that depends on what is measured, and a rounded figure is none that the lab printed (docs/decisions/163).

/** `of`: what kind of quantity. `e`: the power of ten to its base. `text`: how it is written here. */
export interface Unit { of: 'mass' | 'mol' | 'eq' | 'act' | 'cells' | 'percent' | 'fl' | 'pg' | 'rate' | 'sec' | 'flow' | 'field' | 'permol' | 'pergram' | 'none'; e: number; text: string }
const PRE: Record<string, number> = { '': 0, k: 3, d: -1, m: -3, u: -6, n: -9, p: -12, f: -15 }, VOL: Record<string, number> = { l: 0, dl: 1, '100ml': 1, cl: 2, ml: 3, ul: 6 };
const SHOWN: Record<string, string> = { u: 'µ' }, LITRE: Record<string, string> = { l: 'L', dl: 'dL', '100ml': 'dL', cl: 'cL', ml: 'mL', ul: 'µL' };
/** Words for a unit that no rule below makes. Written small, without spaces, and with "u" for micro. */
const WHOLE: Record<string, Unit> = {};
const put = (of: Unit['of'], e: number, text: string, ...as: string[]) => { for (const a of as) WHOLE[a] = { of, e, text }; };
put('percent', 0, '%', '%', 'percent', 'vol%', '%ofhb', '%ngsp', '%(ngsp)', '%oftotalhb'); put('fl', 0, 'fL', 'fl', 'femtoliter', 'femtolitre', 'um3', 'cu.micron', 'cumicron'); put('pg', 0, 'pg', 'pg', 'picograms', 'pg/cell', 'picogram');
put('rate', 0, 'mm/h', 'mm/h', 'mm/hr', 'mm/hour', 'mm/1hr', 'mm/1sthr', 'mm/1sthour', 'mmin1sthr', 'mm1sthr', 'mm/1h', 'mmatendof1hr', 'mminonehour', 'mm/1sthr.', 'mm/hr.', 'mm'); put('sec', 0, 's', 's', 'sec', 'secs', 'seconds', 'sec.', 'second');
put('flow', 0, 'mL/min/1.73 m²', 'ml/min/1.73m2', 'ml/min/1.73', 'ml/min/1.73sqm', 'ml/min/1.73sq.m', 'ml/min/1.73m^2', 'ml/min/1.73m²', 'ml/min/1,73m2', 'ml/min', 'ml/mn/1,73m2', 'ml/min/1.73mxm'); put('field', 0, '/hpf', '/hpf', 'hpf', '/h.p.f', '/h.p.f.', 'cells/hpf', 'perhpf');
put('permol', 0, 'mmol/mol', 'mmol/mol', 'mmol/molhb'); put('pergram', 0, 'mg/g', 'mg/g', 'mg/gcreatinine', 'mg/gcreat', 'mg/gmcreatinine', 'ug/mg', 'mcg/mg', 'ug/mgcreatinine', 'mcg/mgcreat', 'mg/gcr'); put('none', 0, '', 'ratio', 'index', 'units', 'ph', 'ph-unit', 'inr');
/** How many cells one stands for: in a thousandth of a millilitre it is written "/cumm", "/µL", "/mm3". */
const MANY: Record<string, number> = { '': 0, cells: 0, thou: 3, thousand: 3, thousands: 3, k: 3, '10^3': 3, '10*3': 3, '103': 3, x103: 3, 'x10^3': 3, 'x10*3': 3, '10e3': 3, x10e3: 3, x103cells: 3, '10^3cells': 3, tsd: 3, 'tsd.': 3, mil: 3, lakh: 5, lakhs: 5, lac: 5, lacs: 5, 'lakhs.': 5, '10^5': 5, m: 6, mill: 6, million: 6, millions: 6, mio: 6, 'mio.': 6, '10^6': 6, '10*6': 6, '106': 6, x106: 6, 'x10^6': 6, 'x10*6': 6, '10e6': 6, x10e6: 6, 'mill.': 6 };
const CELLS: Record<number, string> = { 6: '/µL', 9: '10³/µL', 11: 'lakh/µL', 12: 'million/µL' };
const cells = (e: number, text = CELLS[e]): Unit | undefined => (text ? { of: 'cells', e, text } : undefined);
/** "mil" is a million on some Indian papers and a thousand in Spanish. Only one of the two is possible for any count of cells (tests.ts), so the other falls at its bounds. */
MANY.mil = 6;

const RAISED: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
export const small = (s: string): string => s.replace(/[⁰¹²³⁴-⁹]+/g, (x) => `^${[...x].map((c) => RAISED[c]).join('')}`).normalize('NFKC').toLowerCase().replace(/[μµ]/g, 'u').replace(/\s+/g, '').replace(/[×✕]/g, 'x').replace(/^\((.*)\)$/, '$1').replace(/^\[(.*)\]$/, '$1');

/** What a unit is, or undefined: then nothing beside it is read. `cellular`: what is measured is counted in cells, so "G/L" is a thousand millions a litre and no gram. */
export function unitOf(printed: string, cellular = false): Unit | undefined {
  const s = small(printed).replace(/m\^([23])/g, 'm$1').replace(/^per/, '/'); if (!s || s.length > 28) return undefined;
  const whole = WHOLE[s.replace(/\.$/, '')] ?? WHOLE[s]; if (whole) return whole;
  if (cellular) {
    if (s === 'g/l' || s === 'giga/l' || s === 'gpt/l') return cells(9); if (s === 't/l' || s === 'tera/l' || s === 'tpt/l') return cells(12); if (s === '/nl') return cells(9); if (s === '/pl') return cells(12);
    const litre = /^(?:x)?10(?:\^|\*|e)?(9|12|6)(?:cells)?\/l$/.exec(s); if (litre) return litre[1] === '6' ? cells(6) : cells(+litre[1]);
    const m = /^(.*?)\/(?:cumm|cmm|cu\.?mm\.?|c\.?mm\.?|ul|mm3|cu\.mm|mcl|mmc|microl)$/.exec(s) ?? /^(.*?)(?:percumm|percmm|perul)$/.exec(s); if (!m) return undefined; const n = MANY[m[1]] ?? MANY[m[1].replace(/cells$/, '')]; return n === undefined ? undefined : cells(6 + n);
  }
  const t = s.replace(/^mcg/, 'ug').replace(/^mcu/, 'uu').replace(/^mcmol/, 'umol').replace(/^mci/, 'ui').replace(/grams?|gms?(?=[/%])/g, 'g').replace(/lit(?:er|re)s?|ltr/g, 'l').replace(/decil$/, 'dl');
  const pct = /^([mun]?)g%$/.exec(t); if (pct) return unitOf(`${pct[1]}g/dl`);
  const m = /^([kmunpf]?)(g|mol|eq|iu|ui|u|e|units|int\.?units)\/(l|dl|100ml|cl|ml|ul)$/.exec(t); if (!m) return undefined;
  const [, p, what, v] = m, of = what === 'g' ? 'mass' as const : what === 'mol' ? 'mol' as const : what === 'eq' ? 'eq' as const : 'act' as const, name = of === 'mass' ? 'g' : of === 'mol' ? 'mol' : of === 'eq' ? 'Eq' : /^i|^ui/.test(what) ? 'IU' : 'U';
  return { of, e: PRE[p] + VOL[v], text: `${SHOWN[p] ?? p}${name}/${LITRE[v]}` };
}

/** One millionth of the unit is the smallest step in which a value is written down. */
export const STEP = 6;
/** A figure of a paper in whole millionths of `to`. Exact, or undefined. */
export function exact(digits: string, decimals: number, from: number, to: number): number | undefined {
  const up = STEP - decimals + from - to; let s = digits.replace(/^0+(?=\d)/, '');
  if (up >= 0) s += '0'.repeat(up); else { if (!/^0*$/.test(s.slice(up))) return undefined; s = s.slice(0, up) || '0'; }
  const n = Number(s); return Number.isSafeInteger(n) ? n : undefined;
}
