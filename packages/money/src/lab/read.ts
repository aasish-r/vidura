// A lab's report proves itself or it is not read. Here nothing adds up as it does on a statement, so the proof is another one: the name, the figure, the unit and the lab's range stand in one row under their own headings, every
// word of the name is known, the unit is one in which this is measured, the figure and the range are possible in that unit, and a mark that the lab set agrees with both. What fails any of it is left out and counted.
// No model, no guess, and nothing is put right: docs/decisions/189-a-lab-report-proves-itself.md.
import type { Day } from '@vidura/core';
import { DATE, dayOfText, type DateOrder, gap } from '../dates.ts';
import type { Cell, Row } from '../pdf.ts';
import { clean, fold } from '../text.ts';
import { type Flag, flagOf, type Num, type Point, pointOf, type Range, rangeAndUnit, resultOf, value, wordOf } from './figures.ts';
import { named, type Test, testOf } from './tests.ts';
import { exact, type Unit, unitOf } from './units.ts';

/** `n`, `lo`, `hi`: in whole millionths of `unit`. `word`: a result in words, or a figure with "<" before it: neither is a point on a line. `range`: as the lab printed it. `out`: outside that range, by the lab's own figures or its own mark. `crit`: the lab itself marks it as critical, in its own words, and on which page. */
export interface LabRow { test: string; n?: number; word?: string; unit?: string; lo?: number; hi?: number; range: string; out?: 'above' | 'below' | 'marked'; crit?: string; page?: number }
export interface Lab {
  day: Day; dated: 'collected' | 'reported';
  /** The day can be read two ways, and nothing on the paper says which. */
  either?: Day[];
  /** As printed. It is held against the names on record, and never kept. Empty: a name stands there, and it could not be read. */
  holder?: string;
  rows: LabRow[];
  /** Rows with a result that could not be proved, as printed. It is their own paper, so they can be shown to them. */
  lost: string[];
}

type Col = 'name' | 'result' | 'unit' | 'range' | 'flag' | 'before' | 'method' | 'other';
interface Head { col: Col; x: number; r: number }
const HEADS: [Col, RegExp][] = [
  ['before', /^(?:previous|prev|last|earlier|prior|past|vorwert|vorbefund|antecedent|anteriorite|resultat anterieur|resultado anterior|precedente|secondo risultato|historical)\b/],
  ['name', /^(?:test|tests|test names?|test descriptions?|test parameters?|name of (?:the )?tests?|investigations?|investigation name|parameters?|analytes?|examinations?|test performed|description|component|analyse|untersuchung|analyses|examen|examens|prueba|determinacion|analita|esame|test s|tests? (?:investigation|parameter)s?)$/],
  ['result', /^(?:results?|values?|value s|result s|results? units?|results? and units?|observed values?|result values?|your (?:results?|values?)|current results?|current result and flag|in range|out of range|patient values?|wert|werte|wert e|ergebnis|messwert|resultats?|resultados?|risultato|primo risultato|esito|test results?|observations?|results? obtained)$/],
  ['unit', /^(?:units?|unit s|uom|einheit|unite|unites|unite s|unidad|unidades|unita|unita di misura|units? of measure(?:ment)?)$/],
  ['range', /^(?:unit s |units? )?(?:(?:bio|biological|biol)(?: ref| reference)?(?: intervals?| ranges?)?|(?:reference|ref|normal|standard)(?: intervals?| ranges?| values?)?(?: units?)?|(?:bio|biological) ref(?:erence)? (?:intervals?|ranges?)(?: units?)?|normwerte?|normbereich|referenzbereich|referenzwerte?|valeurs de reference|valeurs usuelles|intervalle de reference|valores de referencia|rango(?: de referencia)?|intervallo di riferimento|valori di riferimento|reference|normal)$/],
  ['flag', /^(?:flags?|status|abnormal|interpretation|remarks?|h l|indicator)$/], ['method', /^(?:methods?|technology|methodology|methode|technique|metodo|specimen|sample|sample type)$/], ['other', /^(?:lab|sr no|s no|sl no|no|nr|code|date|comments?)$/],
];
const headOf = (s: string): Col | undefined => { const t = fold(s); return HEADS.find(([, re]) => re.test(t))?.[0]; };
const near = (a: Row, b: Row) => a.page === b.page && Math.abs(a.y - b.y) <= 2 * Math.max(a.h, b.h);
/** The headings of a table: a name, a result, and a range or a unit. A heading may stand in two lines. Two for results are only known where a lab parts them into "in range" and "out of range". */
function headsAt(rows: Row[], i: number): { heads: Head[]; to: number; beside?: number } | undefined {
  if (rows[i].cells.length > WIDE || (rows[i + 1]?.cells.length ?? 0) > WIDE) return undefined;
  const found = headsOf(rows, i); if (found) return found;
  // Two tables beside each other: the same headings twice in one line. Each is read by itself.
  const cols = rows[i].cells.map((c) => headOf(c.s)), names = cols.flatMap((c, k) => (c === 'name' ? [k] : [])); if (names.length !== 2 || names[0] !== 0) return undefined;
  const cut = rows[i].cells[names[1]].x - 4, part = (left: boolean) => [{ ...rows[i], cells: rows[i].cells.filter((c) => (c.x < cut) === left) }], a = headsOf(part(true), 0), b = headsOf(part(false), 0); return a && b ? { heads: a.heads, to: i + 1, beside: cut } : undefined;
}
function headsOf(rows: Row[], i: number): { heads: Head[]; to: number } | undefined {
  const one = (r: Row) => r.cells.map((c) => ({ c, col: headOf(c.s) }));
  if (!one(rows[i]).some((x) => x.col === 'result' || x.col === 'name')) return undefined;
  for (const n of [1, 2]) {
    const part = rows.slice(i, i + n); if (part.length < n || (n > 1 && !near(part[0], part[1]))) return undefined;
    const cells: Cell[] = []; for (const r of part) for (const c of r.cells) { const above = cells.find((x) => x.x < c.r && c.x < x.r); if (above) { above.s += ` ${c.s}`; above.x = Math.min(above.x, c.x); above.r = Math.max(above.r, c.r); } else cells.push({ ...c }); }
    const heads = cells.map((c): Head => ({ col: headOf(c.s) ?? 'other', x: c.x, r: c.r })).sort((a, b) => a.x - b.x);
    // Some labs write no word over the names. With a result, a unit and a range beside it, the first column is that.
    if (!heads.some((h) => h.col === 'name') && heads[0]?.col === 'other' && ['result', 'unit', 'range'].every((c) => heads.some((h) => h.col === c)) && heads[0].x < heads.find((h) => h.col === 'result')!.x - 100) { heads[0].col = 'name'; while (heads[1].col === 'other') heads.splice(1, 1); }
    const has = (col: Col) => heads.filter((h) => h.col === col).length;
    if (has('name') === 1 && has('range') === 1 && has('unit') <= 1 && (has('result') === 1 || (has('result') === 2 && cells.filter((c) => /^(?:in|out of) range$/.test(fold(c.s))).length === 2)) && heads.filter((h) => h.col === 'other').length <= 2) {
      const next = rows[i + n]; if (n === 1 && next && near(rows[i], next) && next.cells.every((c) => /^\p{L}[\p{L} .()/]*$/u.test(c.s)) && next.cells.some((c) => headOf(`${cells.find((x) => x.x < c.r && c.x < x.r)?.s ?? ''} ${c.s}`)) && !named(next.cells[0].s)) return { heads, to: i + 2 };
      return { heads: heads.sort((a, b) => a.x - b.x), to: i + n };
    }
  }
  return undefined;
}
/** The one column a cell stands under. A cell that reaches under two, or lies between them, belongs to neither. */
function under(c: Cell, heads: Head[]): Head | undefined {
  const on = heads.map((h) => ({ h, n: Math.min(c.r, h.r) - Math.max(c.x, h.x) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  if (on.length === 1) return on[0].h; if (on.length > 1) return on[0].n > 3 * on[1].n ? on[0].h : undefined;
  const far = heads.map((h) => ({ h, d: c.x >= h.r ? c.x - h.r : h.x - c.r })).sort((a, b) => a.d - b.d); return far.length < 2 || far[0].d * 1.6 < far[1].d ? far[0]?.h : undefined;
}

// ---- what it was measured in
const URINE = /\burin|\burine|\bcup\b/, OTHER = /\b(?:stool|faec|fec(?:al|es)|csf|cerebrospinal|pleural|ascitic|semen|sputum|fluid|saliva|stuhl|selles|heces|feci)/, BLOOD = /\b(?:serum|plasma|whole blood|edta|haemogram|hemogram|haematology|hematology|cbc|blood count|biochemistry|lipid|liver|kidney function|renal function|thyroid|immunoassay|immunology|serology|hormones?|vitamins?|iron|diabet\w*|coagulation|electrolytes?|differential|leucocyte|leukocyte)\b/;
const TITLE = new Set('profile panel test tests count counts function functions complete screen screening studies study examination haemogram hemogram haematology hematology biochemistry clinical lipid liver kidney renal thyroid differential leucocyte leukocyte blood cbc dlc electrolytes serology immunology immunoassay hormones hormone vitamins vitamin iron diabetes diabetic monitoring control minerals sugar glucose complete picture cbp health package master basic advanced metabolic comprehensive cardiac risk markers marker anaemia anemia report physical chemical microscopic routine urine and lft kft rft tft indices rbc wbc platelet platelets absolute department pathology section coagulation arthritis infection allergy'.split(' '));
/** A method on a line of its own: "(Photometry)", "Method: HPLC". It names no test. */
const METHOD = /^\(.*\)$|^(?:method|technique|technology|methode|sample|specimen)\b|^(?:calculated|photometr\w*|hplc|clia|eclia|cmia|elisa|ise|immunoturbidimetr\w*|spectrophotometr\w*|flow cytometry|electrical impedance|impedance|god[- ]pod|enzymatic|colou?rimetr\w*|uv kinetic|ifcc\w*|kinetic|direct ise|indirect ise|westergren|derived|microscopy)(?:[ ,/&-].*)?$/i;
/** Words of a method, also without a bracket and without "Method": "CHE/CHO/POD", "Urease GLDH". "Direct" and "free" are not among them, because they can belong to a name. */
const METHODS = new Set('method methods by che cho chod pod gpo pap god hexokinase urease gldh ureasegldh jaffe kinetic compensated modified alkaline picrate uricase arsenazo iii ise indirect hplc clia eclia cmia elisa ifcc without with p5p p l p5 dpd diazo diazonium dichlorophenyl amp bcg bcp bromocresol green purple biuret calculated derived from histogram rbc electrical impedance impedence spectrophotometry spectrophotometric spectophotometry photometry photometric colorimetric colorimetry enzymatic enzyme immunoassay chemiluminescence chemiluminescent turbidimetry immunoturbidimetry immunoturbidimetric nephelometry flow cytometry flowcytometry vcs microscopy cyanmeth westergren capillary automated analogical integration nadh uv endpoint end point rate peroxidase reaction idms traceable ferrozine tptz ferene phosphomolybdate molybdate formazan calmagite xylidyl blue sls hemoglobin parameter optical laser scatter technique fluorescence nitroprusside'.split(' '));
const isMethod = (s: string): boolean => METHOD.test(s) || fold(s).split(' ').every((w) => METHODS.has(w));
/** Words that make another test of the name they stand under. */
const QUALIFIES = new Set('direct indirect free total ionized ionised conjugated unconjugated urine hour hours hr hrs after post pp prandial random fasting absolute'.split(' '));
const PAST = /^(?:previous|past|earlier|old|prior|last) (?:results?|reports?|values?|visits?|history|investigations?)\b/i;
const STOP = /^(?:notes?|comments?|interpretation|clinical (?:significance|use|utility|correlation)|remarks?|advice|limitations?|associated tests?|increased (?:levels|in)|decreased (?:levels|in)|end of report|disclaimer|conditions? of|bemerkung|commentaire|risk (?:category|group)|treatment goals?|reference group|recommendations?)\b/i;

interface Line { row: Row; name: string; method: string; result: string; before: string; unit: string; range: string; flag: string; odd: boolean; gap: boolean }
const text = (cells: Cell[]) => cells.map((c) => c.s).join(' ');
function sorted(row: Row, heads: Head[]): Line {
  const by: Record<Col, Cell[]> = { name: [], result: [], unit: [], range: [], flag: [], before: [], method: [], other: [] }; let odd = false, gap = false;
  if (row.cells.length > WIDE) return { row, name: '', method: '', result: '', before: '', unit: '', range: '', flag: '', odd: true, gap: false };
  const values = new Set<Head>(); for (const c of row.cells) { if (/^[:.]+$/.test(c.s)) continue; const h = under(c, heads); if (!h) { odd = true; continue; } by[h.col].push(c); if (c.gap && h.col !== 'name' && h.col !== 'method') gap = true; if (h.col !== 'result') continue; values.add(h);
    // A small number between the name and the result may be the lab's own ("Hemoglobin 02"). A result stands under its heading, or right beside where it ends.
    if (Math.max(c.x - h.r, h.x - c.r) > 1.2 * row.h) odd = true; }
  if (values.size > 1 || (by.range.length > 1 && !rangeAndUnit(text(by.range), undefined) && !rangeAndUnit(text(by.range), '.') && !rangeAndUnit(text(by.range), ','))) odd = true;
  return { row, name: text(by.name), method: text(by.method), result: text(by.result), before: text(by.before), unit: text(by.unit), range: text(by.range), flag: text(by.flag), odd: odd || gap, gap };
}
/** A range for men and women, for ages or in steps is shown as it is printed. So every word of it has to be one that a range is made of: the rest is a stranger's text, and nobody reads it out as the lab's own range. */
const RANGE_WORDS = new Set('male males m men man female females f women woman adult adults child children infant infants newborn neonate neonates boys girls years year yrs yr y months month mths days day weeks week old age ages aged and to or of the up upto less than more above below over under at from between for in normal desirable optimal near borderline high very low deficiency deficient insufficiency insufficient sufficiency sufficient toxicity toxic potential intoxication ideal acceptable good poor control fair prediabetes prediabetic pre diabetic diabetes diabetics non nondiabetic risk average moderate increased intermediate impaired tolerance severely moderately fasting post meal pregnancy pregnant trimester first second third 1st 2nd 3rd follicular luteal phase mid cycle ovulatory peak menopausal menopause premenopausal postmenopausal smoker smokers nonsmoker am pm morning evening hrs hours hour mg dl g l ml ng pg ug u iu miu uiu mmol umol nmol pmol mol fl cumm mm mm3 ul lakh lakhs thou mill million cells target goal negative positive equivocal reactive reference range therapeutic frauen manner erwachsene kinder jahre hommes femmes adultes hombres mujeres uomini donne'.split(' '));
const ofRange = (s: string): boolean => fold(s).split(' ').every((w) => /^\d+$/.test(w) || RANGE_WORDS.has(w));
const isRange = (s: string): boolean => /\d/.test(s) && !/\d{4,} \d{4,}/.test(s) && !/\d{7,}/.test(s.replace(/[\s.,-]/g, (c) => (c === ' ' ? ' ' : ''))) && !/[@\\{}#$]|\/\/|www/.test(s) && ofRange(s);
const PRINTED = 90;
const printed = (r: Row) => clean(text(r.cells), PRINTED);

/** What stands in a row, proven, or undefined. */
function prove(l: Line, t: Test, more: string[], point: Point): LabRow | undefined {
  if (l.odd) return undefined; const got = resultOf(l.result, point, t.cells); if (!got) return undefined;
  const mark = l.flag ? flagOf(l.flag) : undefined; if ((l.flag && mark === undefined) || (mark !== undefined && got.flag !== undefined && mark !== got.flag)) return undefined; const own: Flag | '' | undefined = mark ?? got.flag, flag = own === '*' ? undefined : own;      // a star may say "abnormal", and at other labs "not accredited": the figure and the range say what is said
  const crit = flag === 'crit' || flag === 'HH' || flag === 'LL' ? { crit: clean(mark === undefined ? /[a-z]{2,}|HH|LL/i.exec(l.result.replace(l.unit, ''))?.[0] ?? flag : l.flag, 24), page: l.row.page } : {}, whole = clean([l.range, ...more].join('; '), 160); if (!whole) return undefined;
  if (got.word) { if (!t.words || l.unit) return undefined; const usual = wordOf(l.range); if (!usual || more.length) return undefined; return { test: t.id, word: got.word, range: usual, ...(flag ? { out: 'marked' as const } : {}), ...crit }; }
  const n = got.n!, r = more.length ? undefined : rangeAndUnit(l.range, point, t.cells), units = [got.unit, l.unit ? unitOf(l.unit, t.cells) : undefined, r?.unit].filter((u): u is Unit => !!u); if (l.unit && !unitOf(l.unit, t.cells)) return undefined;
  if (new Set(units.map((u) => `${u.of} ${u.e}`)).size > 1) return undefined;
  const none = t.in.find((x) => x.of === 'none'), found = units[0] ?? (none ? { of: 'none' as const, e: 0, text: '' } : undefined); if (!found) return undefined;
  const u: Unit = t.single && found.of === 'eq' ? { ...found, of: 'mol', text: found.text.replace('Eq', 'mol') } : found, fits = t.in.find((x) => x.of === u.of); if (!fits) return undefined;
  const seen = (x: Num) => value(x) * 10 ** (u.e - fits.e), v = seen(n); if (v < fits.lo * (1 - 1e-9) || v > fits.hi * (1 + 1e-9)) return undefined;
  // "13.0 - 1 7.0", or "13.0" alone: figures and nothing else, and no range. A file that lost a width of its letters prints it so, and then nothing would say that a value lies outside.
  const range: Range | undefined = r?.range; if (!range && !isRange(whole)) return undefined; if (!range && !more.length && !/[\p{L}<>≤≥]/u.test(whole)) return undefined; if (range && more.length) return undefined;
  // A range of this test in this unit lies where such figures lie. One that does not belongs to another row, or the unit does.
  if (range && ((range.lo && seen(range.lo) > fits.hi) || (range.hi && (seen(range.hi) < fits.lo || seen(range.hi) > fits.hi * 1.5)))) return undefined;
  const at = (x: Num | undefined) => (x ? exact(x.digits, x.decimals, u.e, u.e) : undefined), unit = u.text; if (at(n) === undefined) return undefined;
  const above = range?.hi !== undefined && value(n) > value(range.hi), below = range?.lo !== undefined && value(n) < value(range.lo);
  if (range && !got.cmp && ((flag?.startsWith('H') && !above) || (flag?.startsWith('L') && !below) || (flag === '' && (above || below)) || (flag === 'A' && !above && !below))) return undefined;      // the lab says otherwise: one of the two was read wrongly
  const ends = range ? { ...(range.lo ? { lo: at(range.lo)! } : {}), ...(range.hi ? { hi: at(range.hi)! } : {}) } : {}, shown = range ? range.text : whole;
  if (got.cmp) return { test: t.id, word: `${got.cmp}${l.result.match(/\d[\d.,]*/)![0]}`, ...(unit ? { unit } : {}), ...ends, range: shown, ...(flag ? { out: 'marked' as const } : {}), ...crit };
  const out = above ? 'above' as const : below ? 'below' as const : flag ? 'marked' as const : undefined;
  return { test: t.id, n: at(n)!, ...(unit ? { unit } : {}), ...ends, range: shown, ...(out ? { out } : {}), ...crit };
}

/** Two tables beside each other become two under each other, down to the end of the page. */
function apart(rows: Row[]): Row[] {
  const out: Row[] = []; for (let i = 0; i < rows.length; i++) {
    const h = headsAt(rows, i); if (h?.beside === undefined) { out.push(rows[i]); continue; } let to = i; while (to < rows.length && rows[to].page === rows[i].page) to++;
    for (const left of [true, false]) for (const r of rows.slice(i, to)) { const cells = r.cells.filter((c) => (c.x < h.beside!) === left); if (cells.length) out.push({ ...r, cells }); } i = to - 1;
  }
  return out;
}

/** Every proven row of a paper. Undefined: this is no lab's report. */
export function readLab(rows: Row[], today: Day): Lab | 'undated' | 'unread' | undefined {
  let heads: Head[] | undefined, open = false, tables = 0, past = 0, on: string | undefined, urine = false, other = false; const lines: (Line & { urine: boolean; other: boolean; on?: string })[] = [], noted: string[] = [], title = (s: string) => fold(s).split(' ').every((w) => TITLE.has(w));
  const say = (s: string) => { const t = fold(s); if (URINE.test(t)) { urine = true; other = false; } else if (OTHER.test(t)) { other = true; urine = false; } else if (BLOOD.test(t)) { urine = other = false; } };
  const all = apart(rows); for (let i = 0; i < all.length; i++) {
    // Results of another day, under a title or a date of their own, down to the end of the page.
    if (PAST.test(text(all[i].cells)) && !headsAt(all, i)) past = all[i].page; if (past && past === all[i].page) { const c = all[i].cells; if (heads && c.length > 2 && c.slice(1).some((x) => /^\W*\d/.test(x.s)) && !headsAt(all, i)) noted.push(printed(all[i])); continue; }
    const rows = all, h = headsAt(rows, i); if (h) { const col = h.heads.find((x) => x.col === 'result')!, over = rows.slice(Math.max(0, i - 1), h.to + 1).filter((r) => near(r, rows[i]) && !(r.cells.length > 1 && named(r.cells[0].s))).flatMap((r) => r.cells.filter((c) => c.x < col.r && col.x < c.r)).flatMap((c) => new RegExp(DATE, 'u').exec(c.s)?.[0] ?? []); on = over[0]; heads = h.heads; open = true; tables++; i = h.to - 1; continue; }
    if (!heads) { if (i < 60) say(text(rows[i].cells)); continue; }
    // A later table without a column of ranges. Nothing of it can be proven, and with the columns of the table before nobody would notice its rows: they are said.
    const cols = rows[i].cells.map((c) => headOf(c.s)); if (cols[0] === 'name' && cols.includes('result') && cols.includes('unit') && !cols.includes('range')) { heads = rows[i].cells.map((c, k) => ({ col: cols[k] ?? 'other', x: c.x, r: c.r })); open = true; continue; }
    // The top of a page says again whose report it is, until its headings come. None of that is a result.
    if (rows[i].page !== (rows[i - 1]?.page ?? rows[i].page)) { const next = rows.findIndex((r, k) => k >= i && r.page === rows[i].page && (!!headsAt(rows, k) || r.cells.filter((c) => headOf(c.s)).length > 2)); if (next > i) { for (let k = i; k < next; k++) say(text(rows[k].cells)); i = next - 1; continue; } }
    const l = sorted(rows[i], heads); if (STOP.test(text(rows[i].cells))) { open = false; continue; }
    // After a note the table goes on with the title of the next panel. A row that comes without one may be of the note: it is not read, and that is said.
    if (!open) { const only = rows[i].cells.length === 1 ? rows[i].cells[0].s : ''; say(only); if (only && title(only)) open = true; else if (l.result && (l.unit || /\d\s*[\p{L}%µμ]/u.test(l.result)) && l.name && (/\d/.test(l.result) || wordOf(l.result)) && l.result.length < 20) noted.push(printed(rows[i])); continue; }
    if (!l.result && !l.range && !l.unit) say(text(rows[i].cells));
    lines.push({ ...l, urine, other, ...(on ? { on } : {}) });
  }
  if (!tables) return undefined; const holder = holderOf(rows); if (holder === false) return 'unread';
  const point = pointOf(lines.flatMap((l) => [l.result, l.range])), found: LabRow[] = [], lost: string[] = noted, bare = (l: Line | undefined) => !!l && !!l.name && !l.result && !l.unit && !l.range && !l.flag && !l.before;
  // A date over the results is that of the sample or of the report, or these are the results of another day.
  const days = [...labelled(all, COLLECTED), ...labelled(all, LATER), ...labelled(all, /^date$/)].flatMap((x) => new RegExp(DATE, 'u').exec(x.text)?.[0] ?? []), isDay = (s: string) => days.some((d) => d === s || dayOfText(d, { order: 'dmy' }) === dayOfText(s, { order: 'dmy' }));
  const tight = (a: Line, b: Line) => a.row.page === b.row.page && Math.abs(a.row.y - b.row.y) <= 1.7 * Math.max(a.row.h, b.row.h);
  lines.forEach((given, i) => {
    // What it was measured in may stand in a column of its own, or under the name.
    const under = lines[i + 1], at = fold(`${given.method} ${under && !under.result && METHOD.test(under.name) && under.row.page === given.row.page ? under.name : ''}`), l = URINE.test(at) ? { ...given, urine: true, other: false } : OTHER.test(at) ? { ...given, other: true } : given;
    if (!l.result) return; const isResult = !!wordOf(l.result) || (/\d/.test(l.result) && l.result.length < 40) || !!named(l.name, l.urine) || (!!l.name && l.name.length < 40 && l.result.length < 30 && fold(l.result).split(' ').length < 4); if (!isResult) return;
    // Ranges that stand between two rows, no nearer to the one than to the other, belong to nobody we could name.
    const loose = (k: number) => { const x = lines[k], up = lines[k - 1], down = lines[k + 1]; return !!x && !!up && !!down?.result && !x.result && !x.name && /\d/.test(x.range) && ofRange(x.range) && x.row.page === down.row.page && x.row.page === up.row.page && down.row.y - x.row.y <= (down.range ? 1.01 : 1.15) * (x.row.y - up.row.y); };
    let last = i + 1; while (lines[last] && !lines[last].result) last++; if (loose(i - 1) || loose(last - 1)) { lost.push(printed(l.row)); return; }
    const before = lines[i - 1], after = lines[i + 1], names = [l.name], up = bare(before) && tight(before, l) && !isMethod(before.name) && !(lines[i - 2]?.result && isMethod(before.name)) ? before.name : '', down = !!after?.name && !after.result && !after.unit && !after.flag && !after.before && (!after.range || !named(after.name, l.urine)) && tight(l, after) && !isMethod(after.name) ? after.name : '';
    // A name in two lines. Where the line beside it is no title and no method, it may belong to the name, so the name has to be whole with it.
    if (up && !title(up)) names[0] = `${up} ${l.name}`; if (down && !title(down)) names[0] += ` ${down}`;
    // "Direct" may be the end of the name above or the method of the one before. Where the name says one test by itself and another with the line beside it, nobody can tell.
    const alone = named(l.name, l.urine), all = names[0] === l.name ? alone : named(names[0], l.urine), far = after && !after.result && !after.range && after.row.page === l.row.page && after.row.y - l.row.y <= 2.6 * l.row.h && fold(after.name).split(' ').some((w) => QUALIFIES.has(w)) && !title(after.name) && !isMethod(after.name), t = (alone && all !== alone) || (far && !down) ? undefined : all;
    const more: string[] = []; for (let j = i + 1; j < lines.length; j++) { const x = lines[j]; if (x.result || x.unit || x.flag || x.row.page !== l.row.page || (x.name && x.range && named(x.name))) break; // The foot of a page or the title of the next panel can stand under the ranges. Beside a range that is there already, words that no range is made of end it.
      if (x.range && l.range && !ofRange(x.range)) break; if (x.range) more.push(x.gap ? '?' : x.range); else if (!isMethod(x.name)) break; }
    const row = t && l.name && !l.other ? prove(l, t, more, point) : undefined; if (row && l.on && !isDay(l.on)) lost.push(printed(l.row)); else if (row) found.push(row); else if (l.name || l.unit || l.range) lost.push(printed(l.row));
  });
  // One test printed twice with two results: nobody can tell which counts. Printed twice alike, it is one.
  const key = (r: LabRow) => `${r.test} ${r.unit === '%' ? '%' : ''}`, same = Map.groupBy(found, key), rowsOut: LabRow[] = [];
  for (const all of same.values()) if (new Set(all.map((r) => `${r.n} ${r.word} ${r.unit}`)).size === 1) rowsOut.push(all[0]); else lost.push(...all.map((r) => testOf(r.test)?.name ?? ''));
  if (!rowsOut.length) return 'unread';
  const day = dayOf(rows, today); if (!day) return 'undated'; return { ...day, ...(holder === undefined ? {} : { holder }), rows: rowsOut, lost };
}

// ---- when, and whose
const COLLECTED = /^(?:(?:sample|specimen|blood)s? ?)?(?:collect(?:ed|ion)|drawn?|draw|sampling|sampled)(?: (?:on|at|date|time|dt|and))*$|^(?:date|time)(?: (?:and )?time)? of (?:sample )?(?:collection|sampling|draw)$|^(?:coll|sample) (?:dt|date)(?: time)?$|^(?:sample )?collected on sct$|^(?:entnahme|entnahmedatum|abnahme|abnahmedatum|preleve le|date (?:de|du) prelevement|fecha de (?:extraccion|toma)|extraccion|data (?:del )?prelievo|prelievo)$/;
const LATER = /^(?:(?:sample|specimen|report|result)s? ?)?(?:received?|reported|released|generated|reporting|authenticated|approved|report|receipt)(?: (?:on|at|date|time|dt|and|released|generated))*$|^(?:date|time) (?:of )?(?:report|received|reported|receipt)$|^(?:sample received on srt|report released on rrt|eingang|befunddatum|berichtsdatum|edite le|fecha de informe|data referto|referto)$/, REPORT = /report|released|generated|befund|bericht|edite|informe|referto/;
const NAME = /^(?:(?:(?:patient|customer|client|member|pt|person)(?: s)? )?name(?: (?:age|sex|gender|and|title|years?|yrs|y|m|f))*|name of (?:the )?patient|patient|patienten?name|nom(?: du patient)?|paciente|nombre|paziente|nome)$/;
/** What stands behind a label: in its own cell after a colon, in the next cell, or under it. */
/** No report has more in one line. A row with more is there to keep us busy. */
const WIDE = 60;
function labelled(rows: Row[], is: RegExp): { label: string; text: string; gap?: true }[] {
  const out: { label: string; text: string; gap?: true }[] = [], gap = (c: Cell | undefined) => (c?.gap ? { gap: true as const } : {});
  for (const [i, r] of rows.entries()) if (r.cells.length <= WIDE) r.cells.forEach((c, k) => {
    const m = /^([^:]{2,40}?)\s*:\s*(.*)$/.exec(c.s), lead = m ? m[1] : c.s; let label = fold(lead);
    if (!is.test(label)) { const d = new RegExp(`^(.{3,40}?)\\s+(${DATE}.*)$`, 'u').exec(c.s); if (!m && d && is.test(fold(d[1]))) out.push({ label: fold(d[1]), text: d[2], ...gap(c) }); return; }
    if (m?.[2]) { out.push({ label, text: m[2], ...gap(c) }); return; }
    const next = r.cells[k + 1]?.s === ':' ? r.cells[k + 2] : r.cells[k + 1], t = next?.s.replace(/^:\s*/, '');
    if (t && !/:$/.test(t) && !COLLECTED.test(fold(t)) && !LATER.test(fold(t)) && !NAME.test(fold(t))) { out.push({ label, text: t, ...gap(next) }); return; }
    const below = rows[i + 1]; if (below && below.cells.length <= WIDE && below.page === r.page && below.y - r.y < 3 * r.h) { const b = below.cells.find((x) => x.x < c.r && c.x < x.r); if (b) out.push({ label, text: b.s, ...gap(b) }); } label = '';
  });
  return out;
}
const FIRST_DATE = new RegExp(`^(${DATE})(?!\\d)`, 'u');
function dayOf(rows: Row[], today: Day): Pick<Lab, 'day' | 'dated' | 'either'> | undefined {
  if ([COLLECTED, LATER, /^date$/].some((is) => labelled(rows, is).some((x) => x.gap))) return undefined;      // a figure of the date may be what is missing
  const texts = (is: RegExp, only?: RegExp) => labelled(rows, is).filter((x) => !only || only.test(x.label)).flatMap((x) => { const m = FIRST_DATE.exec(x.text.trim()); return m ? [m[1]] : []; });
  const taken = texts(COLLECTED), later = texts(LATER), reported = texts(LATER, REPORT), bare = taken.length || reported.length ? [] : texts(/^date$/), use = taken.length ? taken : reported.length ? reported : bare; if (!use.length) return undefined; const dated = taken.length ? 'collected' as const : 'reported' as const;
  const read = (order: DateOrder): Day | undefined => { const a = use.map((s) => dayOfText(s, { order })), b = later.map((s) => dayOfText(s, { order })); if (a.some((d) => !d) || new Set(a).size !== 1 || a[0]! > today) return undefined; return b.every((d) => d && d >= a[0]! && d <= today && gap(d, a[0]!) <= 45) ? a[0]! : undefined; };
  const both = [...new Set((['dmy', 'mdy'] as const).map(read).filter((d): d is Day => !!d))]; if (!both.length) return undefined;
  // 05/12 and 06/12: a report comes days after the blood was taken, and not a month.
  const wait = (order: DateOrder) => { const d = read(order); return d ? Math.max(0, ...later.map((s) => gap(dayOfText(s, { order })!, d))) : Infinity; };
  if (both.length === 2) { const [a, b] = [wait('dmy'), wait('mdy')]; if (a <= 7 && b >= 28) return { day: both[0], dated }; if (b <= 7 && a >= 28) return { day: both[1], dated }; return { day: both[0], dated, either: both }; }
  return { day: both[0], dated };
}
const TITLES = /^(?:mr|mrs|ms|miss|master|baby(?: of)?|b\/o|dr|shri|smt|kum|kumari|herr|frau|mme|m)\b\.?\s*/i;
/** The names on every page. Undefined: none is printed. Empty: one is, and it cannot be read. False: more than one person, so nobody can tell whose row is whose. */
function holderOf(rows: Row[]): string | undefined | false {
  const found = labelled(rows, NAME).filter((x) => !headOf(x.text)), names = found.flatMap(({ text: t, gap }) => { const name = clean(t, 60).replace(TITLES, '').replace(/\s*[\d(/[|].*$/, '').replace(/,\s*(?:mrs?\b|ms\b|dr\b).*$/i, '').replace(/,/g, '').replace(/\s+(?:age|sex|gender|dob)\b.*$/i, '').trim(); return !gap && /^\p{L}[\p{L}\p{M} .'-]+$/u.test(name) && name.length > 1 ? [name] : []; });
  // Some labs print the name at the top without a word for it. "Ms. Asha Sample" is one, and a doctor is not.
  if (!found.length) for (const r of rows.filter((r, i) => r.page !== rows[i - 20]?.page)) for (const c of r.cells) { const m = /^(?:mr|mrs|ms|miss|master|shri|smt|kum)\b\.?\s+(\p{L}[\p{L}\p{M}.'-]+(?: \p{L}[\p{L}\p{M}.'-]*){1,3})$/iu.exec(c.s); if (m) names.push(m[1]); }
  const words = (s: string) => fold(s).split(' '), fits = (a: string, b: string) => { const [x, y] = [words(a), words(b)].sort((p, q) => p.length - q.length); return x.every((w) => y.some((v) => v.startsWith(w) || w.startsWith(v))); };
  if (names.some((n) => !fits(n, names[0]))) return false; return names.sort((a, b) => b.length - a.length)[0] ?? (found.length ? '' : undefined);
}
