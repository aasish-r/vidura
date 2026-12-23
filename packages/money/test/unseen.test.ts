// An exam. Sixteen reports, all invented, laid out the way labs in India print them by somebody who had not seen the reader. make/unseen.json holds their words and where each stood on the page.
// What it holds: nothing is read wrongly, and in a layout that is read at all, every result is read or said. The floors only say how much is read today; a change that reads less has to say why.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readLab } from '../src/lab/read.ts';
import { named } from '../src/lab/tests.ts';
import type { Row } from '../src/pdf.ts';

type Cells = [number, number, string, 1?]; interface Unseen { name: string; day: string; truth: [string, string, string, 0 | 1][]; rows: [number, number, number, ...Cells[]][] }
const ALL = JSON.parse(readFileSync(new URL('make/unseen.json', import.meta.url), 'utf8')) as Unseen[];
// The three that are missing here are not read: names and values in cards, leaders of dots without headings, and a font that gives "-" and "<" no name.
const FLOOR: Record<string, number> = { '01_velmora_wellness_full': 51, '02_omnitest_summary_page': 28, '03_corvina_metro_thyroid_diabetes': 6, '04_sagarika_final_status': 26, '05_aarunya_department': 20, '07_tilak_trend_columns': 18, '08_havenly_home_unit_in_range': 22, '09_padmaja_colon_blocks': 19, '10_kestrel_two_column': 34, '11_stlumen_hospital_lis': 18, '13_quillora_dense': 53, '14_nirmal_urine_serology': 11, '15_brindavan_report_date_only': 5 };
const rows = (u: Unseen): Row[] => u.rows.map(([page, y, h, ...cells]) => ({ page, y, h, cells: (cells as Cells[]).map(([x, r, s, gap]) => ({ x, r, s, ...(gap ? { gap: true as const } : {}) })) }));
const bare = (s: string) => s.toLowerCase().replace(/[^a-z0-9+]/g, ''), figure = (s: string) => Number(/\d[\d,]*(?:\.\d+)?/.exec(s)?.[0].replace(/,/g, ''));
const alike = (r: { word?: string; n?: number }, printed: string) => (r.word === undefined ? figure(printed) === r.n! / 1e6 && !/[<>]/.test(printed) : /^[<>]/.test(r.word) ? printed.replace(/\s/g, '').includes(r.word) : bare(printed).includes(bare(r.word)));

for (const u of ALL) test(`unseen: ${u.name}`, () => {
  const l = readLab(rows(u), '2026-12-23'), floor = FLOOR[u.name]; if (!l || typeof l === 'string') { assert.equal(floor, undefined, `${l}`); return; }
  for (const r of l.rows) assert.ok(u.truth.some(([name, result, , urine]) => named(name, !!urine)?.id === r.test && alike(r, result)), `not on the paper: ${JSON.stringify(r)}`);
  assert.equal(l.day, u.day); assert.ok(l.rows.length >= (floor ?? Infinity), `${l.rows.length} read`);
  const said = l.lost.map(bare), silent = u.truth.filter(([name, , , urine]) => { const id = named(name, !!urine)?.id; return !(id && l.rows.some((r) => r.test === id)) && !said.some((s) => s.startsWith(bare(name).slice(0, 8))); });
  assert.deepEqual(silent.map(([name]) => name), []);
});
