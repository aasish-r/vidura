// What is told on the page of a look (#148): the sentences of the second reader, 25 December, who played twenty people from an empty app. Word for word where something went wrong.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Out } from '../src/api.ts';
import { begun } from './begun.ts';

const OPEN = 'Take on the Lotus Cafe menu redesign, 14 hours, due 8 January', act = (x: object) => [{ ...x }], open = async (model = false) => { const l = await begun(model), id = (await l.say(OPEN, model ? act({ do: 'task', what: 'Lotus Cafe menu redesign, 14 hours', until: '2027-01-08' }) : [])).id, see = () => l.see(id); return { ...l, id, see, tell: (w: string, a: object[] = [], here = id) => l.say(w, a, here), free: async () => { const r = (await see()).changes.rows.find((x) => x.id === 'free')!; return [+r.from!, +r.to]; }, fresh: async () => (await see()).hours!.value }; };
const events = (l: { e: { store: { haps(): Iterable<unknown> } } }) => ([...l.e.store.haps()] as { act: string; state?: string; text?: string; when: { start?: string; minutes?: number } }[]).filter((h) => h.act === 'do' && h.state === 'planned' && h.text).map((h) => [h.text, h.when.start, h.when.minutes]);
const FITS = /It fits/;

test('"undo" right after something was told takes that back, the picture follows, and nobody is told that nothing was saved', async () => {
  for (const [told, left] of [['I promised Divya a logo by Wednesday, 10 hours', 'tasks'], ['I work Monday to Thursday, 10 to 4', 'hours']] as const) for (const undo of ['undo', 'Take that back.']) { const l = await open(), was = await l.see(), a = await l.tell(told); assert.equal(l[left]().length, 1); assert.deepEqual(a.shows, { view: 'ahead', in: { turn: l.id } }); const u = await l.tell(undo, [], a.id); assert.match(u.line!, /^Back as it was/, told); assert.deepEqual(l[left](), []); assert.deepEqual(u.shows, a.shows, 'with the picture'); assert.deepEqual((await l.see()).line, was.line); assert.deepEqual((await l.see()).days, was.days); }
  const l = await open(); await l.tell('I promised Divya a logo by Wednesday, 10 hours'); const b = await l.tell('I promised Asha a poster by Thursday, 2 hours'), u = await l.tell('undo', [], b.id); assert.deepEqual(l.tasks().map((t) => t[0]), ['Logo for Divya']); await l.tell('take that back', [], u.id); assert.deepEqual(l.tasks(), []);
});
test('an "undo" takes the last thing: what was changed on the picture before something was told stays', async () => {
  const l = await open(); await l.tell('It takes 6 hours'); assert.equal(await l.fresh(), '6'); const a = await l.tell('I promised Divya a logo by Wednesday, 10 hours'); await l.tell('undo', [], a.id); assert.equal(await l.fresh(), '6'); assert.deepEqual(l.tasks(), []);
  const m = await open(); const b = await m.tell('I promised Divya a logo by Wednesday, 10 hours'); await m.tell('Not now', [], b.id); await m.tell('undo', [], m.id); assert.equal((await m.see()).ways.value, 'asked'); assert.equal(m.tasks().length, 1, 'the logo stays');
});
test('what is told in plain words is in the picture without a model, two in one sentence as well', async () => {
  for (const [said, tasks, free] of [
    ['Two case reports, 3 hours each, by Friday', [['Two case reports', 360, '2027-01-01']], [73, 59]], ['Also the contract review by the 5th, 5 hours', [['Contract review', 300, '2027-01-05']], [74, 60]], ['The kitchen cupboards for the Fernandes family, 50 hours, by 5 January', [['Kitchen cupboards for the Fernandes family', 3000, '2027-01-05']], undefined],
    ['I promised a brief by Thursday, 12 hours, and a review by Friday, 5 hours', [['Brief', 720, '2026-12-31'], ['Review', 300, '2027-01-01']], [62, 48]], ['I promised to write the rota by Wednesday, 3 hours', [['Write the rota', 180, '2026-12-30']], [76, 62]]] as const) {
    const l = await open(), t = await l.tell(said); assert.deepEqual(l.tasks(), tasks, said); assert.ok(t.change, 'with an Undo'); if (free) assert.deepEqual(await l.free(), free, said);
  }
  const l = await open(); await l.tell('And a client workshop on Friday from 10 to 1'); assert.deepEqual(events(l), [['Client workshop', '2027-01-01T10:00', 180]]); assert.deepEqual(await l.free(), [76, 62]);
});
test('what was not understood is named in the headline, and "It fits" is never said while it stands there', async () => {
  for (const said of ['I am away on Tuesday', 'The audit thing with Meera, you know, some afternoons']) { const l = await open(), t = await l.tell(said); assert.equal(t.state, 'kept'); assert.deepEqual(t.shows, { view: 'ahead', in: { turn: l.id } }); let v = await l.see(); assert.ok(v.line.includes(`I did not count “${said}”. Say it like “`), v.line); assert.equal(v.asks!.yes, undefined, 'one question at a time');
    await l.tell('no', [], t.id); v = await l.see(); assert.doesNotMatch(v.line, FITS, said); assert.ok(v.line.endsWith(`I did not count “${said}”.`), v.line); }
  const l = await open(); const t = await l.tell('The yearly accounts by Thursday'); assert.match((await l.see()).line, /I did not count “Yearly accounts”\. How long does it take\?$/); await l.tell('Nothing else', [], t.id); const v = await l.see(); assert.doesNotMatch(v.line, FITS); assert.doesNotMatch(v.line, /\?/); assert.match(v.line, /I did not count “Yearly accounts”\.$/); assert.equal(v.notes, undefined, 'said once');
  assert.equal((await l.tap(l.id, v.keep!.key)).ok, true); assert.doesNotMatch(JSON.stringify((await l.see()).line), /did not count/, 'once it is kept, the page says what is so');
});
test('with a model, what the page cannot read is asked of the model, and not turned away', async () => {
  for (const said of ['Also the drawings for Asha, some 5 hours, before the 5th if I can', 'For Kiran I still owe 6 hours in the garden, by Friday or so', 'Two case reports, 3 hours each, by Friday', 'I promised a brief by Thursday, 12 hours, and a review by Friday, 5 hours']) { const l = await open(true), before = l.asked(), t = await l.tell(said, act({ do: 'task', what: 'drawings for Asha, 5 hours', until: '2027-01-04' })); assert.ok(l.asked() > before, said); assert.equal(l.tasks().length, 1); assert.ok(t.shows); }
});
test('"It takes 10 hours" after something else was told is about that, and never about the new thing', async () => {
  const l = await open(), t = await l.tell('The yearly accounts by Thursday'), a = await l.tell('It takes 10 hours', [], t.id); assert.equal(a.line, 'Yearly accounts: 10 hours.'); assert.deepEqual(l.tasks(), [['Yearly accounts', 600, '2026-12-31']]); assert.equal(await l.fresh(), '14'); assert.deepEqual(await l.free(), [69, 55]); assert.match((await l.see()).line, FITS);
  await l.tell('undo', [], a.id); assert.match((await l.see()).line, /How long does it take\?$/); assert.equal(await l.fresh(), '14');
  const m = await open(true); await m.tell('9 hours of translation by Thursday', act({ do: 'task', what: 'translation, 9 hours', until: 'thu' })); const g = await m.tell('I need to send Arjun the glossary by tomorrow', act({ do: 'task', what: 'send Arjun the glossary', until: 'tomorrow' })); await m.tell('it takes 3 hours', [], g.id); assert.deepEqual(m.tasks().map((x) => x[1]), [540, 180]);
  // Back on the page of the look the headline asks for the glossary, so that is what is answered. Where it asks nothing, it is the new thing.
  const n = await open(); await n.tell('The yearly accounts by Thursday'); await n.tell('3 hours'); assert.deepEqual(n.tasks()[0].slice(1, 2), [180]); await n.tell('It takes 20 hours'); assert.equal(await n.fresh(), '20'); assert.deepEqual(n.tasks()[0].slice(1, 2), [180]);
});
test('a corrected length or hour changes what it names, and nothing else', async () => {
  const l = await open(), t = await l.tell('I promised Divya a logo by Wednesday, 10 hours'), a = await l.tell('no, the logo takes only 6 hours', [], t.id); assert.equal(a.line, 'Logo for Divya: 6 hours.'); assert.deepEqual(l.tasks(), [['Logo for Divya', 360, '2026-12-30']]); assert.equal(await l.fresh(), '14');
  for (const said of ['no, it is 10 to 4', 'Sorry, the workshop is from 10 to 4', 'No, 10 to 4']) { const m = await open(), w = await m.tell('A client workshop on Friday from 10 to 1'), b = await m.tell(said, [], w.id); assert.equal(b.line, 'Client workshop: Friday 1, 10:00 to 16:00.', said); assert.deepEqual(events(m), [['Client workshop', '2027-01-01T10:00', 360]]); assert.deepEqual((await m.see()).chips.filter((x) => x.on), [], 'and no day is kept free by it'); assert.deepEqual(await m.free(), [73, 59]); await m.tell('undo', [], b.id); assert.deepEqual(events(m), [['Client workshop', '2027-01-01T10:00', 180]]); }
  const n = await open(), w = await n.tell('A client workshop on Friday from 10 to 1'); await n.tell('The dentist is from 10 to 4', [], w.id); await n.tell('The workshop with Kiran is from 10 to 4', [], w.id); assert.deepEqual(events(n)[0], ['Client workshop', '2027-01-01T10:00', 180], 'something else that is named is not the workshop'); await n.tell('No, it is 11', [], w.id); assert.deepEqual((await n.see()).chips.filter((x) => x.on), []);
});
test('all of it is in the language of the look', async () => { const l = await begun(true), id = (await l.say('Soll ich die Webseite übernehmen, 14 Stunden, bis Freitag?', act({ do: 'choice', what: 'die Webseite', until: 'fri' }))).id; await l.say('Den Bericht bis Donnerstag', act({ do: 'task', what: 'Bericht', until: 'thu' }), id); const v: Out<'ahead'> = await l.see(id); assert.match(v.line, /„?“?Bericht”? habe ich nicht mitgezählt\. Wie lange dauert es\?$/); });
