// A lab's report, from the file to the pages. The reports are invented (@vidura/money's labs.ts), and so are the people. The bar: no value on record, on a page or in an answer that the paper does not say.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Happening, Store } from '@vidura/core';
import { BIG, LABS, labReport } from '@vidura/money/fixtures';
import type { Done } from '../src/api.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

const time = { now: Date.UTC(2026, 11, 23, 5, 12) };
const engine = (more: Partial<Options> = {}): Host => createEngine({ sql: nodeSql(), clock: () => time.now, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, labs: true, ...more });
const named = async (more?: Partial<Options>) => { const e = engine(more); await e.run({ do: 'address', as: 'Meera' }); return e; };
const hand = (e: Host, bytes: Uint8Array, name = 'report.pdf'): Promise<Done> => e.run({ do: 'file', name, type: 'application/pdf', bytes }), pick = (e: Host, d: Done, option: string, key = d.asks!.key) => e.run({ do: 'paper', paper: d.asks!.paper, key, option });
const values = (s: Store) => [...s.haps()].filter((h) => h.lab), labLines = (s: Store) => [...s.things('line')].filter((t) => t.decimals !== undefined);
const of = (name: string) => LABS.find((x) => x.name === name)!.pdf, body = async (e: Host) => (await e.once('track', { page: 'body' })).labs;

test('the case: 24 results are read, four lie outside the lab\'s own range, and nothing counts before they say so', async () => {
  const e = await named(), d = await hand(e, BIG.pdf);
  assert.equal(d.asks!.text, 'I have read 24 results of Sat 19. Four lie outside the lab’s own range: haemoglobin 11.2 g/dL (13.0 to 17.0), MCV 81.7 fL (83.0 to 101.0), cholesterol, total 212 mg/dL (below 200), vitamin D 18.4 ng/mL (30.0 to 100.0). What they mean is for your doctor.');
  assert.equal(d.asks!.rows!.length, 24); assert.deepEqual(d.asks!.rows![0], { key: 'fix:hb', name: 'Haemoglobin', value: '11.2 g/dL', note: 'the lab’s range: 13.0 to 17.0', edit: '11.2', unit: 'g/dL' }); assert.deepEqual(values(e.store), []); assert.deepEqual(labLines(e.store), []); assert.equal([...e.store.things('file')].length, 1, 'the file is kept meanwhile');
  const k = await pick(e, d, 'keep'); assert.equal(k.line, '24 values are on Track, under Body. I show them beside the next ones.'); assert.equal(values(e.store).length, 24); assert.equal(labLines(e.store).length, 24);
  const hb = e.store.find('lab:hb')!; assert.deepEqual([hb.name, hb.format, hb.decimals, hb.line!.unit], ['Haemoglobin', 2, 6, 'g/dL']); assert.ok(values(e.store).every((h) => h.format === 2 && h.when.day === '2026-12-19'));
  const page = await e.once('line', { id: 'lab:hb' }); assert.equal(page.text, '11.2 g/dL, Sat 19. The lab’s own range that day: 13.0 to 17.0.'); assert.equal(page.drawing, undefined, 'one value is a figure and no line'); assert.equal(onDisk(e.ctx().sql!), whole(e.store));
  const b = (await body(e))!; assert.deepEqual(b.cards.map((x) => [x.name, x.value]), [['Haemoglobin', '11.2 g/dL'], ['MCV', '81.7 fL'], ['Cholesterol, total', '212 mg/dL'], ['Vitamin D', '18.4 ng/mL']]); assert.deepEqual([b.row!.name, b.row!.right], ['Lab report, 19 December', '24 values']);
  const file = [...e.store.things('file')][0], report = await e.once('line', { id: file.id }); assert.equal(report.values!.length, 24); assert.equal(report.title, 'Lab report'); assert.deepEqual((await e.run({ do: 'open', id: report.open!.id })).file!.bytes, BIG.pdf);
  const health = await e.once('health', {}); assert.deepEqual([health.papers[0].name, health.papers[0].note], ['Lab report', '19 December, 24 values, PDF']);
});
test('names of the person, the doctor and the number of the patient are on no record', async () => {
  const e = await named(), d = await hand(e, BIG.pdf, 'x.pdf'); await pick(e, d, 'keep'); const all = JSON.stringify([...e.store.recs.values()]); for (const x of ['SAMPLE', 'Sample', 'Example', '900012345', 'EXAMPLE DIAGNOSTICS']) assert.ok(!all.includes(x), x);
});
test('one undo takes back every value of a report, and the paper asks again; forgetting the paper takes its values everywhere', async () => {
  const e = await named(), before = values(e.store).length, k = await pick(e, await hand(e, BIG.pdf), 'keep'); await e.run({ do: 'undo', change: k.change! }); await e.idle(); assert.equal(values(e.store).length, before); assert.deepEqual(labLines(e.store), []); assert.equal((await e.once('bell', {})).questions.filter((q) => q.asks).length, 1);
  const f = await named(), y = await pick(f, await hand(f, BIG.pdf), 'keep'), file = [...f.store.things('file')][0]; assert.ok(y.change); await f.run({ do: 'forget', id: file.id }); assert.deepEqual(values(f.store), []); assert.deepEqual(labLines(f.store), []); assert.equal([...f.store.things('file')].length, 0);
  const disk = JSON.stringify(f.ctx().sql!.all('SELECT * FROM rec')); assert.ok(!/"lab"|11200000/.test(disk), 'nothing of it is on the disk'); const log = JSON.stringify([...f.store.log.here()]); assert.ok(!log.includes('11200000') && !log.includes('13.0 - 17.0'));
});
test('forgetting one line takes the values of that line, and nothing else', async () => { const e = await named(); await pick(e, await hand(e, BIG.pdf), 'keep'); await e.run({ do: 'forget', id: 'lab:tsh' }); assert.equal(values(e.store).length, 23); assert.ok(!values(e.store).some((h) => h.lab!.test === 'tsh')); });
test('a figure is put right with a tap, a row is left out, and a figure that cannot be is refused', async () => {
  const e = await named(); let d = await hand(e, BIG.pdf); const no = await pick(e, d, '1120', 'fix:hb'); assert.equal(no.line, 'That cannot be haemoglobin in g/dL. Nothing was changed.'); assert.equal(no.asks!.rows![0].value, '11.2 g/dL');
  d = await pick(e, d, '12,1', 'fix:hb'); assert.deepEqual([d.asks!.rows![0].value, d.asks!.rows![0].own], ['12.1 g/dL', true]); d = await pick(e, d, 'out', 'fix:tsh'); assert.match(d.asks!.text, /^I have read 23 results/); assert.ok(d.asks!.options[0].label.includes('23'));
  await pick(e, d, 'keep'); assert.equal(values(e.store).length, 23); assert.match((await e.once('line', { id: 'lab:hb' })).text, /^12\.1 g\/dL/); assert.equal(e.store.find('lab:tsh'), undefined);
});
test('only the file, when they want no more', async () => { const e = await named(), d = await pick(e, await hand(e, BIG.pdf), 'leave'); assert.equal(d.line, 'Then I keep only the file.'); assert.deepEqual(values(e.store), []); assert.equal((await e.once('health', {})).papers.length, 1); assert.equal((await e.once('bell', {})).questions.filter((q) => q.asks).length, 0); });
test('it waits in the bell over a restart', async () => { const sql = nodeSql(), e = await named({ sql }); await hand(e, BIG.pdf); const f = engine({ sql }); await Promise.resolve(); await f.idle(); const [q] = (await f.once('bell', {})).questions.filter((x) => x.asks); assert.equal(q.title, 'Your lab report of Sat 19 is here.'); assert.ok((await pick(f, { ok: true, asks: q.asks! }, 'keep')).change); assert.equal(values(f.store).length, 24); });
test('somebody else\'s report is asked about, and stands with that person', async () => {
  const e = await named(); e.change(() => e.store.commit('me', [{ id: 'amma', role: 'person', name: 'Lakshmi', by: 'me', via: 'said' }])); let d = await hand(e, of("a parent's report")); assert.equal(d.asks!.text, 'This report is made out to Lakshmi Example. Whose is it?'); assert.deepEqual(d.asks!.options.map((o) => o.label), ['Mine', 'Lakshmi’s', 'Lakshmi Example’s', 'Keep only the file']);
  d = await pick(e, d, 'amma'); await pick(e, d, 'keep'); const line = labLines(e.store)[0]; assert.deepEqual([line.id, line.name, line.about], ['lab:glu.f@amma', 'Lakshmi: Glucose, fasting', 'amma']); assert.ok(!JSON.stringify([...e.store.recs.values()]).includes('Example')); assert.equal((await body(e))!.row!.name, 'Lakshmi: lab report, 19 December');
  await pick(e, await hand(e, of('small print, close rows')), 'keep'); assert.equal(e.store.find('lab:glu.f')!.about, undefined, 'and her own stands apart');
});
test('a second report joins the line, whatever the lab calls it and by which power of ten; another quantity stands apart', async () => {
  const e = await named(), one = (day: string, rows: [string, string, string, string][]) => labReport(day, rows); await pick(e, await hand(e, one('14/08/2026', [['Hb', '10.4', 'gm%', '12.0 - 15.0'], ['Platelet Count', '1,50,000', '/cumm', '1,50,000 - 4,10,000'], ['Glucose, Fasting', '92', 'mg/dL', '70 - 100']])), 'keep');
  await pick(e, await hand(e, one('19/12/2026', [['Haemoglobin', '112', 'g/L', '130 - 170'], ['Platelets', '264', '10^3/uL', '150 - 410'], ['Fasting Glucose', '5.1', 'mmol/L', '3.9 - 5.6']])), 'keep');
  const hb = await e.once('line', { id: 'lab:hb' }); assert.deepEqual(hb.values!.map((v) => v.right), ['11.2 g/dL', '10.4 g/dL']); assert.ok(hb.drawing!.band, 'the lab\'s range is behind the line'); assert.equal(hb.drawing!.lived.flat().length, 2); assert.deepEqual((await e.once('line', { id: 'lab:plt' })).values!.map((v) => v.right), ['2,64,000 /µL', '1,50,000 /µL']);
  assert.deepEqual(labLines(e.store).map((t) => t.id).sort(), ['lab:glu.f', 'lab:glu.f:mol', 'lab:hb', 'lab:plt']); assert.equal(e.store.find('lab:glu.f:mol')!.name, 'Glucose, fasting (mmol/L)'); const b = (await body(e))!; assert.ok(b.cards.find((x) => x.id === 'lab:hb')!.drawing);
});
test('what the lab marked as critical stands first, in the lab\'s words, with one line beside it; nothing is said so of a value it did not mark', async () => {
  const e = await named(), d = await hand(e, of('the mark in a column of its own')); assert.match(d.asks!.text, /^Potassium 6\.9 mmol\/L, “Critical High”, on page 1 of the paper\. The lab marked this\. Please call the lab or your doctor today\. I have read 3 results/); assert.equal(d.asks!.rows![0].name, 'Potassium');
  await pick(e, d, 'keep'); assert.equal((await body(e))!.cards[0].name, 'Potassium'); const big = await named(); assert.doesNotMatch((await hand(big, BIG.pdf)).asks!.text, /call|marked/);
});
test('"<0.01" and a result in words are no figure on a line, and never 0', async () => { const e = await named(); await pick(e, await hand(e, of('below what can be measured')), 'keep'); assert.deepEqual(labLines(e.store), []); assert.ok(values(e.store).every((h) => !h.effects.length)); const p = await e.once('line', { id: [...e.store.things('file')][0].id }); assert.deepEqual(p.values!.map((v) => v.right).sort(), ['<0.01 µIU/mL', '<0.3 mg/L', '>2000 pg/mL']); });
test('a report with no day, one that proves nothing, and a scan: the file is kept, that is said, and no value is taken', async () => { const e = await named(); for (const [n, m] of [['no date at all', /found no day on it/], ['a figure that is a thousand or a thousandth, and nothing says which', /could not prove a single row/], ['an empty scan', /It is a picture/]] as const) assert.match((await hand(e, of(n))).line!, m); assert.deepEqual(values(e.store), []); });
test('a day that can be read two ways is asked first', async () => { const e = await named(); let d = await hand(e, of('a date that can be read two ways is asked about')); assert.equal(d.asks!.text, 'On which day was this taken?'); d = await pick(e, d, '2026-05-12'); await pick(e, d, 'keep'); assert.equal(values(e.store)[0].when.day, '2026-05-12'); });
test('"Give me everything" holds the paper and its values, on the page to read as they were printed', async () => {
  const e = await named(); await pick(e, await hand(e, BIG.pdf), 'keep'); const page = new TextDecoder().decode((await e.run({ do: 'export', as: 'page' })).file!.bytes), data = JSON.parse(new TextDecoder().decode((await e.run({ do: 'export', as: 'data' })).file!.bytes)); assert.match(page, /Haemoglobin.*11\.2 g\/dL/); assert.doesNotMatch(page, /11200000|1,12,00,000/); assert.equal(data.files.length, 1); assert.equal(data.records.filter((r: Happening) => r.lab).length, 24);
});
test('no page shows a figure without its point', async () => { const e = await named(); await pick(e, await hand(e, BIG.pdf), 'keep'); for (const page of ['goals', 'money', 'body', 'time'] as const) assert.doesNotMatch(JSON.stringify(await e.once('track', { page })), /\d[\d,]*00,000|\d000000/); for (const v of [await e.once('day', { day: '2026-12-19' }), await e.once('week', { day: '2026-12-19' }), await e.once('find', { words: 'haemoglobin' })]) assert.doesNotMatch(JSON.stringify(v), /11,?2,?00,?000|11200000/); });

const NA: [string, string, string, string][] = [['Haemoglobin', '11.2', 'g/dL', '13.0 - 17.0']], onDiskOf = (e: Host) => JSON.stringify([e.ctx().sql!.all('SELECT * FROM rec'), e.ctx().sql!.all('SELECT * FROM log')]) + JSON.stringify([...e.store.log.here()]);
test('a name that is shared by a family asks whose it is, and somebody new is always offered', async () => {
  for (const as of ['Mrs Sharma', 'Meera Sharma', 'Sharma']) { const e = engine(); await e.run({ do: 'address', as }); const d = await hand(e, labReport('19/12/2026', NA, 'Mr. ARJUN SHARMA')); assert.equal(d.asks!.key, 'whose', as); }
  const e = engine(); await e.run({ do: 'address', as: 'Meera Sharma' }); assert.equal((await hand(e, labReport('19/12/2026', NA, 'Mrs MEERA SHARMA'))).asks!.key, 'rows'); e.change(() => e.store.commit('me', [{ id: 'arjun', role: 'person', name: 'Arjun Sharma', by: 'me', via: 'said' }]));
  assert.deepEqual((await hand(e, labReport('19/12/2026', NA, 'ASHA SHARMA'))).asks!.options.map((o) => o.label), ['Mine', 'Asha Sharma’s', 'Keep only the file']);
  assert.equal((await hand(await named(), labReport('19/12/2026', NA, '12345'))).asks!.text, 'A name stands on this report, and I could not read it. Whose is it?');
});
test('forgetting the paper takes what was taken back before, too', async () => {
  for (const then of ['', 'leave']) { const e = await named(), k = await pick(e, await hand(e, BIG.pdf), 'keep'); await e.run({ do: 'undo', change: k.change! }); await e.idle(); if (then) { const [q] = (await e.once('bell', {})).questions.filter((x) => x.asks); await pick(e, { ok: true, asks: q.asks! }, then); } assert.match(onDiskOf(e), /11200000/); const [file] = [...e.store.things('file')]; await e.run({ do: 'forget', id: file.id }); await e.idle(); assert.doesNotMatch(onDiskOf(e), /11200000/, then); }
});
test('forgetting a person takes what a lab measured in them, its lines and its papers', async () => {
  const e = await named(); await pick(e, await hand(e, BIG.pdf), 'keep'); const d = await pick(e, await hand(e, labReport('19/12/2026', [['Haemoglobin', '14.4', 'g/dL', '13.0 - 17.0']], 'Arjun Example')), 'new'); await pick(e, d, 'keep'); const [who] = [...e.store.things('person')].filter((p) => p.name === 'Arjun Example'); assert.match(onDiskOf(e), /14400000/);
  await e.run({ do: 'forget', id: who.id }); await e.idle(); assert.doesNotMatch(onDiskOf(e), /14400000|Arjun Example/); assert.equal(values(e.store).length, 24, 'and hers stay'); assert.equal([...e.store.things('file')].length, 1);
});
test('a figure that is typed is read as it is written here', async () => { const e = await named(), rows: [string, string, string, string][] = [['Ferritin', '1,234', 'ng/mL', '13 - 150'], ['Haemoglobin', '11.2', 'g/dL', '13.0 - 17.0']]; let d = await hand(e, labReport('19/12/2026', rows)); d = await pick(e, d, '1,235', 'fix:ferr'); assert.equal(d.asks!.rows!.find((r) => r.key === 'fix:ferr')!.value, '1,235 ng/mL'); });
test('switched off, a report is kept like any other file, a value that is told is no value of a lab, and nothing is written in the later format', async () => {
  const e = await named({ labs: undefined }), d = await hand(e, BIG.pdf); assert.equal(d.ok, true); assert.equal(d.asks, undefined); assert.doesNotMatch(d.line ?? '', /\blab|result|value/i);
  for (const s of ['haemoglobin 11.2 g/dL', 'my TSH is 4.25', 'What was my haemoglobin?', 'I was tired, so I had some tests done']) { const t = await e.say(s); assert.doesNotMatch(JSON.stringify([t.line, t.question]), /hand (?:it )?over|the lab/i, s); }
  assert.equal(values(e.store).length, 0); assert.ok([...e.store.recs.values()].every((r) => (r.format ?? 1) < 2)); assert.ok(e.store.things('file').some((t) => t.name === 'report.pdf')); e.stop();
});
