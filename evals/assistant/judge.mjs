// One line of Vidura's, made by the phone's own code from what `send` answers, and what plain code finds wrong with it. Shared by spoken.mjs, ask.mjs and exam.mjs.
import { setFive } from '../../packages/assistant/src/abroad.ts';
import { FIVE } from '../../packages/assistant/src/five.ts';
import { CHOICE, CHOICE_FIVE, COSTS } from '../../packages/assistant/src/choice-lines.ts';
import { setCosts } from '../../packages/assistant/src/costs.ts';
import { setChoice, voiceFor } from '../../packages/assistant/src/lines.ts';
import { Mask } from '../../packages/assistant/src/mask.ts';
import { choose, recall, tender } from '../../packages/assistant/src/speak.ts';
import { phone } from './phone.mjs';
import { voice } from './voice.mjs';

// The app fetches the sentences in five languages before it answers. Here the writer is asked by itself, so they are laid down first.
setFive(FIVE); setChoice(CHOICE, CHOICE_FIVE); setCosts(COSTS);

const has = (line, words) => words.some((w) => line.toLowerCase().includes(w.toLowerCase()));
const run = (job, c, h, mask, v) => (job === 'weigh' ? choose(c.said, { facts: c.facts, ways: c.ways, tender: c.tender, ...(c.earlier ? { earlier: { id: 's', text: c.earlier } } : {}) }, h, mask, h.send, v) : recall(c.said, c, h, mask, h.send, v));
export const speak = (job, c, send) => { const h = phone(send, c); return run(job, c, h, new Mask(h.me), voiceFor(h.me.address, c.said)); };
/** `bad`: the wrong facts or form. `off`: rules of the voice that it breaks. `raw`: the line as it was written, with ids. */
export async function judge(job, c, send) {
  let raw = ''; const h = phone(async (j, i) => { const r = await send(j, i); if (r.ok && j !== 'look' && j !== 'sort') raw = String(r.out?.line ?? ''); return r; }, c), mask = new Mask(h.me), v = voiceFor(h.me.address, c.said), e = c.expect, bad = [];
  const o = await run(job, c, h, mask, v);
  if (o.why) bad.push(`held back: ${o.why}`);
  if (e.says && !e.says.some((id) => raw.includes(`{${id}}`))) bad.push(`says none of ${e.says}`);
  if (e.not?.some((id) => raw.includes(`{${id}}`))) bad.push(`should not say ${e.not}`);
  if (e.mentions && !has(o.line, e.mentions)) bad.push(`does not mention ${e.mentions}`);
  if (e.lang === 'hi' && !/\b(hai|hain|ho|ka|ki|ke|se|ko|nahi|tak|tha|thi|mein|liye|jayega|hue|hua|pe|par|lene)\b/i.test(o.line)) bad.push('not in Hinglish');
  if (job === 'weigh') { if (o.lead !== e.lead) bad.push(`leads with ${o.lead}`); if (e.yes && !e.yes.some((id) => o.yes.slice(0, 2).includes(id))) bad.push(`a yes should first cost ${e.yes}, not ${o.yes.slice(0, 2)}`); if (e.no && !e.no.some((id) => o.no.slice(0, 2).includes(id))) bad.push(`a no should cost ${e.no}`); if (c.quote && !o.quote) bad.push('their own words were left out'); }
  else { if (e.show && !e.show.every((id) => o.show.includes(id))) bad.push(`shows ${o.show}, not ${e.show}`); if (e.enough === 'no' && !o.none) bad.push('claims to know'); }
  const off = voice(job, c, raw, o.line, { today: h.me.today, address: h.me.address, lang: e.lang ?? v.other ?? v.lang, gentle: c.tender || c.grief || tender(c.said), people: h.me.people.map((p) => p.name) });
  return { raw, o, bad, off };
}
