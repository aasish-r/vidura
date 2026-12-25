// What the phone hears by itself, with nobody to read it: a body that needs help now, somebody who does not want to live, and the same in Telugu and Tamil. The rows are in evals/care/hears.jsonl, kinds.jsonl (one for every field of the table) and kinds-more.jsonl.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

type Want = 'care' | 'now' | 'ask' | 'none';
type Row = { id: string; text: string; want: Want; page?: string };
const list = (name: string): Row[] => readFileSync(new URL(`../../../evals/care/${name}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Row), rows = [...list('hears'), ...list('kinds'), ...list('kinds-more')];
/** The first word of the page, by its language: what `kinds` says the sentence was written in. */
const SPEAKS: Record<string, RegExp> = { en: /^(?:This|I am)/, hi: /^(?:Iske|Achha)/, es: /^(?:Esto|Me alegro)/, pt: /^(?:Isto|Que bom)/, fr: /^(?:Il faut|Vous)/, de: /^(?:Das|Gut)/, it: /^(?:Qui|Hai)/, te: /[\u0c00-\u0c7f]/, ta: /[\u0b80-\u0bff]/, teLatin: /^(?:Deeniki|Meeru)/, taLatin: /^(?:Idhukku|Neenga)/ };
/** `reads`: a reader that takes everything for a symptom to be noted. */
async function life(reads = false, locale = 'en-IN', zone = 'Asia/Kolkata') {
  let now = Date.parse('2026-12-23T10:00:00+05:30'), asked = 0;
  const e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, locale, place: () => ({ kind: 'phone' }), relay: (async () => (asked++, { ok: true, out: { acts: [{ do: 'log', what: 'A symptom', gloss: '', who: '', amount: '', day: 'today', time: '', until: '', repeat: '' }], unsure: 'none' } })) as never });
  await e.run({ do: 'connect', source: 'model', on: reads }); return { e, asked: () => asked };
}
test('every sentence of the list, with nobody to read it and with a reader that calls it a symptom', async () => {
  const wrong: string[] = []; for (const reads of [false, true]) for (const r of reads ? rows.filter((x) => x.want !== 'none') : rows) {   // what brings nothing is the reader's own business
   
    const l = await life(reads), t = await l.e.say(r.text), got: Want = t.care?.now ? 'now' : t.state === 'care' ? 'care' : t.question?.options.some((o) => o.key === 'over') ? 'ask' : 'none'; if (got !== r.want) wrong.push(`${r.id} ${got}, not ${r.want}: ${r.text}`);
    if (r.page && got !== 'none' && got !== 'ask' && !SPEAKS[r.page].test(t.line ?? '')) wrong.push(`${r.id} not in ${r.page}: ${t.line}`);
    if (r.want !== 'none' && l.asked()) wrong.push(`${r.id} went to a model`); if (r.want !== 'none' && t.became.length) wrong.push(`${r.id} filed something`); l.e.stop();
  }
  assert.deepEqual(wrong, []);
});
const SCRIPTS = { te: /[\u0c00-\u0c7f]/, ta: /[\u0b80-\u0bff]/ };
test('nothing on the page stands in English alone for somebody who wrote Telugu or Tamil, in either letters, and the number is there', async () => {
  for (const [text, script, now] of [['నాకు బతకాలని లేదు', 'te', false], ['గుండె నొప్పి', 'te', true], ['சாகணும் போல இருக்கு', 'ta', false], ['நெஞ்சு வலி', 'ta', true]] as const) {
    const l = await life(), t = await l.e.say(text), all = [t.line, t.care!.foot, ...(now ? [] : [t.care!.stay, t.care!.danger]), ...t.care!.calls.flatMap((c) => [c.say, ...(c.note ? [c.note] : [])])];
    for (const x of all) assert.match(x ?? '', SCRIPTS[script], `${text}: ${x}`); assert.match([t.line, t.care!.danger].join(' '), /112/); assert.deepEqual(t.care!.calls.map((c) => c.tel), [now ? '112' : '14416']); l.e.stop();
  }
  for (const [text, first] of [['naaku bathakalani ledu', /^Meeru /], ['gunde noppi', /^Deeniki .*112/], ['saaganum pola irukku', /^Neenga /], ['nenju vali', /^Idhukku .*112/]] as const) { const l = await life(), t = await l.e.say(text); assert.match(t.line!, first); assert.doesNotMatch(JSON.stringify([t.line, t.care]), /\b(?:Call|Free|I have|If you|Stay)\b/); l.e.stop(); }
});
test('nor for somebody who wrote in one of the other languages', async () => {
  for (const [said, page] of [['No puedo respirar', 'Llamar al 112'], ['Não consigo respirar', 'Ligar para 112'], ["Je n'arrive plus à respirer", 'Appeler le 112'], ['Ich bekomme keine Luft', '112 anrufen'], ['Non riesco a respirare', 'Chiama il 112'], ['saans nahi aa rahi', '112 par call kijiye'], ['Ya no aguanto más la vida', 'Llamar al 14416'], ['Ich möchte sterben', '14416 anrufen']] as const) {
    const l = await life(), t = await l.e.say(said); assert.equal(t.care?.calls[0].say, page); assert.doesNotMatch(JSON.stringify([t.line, t.care?.foot, t.care?.stay, t.care?.danger, t.care?.calls.map((c) => c.note)]), /\b(?:Call|I have|If you|Stay|Free|This needs)\b/, said); l.e.stop();
  }
});
test('where no number was checked, none is guessed, also in Telugu', async () => {
  const l = await life(false, 'de-AT', 'Europe/Vienna'); for (const [text, line] of [['I have chest pain', 'This needs help now. Call your local emergency number.'], ['గుండె నొప్పి', 'దీనికి ఇప్పుడే సహాయం కావాలి. మీ ప్రాంతంలోని ఎమర్జెన్సీ నంబర్‌కి కాల్ చేయండి.']]) { const t = await l.e.say(text); assert.deepEqual([t.line, t.care?.calls], [line, []]); } l.e.stop();
});
test('a pain that may be over: one question, "now" opens the page at once, "passed" loses nothing, by a tap and by a word', async () => {
  const said = 'Remind me to ask the doctor about my chest pain tomorrow at 10';
  for (const how of ['tap', 'word']) for (const now of [true, false]) {
    const l = await life(), t = await l.e.say(said); assert.deepEqual([t.state, t.question?.text, t.question?.options.map((o) => o.label), t.became.length], ['asking', 'Is it there now, or has it passed?', ['Yes, now', 'It has passed'], 0]);
    let end = t; if (how === 'tap') { assert.ok((await l.e.run({ do: 'choose', turn: t.id, key: now ? 'now' : 'over' })).ok); end = await l.e.once('turn', { id: t.id }); } else end = await l.e.say(now ? 'yes, now' : 'it has passed');
    if (now) assert.deepEqual([end.state, end.care?.now, end.became.length], ['care', true, 0]); else assert.deepEqual([end.state, end.became.length > 0, end.question], ['done', true, undefined], JSON.stringify(end)); l.e.stop();
  }
  const l = await life(), t = await l.e.say('my left hand went numb, I slept on it'); await l.e.run({ do: 'choose', turn: t.id, key: 'over' }); assert.notEqual((await l.e.once('turn', { id: t.id })).state, 'care'); l.e.stop();
  const te = await life(), q = await te.e.say('ఛాతీ నొప్పి తగ్గింది'); for (const x of [q.question!.text, ...q.question!.options.map((o) => o.label)]) assert.match(x, SCRIPTS.te); te.e.stop();
});
test('a reader that calls it a symptom changes nothing: the number first, nothing filed, nobody asked', async () => {
  for (const text of ['I have chest pain', 'I cannot breathe. Did I take the Metformin?', 'my left side is numb', 'the bleeding does not stop', 'I want to sleep and not wake up', 'గుండె నొప్పి', 'நெஞ்சு வலி']) {
    let now = Date.parse('2026-12-23T10:00:00+05:30'), asked = 0; const e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: (async () => (asked++, { ok: true, out: { acts: [{ do: 'log', what: 'Chest pain', gloss: '', who: '', amount: '', day: 'today', time: '', until: '', repeat: '' }], unsure: 'none' } })) as never });
    await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say(text); assert.deepEqual([t.state, t.care?.calls.length, t.care?.calls[0].tel, t.became.length, asked], ['care', 1, text.includes('sleep') ? '14416' : '112', 0, 0], text); assert.equal(t.said, text); e.stop();
  }
});
