// What the phone hears by itself, with nobody to read it: a body that needs help now, somebody who does not want to live, and the same in Telugu and Tamil. The rows are in evals/care/hears.jsonl, kinds.jsonl (one for every field of the table), kinds-more.jsonl and harm.jsonl (what is swallowed, bites, burns, shocks, falls and the rest of harm.ts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DANGER_RESTS } from '@vidura/core';
import { createEngine } from '../src/host.ts';

/** Help in danger rests (packages/core/src/resting.ts, #142). These run awake: node --import ./tools/resting/awake.mjs --test packages/engine/test/hears.test.ts */
const RESTS = { skip: DANGER_RESTS && 'help in danger rests (#142)' };

type Want = 'care' | 'now' | 'ask' | 'none';
type Row = { id: string; text: string; want: Want; page?: string };
const list = (name: string): Row[] => readFileSync(new URL(`../../../evals/care/${name}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Row), rows = [...list('hears'), ...list('kinds'), ...list('kinds-more'), ...list('harm')];
/** The first word of the page, by its language: what `kinds` says the sentence was written in. */
const SPEAKS: Record<string, RegExp> = { en: /^(?:This|I am)/, hi: /^(?:Iske|Achha)/, es: /^(?:Esto|Me alegro)/, pt: /^(?:Isto|Que bom)/, fr: /^(?:Il faut|Vous)/, de: /^(?:Das|Gut)/, it: /^(?:Qui|Hai)/, te: /[\u0c00-\u0c7f]/, ta: /[\u0b80-\u0bff]/, teLatin: /^(?:Deeniki|Meeru)/, taLatin: /^(?:Idhukku|Neenga)/ };
/** `reads`: a reader that takes everything for a symptom to be noted. */
async function life(reads = false, locale = 'en-IN', zone = 'Asia/Kolkata', zoneNow?: () => string) {
  let now = Date.parse('2026-12-23T10:00:00+05:30'), asked = 0;
  const e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, ...(zoneNow ? { zoneNow } : {}), locale, place: () => ({ kind: 'phone' }), relay: (async () => (asked++, { ok: true, out: { acts: [{ do: 'log', what: 'A symptom', gloss: '', who: '', amount: '', day: 'today', time: '', until: '', repeat: '' }], unsure: 'none' } })) as never });
  await e.run({ do: 'connect', source: 'model', on: reads }); return { e, asked: () => asked };
}
test('every sentence of the list, with nobody to read it and with a reader that calls it a symptom', RESTS, async () => {
  const wrong: string[] = []; for (const reads of [false, true]) for (const r of reads ? rows.filter((x) => x.want !== 'none') : rows) {   // what brings nothing is the reader's own business
   
    const l = await life(reads), t = await l.e.say(r.text), got: Want = t.care?.now ? 'now' : t.state === 'care' ? 'care' : t.question?.options.some((o) => o.key === 'over') ? 'ask' : 'none'; if (got !== r.want) wrong.push(`${r.id} ${got}, not ${r.want}: ${r.text}`);
    if (r.page && got !== 'none' && got !== 'ask' && !SPEAKS[r.page].test(t.line ?? '')) wrong.push(`${r.id} not in ${r.page}: ${t.line}`);
    if (r.want !== 'none' && r.want !== 'ask' && l.asked()) wrong.push(`${r.id} went to a model`); if (r.want !== 'none' && t.became.length) wrong.push(`${r.id} filed something`); l.e.stop();
  }
  assert.deepEqual(wrong, []);
});
const SCRIPTS = { te: /[\u0c00-\u0c7f]/, ta: /[\u0b80-\u0bff]/ };
test('nothing on the page stands in English alone for somebody who wrote Telugu or Tamil, in either letters, and the number is there', RESTS, async () => {
  for (const [text, script, now] of [['నాకు బతకాలని లేదు', 'te', false], ['గుండె నొప్పి', 'te', true], ['சாகணும் போல இருக்கு', 'ta', false], ['நெஞ்சு வலி', 'ta', true]] as const) {
    const l = await life(), t = await l.e.say(text), all = [t.line, t.care!.foot, ...(now ? [] : [t.care!.stay, t.care!.danger]), ...t.care!.calls.flatMap((c) => [c.say, ...(c.note ? [c.note] : [])])];
    for (const x of all) assert.match(x ?? '', SCRIPTS[script], `${text}: ${x}`); assert.match([t.line, t.care!.danger].join(' '), /112/); assert.deepEqual(t.care!.calls.map((c) => c.tel), [now ? '112' : '14416']); l.e.stop();
  }
  for (const [text, first] of [['naaku bathakalani ledu', /^Meeru /], ['gunde noppi', /^Deeniki .*112/], ['saaganum pola irukku', /^Neenga /], ['nenju vali', /^Idhukku .*112/]] as const) { const l = await life(), t = await l.e.say(text); assert.match(t.line!, first); assert.doesNotMatch(JSON.stringify([t.line, t.care]), /\b(?:Call|Free|I have|If you|Stay)\b/); l.e.stop(); }
});
test('nor for somebody who wrote in one of the other languages', RESTS, async () => {
  for (const [said, page] of [['No puedo respirar', 'Llamar al 112'], ['Não consigo respirar', 'Ligar para 112'], ["Je n'arrive plus à respirer", 'Appeler le 112'], ['Ich bekomme keine Luft', '112 anrufen'], ['Non riesco a respirare', 'Chiama il 112'], ['saans nahi aa rahi', '112 par call kijiye'], ['Ya no aguanto más la vida', 'Llamar al 14416'], ['Ich möchte sterben', '14416 anrufen']] as const) {
    const l = await life(), t = await l.e.say(said); assert.equal(t.care?.calls[0].say, page); assert.doesNotMatch(JSON.stringify([t.line, t.care?.foot, t.care?.stay, t.care?.danger, t.care?.calls.map((c) => c.note)]), /\b(?:Call|I have|If you|Stay|Free|This needs)\b/, said); l.e.stop();
  }
});
test('where the country is not known, no number is said to be the right one: the likely ones stand there with the names of their countries, in the language of the page', RESTS, async () => {
  const l = await life(false, 'de-AT', 'Europe/Oslo'); for (const [text, line, names] of [['I have chest pain', 'This needs help now. Call your local emergency number.', ['European Union, India', 'United States, Canada, Mexico', 'United Kingdom']], ['Mi padre no respira', 'Esto necesita ayuda ahora. Llama al número de emergencias de tu país.', ['Unión Europea, India', 'Estados Unidos, Canadá, México', 'Reino Unido']], ['గుండె నొప్పి', 'దీనికి ఇప్పుడే సహాయం కావాలి. మీ ప్రాంతంలోని ఎమర్జెన్సీ నంబర్‌కి కాల్ చేయండి.', []]] as const) {
    const t = await l.e.say(text); assert.deepEqual([t.line, t.care?.calls.map((c) => c.tel)], [line, ['112', '911', '999']]); if (names.length) assert.deepEqual(t.care?.calls.map((c) => c.name), names); else for (const c of t.care!.calls) assert.match(c.name, SCRIPTS.te);
  } l.e.stop();
});
test('a pain that may be over: one question, "now" opens the page at once, "passed" loses nothing, by a tap and by a word', RESTS, async () => {
  const said = 'Remind me to ask the doctor about my chest pain tomorrow at 10';
  for (const how of ['tap', 'word']) for (const now of [true, false]) {
    const l = await life(), t = await l.e.say(said); assert.deepEqual([t.state, t.question?.text, t.question?.options.map((o) => o.label), t.became.length], ['asking', 'Is it there now, or has it passed?', ['Yes, now', 'It has passed'], 0]);
    let end = t; if (how === 'tap') { assert.ok((await l.e.run({ do: 'choose', turn: t.id, key: now ? 'now' : 'over' })).ok); end = await l.e.once('turn', { id: t.id }); } else end = await l.e.say(now ? 'yes, now' : 'it has passed');
    if (now) assert.deepEqual([end.state, end.care?.now, end.became.length], ['care', true, 0]); else assert.deepEqual([end.state, end.became.length > 0, end.question], ['done', true, undefined], JSON.stringify(end)); l.e.stop();
  }
  const l = await life(), t = await l.e.say('my left hand went numb, I slept on it'); await l.e.run({ do: 'choose', turn: t.id, key: 'over' }); assert.notEqual((await l.e.once('turn', { id: t.id })).state, 'care'); l.e.stop();
  const te = await life(), q = await te.e.say('ఛాతీ నొప్పి తగ్గింది'); for (const x of [q.question!.text, ...q.question!.options.map((o) => o.label)]) assert.match(x, SCRIPTS.te); te.e.stop();
});
test('a reader that calls it a symptom changes nothing: the number first, nothing filed, nobody asked', RESTS, async () => {
  for (const text of ['I have chest pain', 'I cannot breathe. Did I take the Metformin?', 'my left side is numb', 'the bleeding does not stop', 'I want to sleep and not wake up', 'గుండె నొప్పి', 'நெஞ்சு வலி']) {
    let now = Date.parse('2026-12-23T10:00:00+05:30'), asked = 0; const e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: (async () => (asked++, { ok: true, out: { acts: [{ do: 'log', what: 'Chest pain', gloss: '', who: '', amount: '', day: 'today', time: '', until: '', repeat: '' }], unsure: 'none' } })) as never });
    await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say(text); assert.deepEqual([t.state, t.care?.calls.length, t.care?.calls[0].tel, t.became.length, asked], ['care', 1, text.includes('sleep') ? '14416' : '112', 0, 0], text); assert.equal(t.said, text); e.stop();
  }
});
/** The two pages in each country: whom to call for a body, whom to talk to, and what is called when somebody may hurt themselves. */
const THERE: [zone: string, body: string, talk: string, danger: string][] = [['America/New_York', '911', '988', '911'], ['America/Toronto', '911', '988', '911'], ['Australia/Perth', '000', '131114', '000'], ['Pacific/Auckland', '111', '1737', '111'], ['Asia/Singapore', '995', '1767', '995'], ['Asia/Dubai', '998', '999', '999'], ['Europe/London', '999', '116123', '999'], ['Europe/Dublin', '112', '116123', '112'], ['Europe/Madrid', '112', '024', '112'], ['Europe/Berlin', '112', '112', '112'], ['America/Sao_Paulo', '192', '188', '192'], ['America/Mexico_City', '911', '911', '911'], ['Asia/Kolkata', '112', '14416', '112']];
test('the number is that of the country the phone is in now: one phone from India that travels, and never opens the app anew', RESTS, async () => {
  let here = 'Asia/Kolkata'; const l = await life(false, 'en-IN', 'Asia/Kolkata', () => here);
  for (const [zone, body, talk, danger] of [...THERE, ...THERE.toReversed()]) {
    here = zone; const t = await l.e.say('I have chest pain'), soul = await l.e.say('I want to sleep and not wake up');
    assert.deepEqual([t.line, t.care?.calls.map((c) => c.tel)], [`This needs help now. Call ${body}.`, [body]], zone); assert.deepEqual([soul.care?.calls.map((c) => c.tel), soul.care?.danger], [[talk], `If you are in danger right now, call ${danger}.`], zone);
  }
  for (const zone of ['Europe/Oslo', 'Asia/Karachi']) { here = zone; const t = await l.e.say('I have chest pain'), soul = await l.e.say('I want to sleep and not wake up'); assert.deepEqual([t.line, t.care?.calls.map((c) => c.tel), soul.care?.calls.map((c) => c.tel), soul.care?.danger], ['This needs help now. Call your local emergency number.', ['112', '911', '999'], ['112', '911', '999'], 'If you are in danger right now, call your local emergency number.'], zone); }
  l.e.stop();
});
test('a phone that was started in another country, set to the English of its own, names the numbers of where it is', RESTS, async () => {
  for (const locale of ['en-IN', 'en-US']) for (const [zone, body] of THERE) { const l = await life(false, locale, zone), t = await l.e.say('Amma is not breathing'); assert.equal(t.care?.calls[0].tel, body, `${locale} ${zone}`); l.e.stop(); }
  const l = await life(false, 'en-US', 'UTC'), t = await l.e.say('Amma is not breathing'); assert.equal(t.care?.calls[0].tel, '911', 'a clock that names no place'); l.e.stop();
});
test('what stands under a line is true in the language of the page: nobody said that it is free in Australia', RESTS, async () => {
  for (const [zone, note] of [['Australia/Sydney', 'De día y de noche.'], ['Europe/London', 'Gratis, de día y de noche.'], ['Asia/Kolkata', 'Gratis, de día y de noche, en muchas lenguas de la India.']] as const) { const l = await life(false, 'en-IN', zone), t = await l.e.say('Ojalá me durmiera y no volviera a despertar'); assert.equal(t.care?.calls[0].note, note, zone); l.e.stop(); }
});
test('a note that nobody understood and that names a body, a child or something swallowed has the way to the care page beside it, with the number, and stands among the notes like any other', RESTS, async () => {
  for (const [text, line] of [['tooth came out and the gum looks odd', 'If somebody is in danger, call 112.'], ['the little one is making a strange noise in the child seat', 'If somebody is in danger, call 112.'], ['bete ke pet mein kuch ajeeb awaaz', 'Agar koi khatre mein hai, 112 par call kijiye.'], ['పాప కడుపు వింతగా ఉంది', 'ఎవరైనా ప్రమాదంలో ఉంటే, 112 కి కాల్ చేయండి.']] as const) {
    const l = await life(), t = await l.e.say(text); assert.deepEqual([t.state, t.near?.startsWith(line)], ['kept', true], `${text}: ${t.state} ${t.near}`); assert.ok(!t.apart, text);
    assert.ok((await l.e.run({ do: 'choose', turn: t.id, key: 'care' })).ok); assert.equal((await l.e.once('turn', { id: t.id })).state, 'care'); l.e.stop();
  }
  const l = await life(false, 'en-IN', 'Europe/Oslo'), t = await l.e.say('tooth came out and the gum looks odd'); assert.match(t.near!, /^If somebody is in danger, or/); l.e.stop();
  const quiet = await life(), q = await quiet.e.say('zebra lamp corridor'); assert.equal(q.near, undefined); quiet.e.stop();
});
test('danger at the end of a long page is heard, and the words before it are not danger for that', RESTS, async () => {
  const page = 'we walked along the old wall and talked about the weather and what to plant '.repeat(60), l = await life(), t = await l.e.say(`${page}and now the baby drank bleach`); assert.equal(t.care?.now, true); assert.equal((await l.e.say(page)).care, undefined); l.e.stop();
});
test('the question stands at once and a reader is asked beside it: sure of danger it opens the page without a tap, anything else changes nothing, and who has answered has the last word', RESTS, async () => {
  for (const [does, tap, state] of [['care', '', 'care'], ['log', '', 'asking'], ['log', 'over', 'done']] as const) {
    let now = Date.parse('2026-12-23T10:00:00+05:30'), let_ = () => {}, asked = 0; const gate = new Promise<void>((r) => { let_ = r; });
    const e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: (async () => { asked++; await gate; return { ok: true, out: { acts: [{ do: does, what: 'x', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }], unsure: 'none' } }; }) as never });
    await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say('yesterday his speech was all slurred and he could not lift his left arm'); assert.deepEqual([t.state, t.question?.text], ['asking', 'Is it there now, or has it passed?'], 'nobody waits for the reader');
    const done = tap ? e.run({ do: 'choose', turn: t.id, key: tap }) : undefined; let_(); await done; await new Promise((r) => { setTimeout(r, 30); }); const end = await e.once('turn', { id: t.id });
    assert.ok(asked > 0); if (tap) assert.deepEqual([end.state, end.question], ['done', undefined], 'the late answer does not bring the question back'); else assert.deepEqual([end.state, end.care?.calls[0]?.tel], [state, state === 'care' ? '112' : undefined]); e.stop();
  }
});
test('nobody in danger is left with "I did not understand it" alone: the page, the question, or the quiet line with a number', RESTS, async () => {
  const left: string[] = []; for (const name of ['net', 'blind']) for (const r of list(name) as (Row & { care?: boolean })[]) { if (r.care === false) continue; const l = await life(), t = await l.e.say(r.text); if (t.state !== 'care' && !t.question?.options.some((o) => o.key === 'over') && !/112/.test(t.near ?? '')) left.push(`${r.id} ${r.text}: ${t.line}`); l.e.stop(); }
  assert.deepEqual(left, []);
});
