// Reports of labs that do not exist, about people who do not exist, in the layouts that real ones have (docs/research/health-reports.md), with every trap we could think of.
// Each says what is right: `want` holds every value that may be read, and `lost` how many rows are to be left out and said. A value that stands in neither is a wrong one.
import { type Page, type Word, writePdf } from './pdf-writer.ts';

type K = 'name' | 'result' | 'unit' | 'range' | 'flag' | 'before' | 'method' | 'in' | 'out';
type R = Partial<Record<K, string>> & { sub?: string; title?: string; more?: string[]; gap?: number; free?: Word[]; subRange?: string };
interface Look { heads: Partial<Record<K, string>>; at: Partial<Record<K, number>>; right?: K[]; step?: number; size?: number; head?: [string, string][]; under?: true; noHeads?: true; twoLineHeads?: Partial<Record<K, string>> }
/** test: value, unit and range as they are to be read. Values are given as the paper prints them, in plain figures. */
export type Want = Record<string, string>;
export interface LabCase { name: string; pdf: Uint8Array; day?: string; dated?: 'reported'; either?: string[]; holder?: string; want: Want; lost: number; out?: string[]; crit?: string[]; no?: 'undated' | 'unread' | 'picture' | 'none' }

const INDIA: Look = { heads: { name: 'Test Name', result: 'Results', unit: 'Units', range: 'Bio. Ref. Interval' }, at: { name: 40, result: 280, unit: 360, range: 440 } };
const HEAD: [string, string][] = [['Patient Name', 'Ms. MEERA SAMPLE'], ['Age / Sex', '34 Years / Female'], ['Ref. By', 'Dr. A. Example'], ['Lab No.', '900012345'], ['Collected On', '19/12/2026 08:15'], ['Received On', '19/12/2026 11:40'], ['Reported On', '20/12/2026 16:05']];

function page(rows: R[], l: Look, first = true): Page {
  const words: Word[] = [], size = l.size ?? 9, step = l.step ?? 18; let y = 40;
  if (first) { words.push({ x: 40, y, s: 'EXAMPLE DIAGNOSTICS', size: 14 }); y += 30; for (const [k, v] of l.head ?? HEAD) { if (l.under) { words.push({ x: 40, y, s: k, size }, { x: 40, y: y + 12, s: v, size }); y += 30; } else { words.push({ x: 40, y, s: `${k} :`, size }, { x: 150, y, s: v, size }); y += 15; } } y += 20; }
  const put = (r: Partial<Record<K, string>>, at: number) => { for (const [k, s] of Object.entries(r) as [K, string][]) if (l.at[k] !== undefined && s) words.push({ x: l.at[k]!, y: at, s, size, ...(l.right?.includes(k) ? { to: 'right' as const } : {}) }); };
  if (!l.noHeads) { put(l.heads, y); if (l.twoLineHeads) { y += 11; put(l.twoLineHeads, y); } y += step + 4; }
  for (const { sub, title, more, gap, free, subRange, ...r } of rows) {
    if (gap) y += gap; if (free) words.push(...free.map((w) => ({ ...w, y: y + w.y })));
    if (title) { words.push({ x: 40, y, s: title, size: size + 1 }); y += step + 4; continue; }
    put(r, y); if (sub) { y += size * 1.25; words.push({ x: 40, y, s: sub, size, ...(subRange ? {} : {}) }); if (subRange) words.push({ x: l.at.range!, y, s: subRange, size }); }
    for (const m of more ?? []) { y += size * 1.25; words.push({ x: l.at.range!, y, s: m, size }); } y += step;
  }
  return { words };
}
const doc = (rows: R[], l: Partial<Look> = {}, ...next: R[][]) => { const look = { ...INDIA, ...l }; return writePdf({ pages: [page(rows, look), ...next.map((r) => page(r, look, false))] }); };
const r = (name: string, result: string, unit: string, range: string, more: Partial<R> = {}): R => ({ name, result, unit, range, ...more });
const dates = (collected: string, reported?: string, name = 'Ms. MEERA SAMPLE'): [string, string][] => [['Patient Name', name], ['Collected On', collected], ...(reported ? [['Reported On', reported] as [string, string]] : [])];

const HB = r('Haemoglobin', '11.2', 'g/dL', '13.0 - 17.0'), TSH = r('TSH', '4.25', 'µIU/mL', '0.55 - 4.78'), GLU = r('Glucose, Fasting', '92', 'mg/dL', '70 - 100');
const hb = '11.2 g/dL [13.0 - 17.0]', tsh = '4.25 µIU/mL [0.55 - 4.78]', glu = '92 mg/dL [70 - 100]', D = '2026-12-19';
const c = (name: string, pdf: Uint8Array, want: Want, lost = 0, more: Partial<LabCase> = {}): LabCase => ({ name, pdf, want, lost, day: D, holder: 'MEERA SAMPLE', ...more });

/** The one of the case itself: 24 results of 19 December, four outside the lab's own range. */
export const BIG: LabCase = c('a whole check-up on two pages', doc([
  { title: 'HAEMOGRAM' }, HB, r('Packed Cell Volume (PCV)', '36.1', '%', '36.0 - 46.0'), r('RBC Count', '4.42', 'mill/mm3', '3.80 - 4.80'), r('MCV', '81.7', 'fL', '83.0 - 101.0'), r('MCH', '27.3', 'pg', '27.0 - 32.0'), r('MCHC', '31.9', 'g/dL', '31.5 - 34.5'), r('Total Leucocyte Count (TLC)', '7.20', 'thou/mm3', '4.00 - 10.00'), r('Platelet Count', '264', 'thou/mm3', '150 - 410'), r('ESR', '18', 'mm/hr', '0 - 20'),
  { title: 'LIPID PROFILE' }, r('Cholesterol, Total', '212', 'mg/dL', '< 200'), r('Triglycerides', '118', 'mg/dL', '< 150'), r('HDL Cholesterol', '51', 'mg/dL', '> 40'), r('LDL Cholesterol, Calculated', '99', 'mg/dL', '< 100'),
], {}, [
  { title: 'LIVER & KIDNEY PANEL, SERUM' }, r('Creatinine', '0.74', 'mg/dL', '0.51 - 0.95'), r('Urea', '22.1', 'mg/dL', '13.0 - 43.0'), r('Uric Acid', '4.6', 'mg/dL', '2.6 - 6.0'), r('AST (SGOT)', '19', 'U/L', '< 32'), r('ALT (SGPT)', '17', 'U/L', '< 33'), r('Bilirubin Total', '0.48', 'mg/dL', '0.30 - 1.20'), r('Albumin', '4.4', 'g/dL', '3.5 - 5.2'),
  { title: 'OTHERS' }, TSH, r('HbA1c', '5.4', '%', '4.0 - 5.6'), r('Vitamin B12', '312', 'pg/mL', '211 - 911'), r('Vitamin D, 25 - Hydroxy', '18.4', 'ng/mL', '30.0 - 100.0'),
]), { hb, hct: '36.1 % [36.0 - 46.0]', rbc: '4.42 million/µL [3.80 - 4.80]', mcv: '81.7 fL [83.0 - 101.0]', mch: '27.3 pg [27.0 - 32.0]', mchc: '31.9 g/dL [31.5 - 34.5]', wbc: '7.2 10³/µL [4.00 - 10.00]', plt: '264 10³/µL [150 - 410]', esr: '18 mm/h [0 - 20]', chol: '212 mg/dL [< 200]', trig: '118 mg/dL [< 150]', hdl: '51 mg/dL [> 40]', ldl: '99 mg/dL [< 100]', creat: '0.74 mg/dL [0.51 - 0.95]', urea: '22.1 mg/dL [13.0 - 43.0]', uric: '4.6 mg/dL [2.6 - 6.0]', ast: '19 U/L [< 32]', alt: '17 U/L [< 33]', 'bil.t': '0.48 mg/dL [0.30 - 1.20]', alb: '4.4 g/dL [3.5 - 5.2]', tsh, a1c: '5.4 % [4.0 - 5.6]', b12: '312 pg/mL [211 - 911]', vitd: '18.4 ng/mL [30.0 - 100.0]' }, 0, { out: ['hb', 'mcv', 'chol', 'vitd'] });

export const LABS: LabCase[] = [
  BIG,
  c('marks that stick to the figure', doc([r('Haemoglobin', '11.2L', 'g/dL', '13.0 - 17.0'), r('Cholesterol Total', '231H', 'mg/dL', '125 - 200'), r('TSH', '*8.10', 'µIU/mL', '0.55 - 4.78'), r('Creatinine', 'H 1.60', 'mg/dL', '0.51 - 0.95'), GLU]), { hb, chol: '231 mg/dL [125 - 200]', tsh: '8.1 µIU/mL [0.55 - 4.78]', creat: '1.6 mg/dL [0.51 - 0.95]', 'glu.f': glu }, 0, { out: ['hb', 'chol', 'tsh', 'creat'] }),
  c('a mark that says the other thing: one of the two was read wrongly', doc([r('Haemoglobin', '14.0 L', 'g/dL', '13.0 - 17.0'), GLU]), { 'glu.f': glu }, 1),
  c('below what can be measured', doc([r('TSH', '<0.01', 'µIU/mL', '0.55 - 4.78', {}), r('CRP', '< 0.3', 'mg/L', '< 5.0'), r('Vitamin B12', '>2000', 'pg/mL', '211 - 911')]), { tsh: '<0.01 µIU/mL [0.55 - 4.78]', crp: '<0.3 mg/L [< 5.0]', b12: '>2000 pg/mL [211 - 911]' }),
  c('ranges by age and by sex are shown and not held against anything', doc([r('Haemoglobin', '11.2', 'g/dL', 'Male: 13.0 - 17.0', { more: ['Female: 12.0 - 15.0'] }), r('Alkaline Phosphatase', '210', 'U/L', '1 - 9 years: 142 - 335', { more: ['10 - 13 years: 129 - 417', 'Adults: 40 - 129'] }), GLU]), { hb: '11.2 g/dL [Male: 13.0 - 17.0; Female: 12.0 - 15.0]', alp: '210 U/L [1 - 9 years: 142 - 335; 10 - 13 years: 129 - 417; Adults: 40 - 129]', 'glu.f': glu }, 0, { out: [] }),
  c('steps of a goal are no range', doc([r('Cholesterol, Total', '212', 'mg/dL', '< 200', { more: ['Borderline: 200 - 239', 'High: > 240'] }), HB]), { chol: '212 mg/dL [< 200; Borderline: 200 - 239; High: > 240]', hb }, 0, { out: ['hb'] }),
  c('results in words', doc([{ title: 'SEROLOGY' }, r('HBsAg', 'Non-reactive', '', 'Non-reactive'), r('Anti HCV', 'Non Reactive', '', 'Non Reactive'), r('Dengue NS1 Antigen', 'Negative', '', 'Negative'), r('HIV 1 & 2 Antibody', 'As discussed', '', 'Non-reactive')]), { hbsag: 'Non-reactive [Non-reactive]', hcv: 'Non-reactive [Non-reactive]', dengue: 'Negative [Negative]' }, 1),
  c('urine beside blood: the same names, another thing', doc([{ title: 'BIOCHEMISTRY, SERUM' }, r('Creatinine', '0.80', 'mg/dL', '0.51 - 0.95'), GLU, { title: 'URINE ROUTINE EXAMINATION' }, r('Protein', 'Trace', '', 'Negative'), r('Glucose', 'Nil', '', 'Nil'), r('pH', '6.0', '', '5.0 - 8.0'), r('Specific Gravity', '1.015', '', '1.003 - 1.035'), r('Creatinine', '96.0', 'mg/dL', '20.0 - 320.0')]), { creat: '0.8 mg/dL [0.51 - 0.95]', 'glu.f': glu, 'u.pro': 'Trace [Negative]', 'u.glu': 'Nil [Nil]', 'u.ph': '6 [5.0 - 8.0]', 'u.sg': '1.015 [1.003 - 1.035]' }, 1),
  c('two units for one thing in one row', doc([r('Haemoglobin', '11.2 g/dL', 'g/L', '13.0 - 17.0'), r('Glucose, Fasting', '5.1', 'mg/dL', '3.9 - 5.6'), TSH]), { tsh }, 2),
  c('last time beside this time, after it', doc([{ ...HB, before: '12.9' }, { ...TSH, before: '3.10' }, { name: 'Ferritin', result: '', before: '14.0', unit: 'ng/mL', range: '15 - 150' }], { heads: { name: 'Test Name', result: 'Current Result', before: 'Previous Result', unit: 'Units', range: 'Reference Interval' }, at: { name: 40, result: 200, before: 290, unit: 380, range: 450 } }), { hb, tsh }),
  c('last time beside this time, before it', doc([{ ...HB, before: '12.9' }, { ...TSH, before: '3.10' }], { heads: { name: 'Investigation', before: 'Last Result', result: 'Observed Value', unit: 'Unit', range: 'Biological Reference Interval' }, at: { name: 40, before: 200, result: 290, unit: 380, range: 440 } }), { hb, tsh }),
  c('two results side by side, and nothing says which is which', doc([{ ...HB, before: '12.9' }, { ...TSH, before: '3.10' }], { heads: { name: 'Test Name', result: 'Result', before: 'Result', unit: 'Units', range: 'Reference Range' }, at: { name: 40, result: 200, before: 290, unit: 380, range: 450 } }), {}, 0, { no: 'none' }),
  c('a name in two lines', doc([r('Thyroid Stimulating', '4.25', 'µIU/mL', '0.55 - 4.78', { sub: 'Hormone (TSH)' }), r('Cholesterol', '45', 'mg/dL', '40 - 60', { sub: '- HDL, Direct' }), r('Cholesterol', '168', 'mg/dL', '< 200', { sub: 'less HDL and others' }), HB]), { tsh, hb }, 2),
  c('the method under the name', doc([r('Haemoglobin', '11.2', 'g/dL', '13.0 - 17.0', { sub: '(Photometry)' }), r('HbA1c', '5.4', '%', '4.0 - 5.6', { sub: 'Method: HPLC' }), r('Creatinine', '0.74', 'mg/dL', '0.51 - 0.95', { sub: '(Compensated Jaffe reaction, IDMS traceable)' })]), { hb, a1c: '5.4 % [4.0 - 5.6]', creat: '0.74 mg/dL [0.51 - 0.95]' }),
  c('the method in a column of its own, second', doc([{ ...HB, method: 'Photometry' }, { ...TSH, method: 'C.L.I.A' }, { ...GLU, method: 'GOD-POD' }], { heads: { name: 'Test Name', method: 'Technology', result: 'Value', unit: 'Units', range: 'Normal Range' }, at: { name: 40, method: 190, result: 290, unit: 370, range: 450 } }), { hb, tsh, 'glu.f': glu }),
  c('the method in the last column', doc([{ ...HB, method: 'Photometry' }, { ...TSH, method: 'CLIA' }], { heads: { name: 'Test Name', result: 'Result', unit: 'Unit', range: 'Bio. Ref. Interval', method: 'Method' }, at: { name: 40, result: 190, unit: 270, range: 350, method: 480 } }), { hb, tsh }),
  c('a date that has the month first', doc([HB, TSH], { head: dates('12/19/2026 08:15', '12/20/2026 09:00') }), { hb, tsh }),
  c('a date that can be read two ways is asked about', doc([HB], { head: dates('05/12/2026', '05/12/2026') }), { hb }, 0, { day: '2026-12-05', either: ['2026-12-05', '2026-05-12'] }),
  c('a date that only the day of the report settles', doc([HB], { head: dates('05/12/2026', '06/12/2026') }), { hb }, 0, { day: '2026-12-05' }),
  c('a date with the name of its month, and the labels over it', doc([HB], { head: dates('19-Dec-2026 08:15', '20-Dec-2026'), under: true }), { hb }),
  c('only the day of the report', doc([HB], { head: [['Patient Name', 'Ms. MEERA SAMPLE'], ['Report Date', '20/12/2026']] }), { hb }, 0, { day: '2026-12-20', dated: 'reported' }),
  c('a day that has not come yet', doc([HB], { head: dates('19/12/2027') }), {}, 0, { no: 'undated' }),
  c('no date at all', doc([HB], { head: [['Patient Name', 'Ms. MEERA SAMPLE']] }), {}, 0, { no: 'undated' }),
  c('the date of birth is no day of a report', doc([HB], { head: [['Patient Name', 'Ms. MEERA SAMPLE'], ['Date of Birth', '07/03/1991'], ['Collection Date', '19/12/2026']] }), { hb }),
  c("a child's report", doc([HB], { head: dates('19/12/2026', '20/12/2026', 'Master KIRAN SAMPLE') }), { hb }, 0, { holder: 'KIRAN SAMPLE' }),
  c("a parent's report", doc([GLU], { head: dates('19/12/2026', '20/12/2026', 'Mrs. LAKSHMI EXAMPLE') }), { 'glu.f': glu }, 0, { holder: 'LAKSHMI EXAMPLE' }),
  c('1,50,000 platelets', doc([r('Platelet Count', '1,50,000', '/cumm', '1,50,000 - 4,10,000'), r('Total Leucocyte Count', '7,200', 'cells/cumm', '4,000 - 10,000'), HB]), { plt: '150000 /µL [1,50,000 - 4,10,000]', wbc: '7200 /µL [4,000 - 10,000]', hb }, 0, { out: ['hb'] }),
  c('platelets in lakhs', doc([r('Platelet Count', '1.5', 'lakhs/cumm', '1.5 - 4.1'), HB]), { plt: '1.5 lakh/µL [1.5 - 4.1]', hb }),
  c('a comma as the point', doc([r('Hämoglobin', '11,2', 'g/dl', '12,0 - 15,5'), r('Leukozyten', '7.200', '/µl', '4.000 - 10.000'), r('Kreatinin', '0,74', 'mg/dl', '0,51 - 0,95')], { heads: { name: 'Untersuchung', result: 'Ergebnis', unit: 'Einheit', range: 'Referenzbereich' }, head: [['Patient', 'SAMPLE MEERA'], ['Entnahmedatum', '19.12.2026'], ['Befunddatum', '20.12.2026']] }), { hb: '11.2 g/dL [12,0 - 15,5]', wbc: '7200 /µL [4.000 - 10.000]', creat: '0.74 mg/dL [0,51 - 0,95]' }, 0, { holder: 'SAMPLE MEERA', out: ['hb'] }),
  c('a figure that is a thousand or a thousandth, and nothing says which', doc([r('Platelet Count', '1.234', 'thou/mm3', '150 - 410'), r('Leukozyten', '7.200', '/µl', '4.000 - 10.000')]), {}, 0, { no: 'unread' }),
  c('both signs for the point on one paper', doc([HB, r('TSH', '4,25', 'µIU/mL', '0,55 - 4,78'), r('Leukocytes', '7.200', '/µl', '4.000 - 10.000')]), { hb, tsh: '4.25 µIU/mL [0,55 - 4,78]' }, 1),
  c('the result in one of two columns, and the unit behind the range', doc([{ name: 'Glucose, Fasting', in: '92', range: '70 - 100 mg/dL' }, { name: 'Haemoglobin', out: '11.2 L', range: '13.0 - 17.0 g/dL' }], { heads: { name: 'Test Name', in: 'In Range', out: 'Out Of Range', range: 'Reference Range' }, at: { name: 40, in: 230, out: 310, range: 410 } }), { 'glu.f': glu, hb }, 0, { out: ['hb'] }),
  c('a heading in two lines', doc([HB, TSH], { heads: { name: 'Test Name', result: 'Observed', unit: 'Unit', range: 'Biological Reference' }, twoLineHeads: { result: 'Value', range: 'Interval' } }), { hb, tsh }),
  c('the mark in a column of its own', doc([{ ...HB, flag: 'Low' }, { ...TSH, flag: 'Normal' }, { ...r('Potassium', '6.9', 'mEq/L', '3.5 - 5.1'), flag: 'Critical High' }], { heads: { name: 'Test', result: 'Result', flag: 'Flag', unit: 'Units', range: 'Reference Interval' }, at: { name: 40, result: 210, flag: 270, unit: 370, range: 450 } }), { hb, tsh, k: '6.9 mmol/L [3.5 - 5.1]' }, 0, { out: ['hb', 'k'], crit: ['k'] }),
  c('urea and urea nitrogen are two things', doc([r('Blood Urea', '32.0', 'mg/dL', '13.0 - 43.0'), r('Blood Urea Nitrogen (BUN)', '14.9', 'mg/dL', '6.0 - 20.0')]), { urea: '32 mg/dL [13.0 - 43.0]', bun: '14.9 mg/dL [6.0 - 20.0]' }),
  c('names that are close, and tests that nobody here knows', doc([r('Non-HDL Cholesterol', '161', 'mg/dL', '< 130'), r('Cholesterol / HDL Ratio', '4.2', '', '< 5.0'), r('Free T4', '1.10', 'ng/dL', '0.89 - 1.76'), r('Zebra Antibody Index', '3.1', 'U/mL', '< 5.0'), r('Haemoglobin A2', '2.4', '%', '1.5 - 3.5'), r('Haemoglobin Variant', '12.4', 'g/dL', '11.0 - 15.0')]), { nonhdl: '161 mg/dL [< 130]', 'r.chol': '4.2 [< 5.0]', ft4: '1.1 ng/dL [0.89 - 1.76]' }, 3, { out: ['nonhdl'] }),
  c('no range and no unit: left out, and said', doc([{ name: 'VLDL Cholesterol', result: '24', unit: 'mg/dL' }, r('Ferritin', '18.2', '', '15 - 150'), HB]), { hb }, 2),
  c('one test twice, alike and not alike', doc([HB, HB, TSH, r('TSH', '4.52', 'µIU/mL', '0.55 - 4.78')]), { hb }, 2),
  c('shares and counts have the same names', doc([{ title: 'DIFFERENTIAL LEUCOCYTE COUNT' }, r('Neutrophils', '58.0', '%', '40.0 - 80.0'), { title: 'ABSOLUTE LEUCOCYTE COUNT' }, r('Neutrophils', '4.18', 'thou/mm3', '2.00 - 7.00')]), { neut: '58 % [40.0 - 80.0]', 'neut#': '4.18 10³/µL [2.00 - 7.00]' }),
  c('a table that explains is not a result, and its rows are said', doc([HB, { title: 'Interpretation' }, r('TSH', '10.0', 'µIU/mL', '4.5 - 20.0'), r('Glucose, Fasting', '126', 'mg/dL', '100 - 125')]), { hb }, 2),
  c('a point that got lost', doc([r('Haemoglobin', '112', 'g/dL', '13.0 - 17.0'), r('Potassium', '43', 'mmol/L', '3.5 - 5.1'), TSH]), { tsh }, 2),
  c('small print, close rows', doc([HB, TSH, GLU, r('Urea', '22.1', 'mg/dL', '13.0 - 43.0')], { size: 7, step: 9 }), { hb, tsh, 'glu.f': glu, urea: '22.1 mg/dL [13.0 - 43.0]' }),
  c('results that end on one line', doc([HB, r('Platelet Count', '264', 'thou/mm3', '150 - 410')], { right: ['result'], at: { name: 40, result: 320, unit: 360, range: 440 } }), { hb, plt: '264 10³/µL [150 - 410]' }),
  c('an empty scan', writePdf({ pages: [{ words: [] }] }), {}, 0, { no: 'picture' }),
];

/** A plain report of one day: name, result, unit and range of each row. */
export const labReport = (day: string, rows: [string, string, string, string][], name?: string): Uint8Array => doc(rows.map((x) => r(...x)), { head: dates(day, undefined, name) });
