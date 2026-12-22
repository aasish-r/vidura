// What plain code can check about the voice of a line, from the lead's marks on the first round. Whether it is kind and clear is still for a person.
import { dayNo } from '../../packages/core/src/index.ts';
import { DATE, dayIn } from '../../packages/assistant/src/moments.ts';

const bare = (line) => line.replace(/["“][^"”]*["”]/g, '');                                                  // their own words may be long, dated and in any language
const ENGLISH = /\b(the|two|three|four|five|six|seven|eight|nine|ten|nights?|days?|weeks?|months?|hours?|minutes|last|and|of|from|yesterday|tomorrow|today|tonight|morning|afternoon|evening|nothing)\b/i;
const EVERYDAY = new Set('the and has had its are was two not out for this that with from would will have been were they their them only last time take same hour late short before after next still there does over into back once account'.split(' '));
const stems = (s) => (s.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}]{3,}/gu) ?? []).filter((w) => !EVERYDAY.has(w)).map((w) => w.slice(0, 5));
/** Is this cost in the line, by its figure or by one of its words? It is loose: it finds a side that was forgotten, and does not prove that a named one is clear. */
const names = (fact, raw, line) => raw.includes(`{${fact.id}}`) || (fact.kind === 'sleep' && /\b(sleep|neend)\b/i.test(line)) || stems(fact.text.replace(/\{\w+\}/g, '')).some((w) => stems(line).includes(w));

/** `raw`: what the model wrote, with ids. `line`: what the person reads. */
export function voice(job, c, raw, line, { today, address, lang, gentle }) {
  const bad = [], own = bare(line), words = line.trim().split(/\s+/).length;
  if (words > 30) bad.push(`${words} words`);
  for (const m of own.matchAll(new RegExp(DATE, 'gi'))) { const d = dayIn(m[0], today); if (d && Math.abs(dayNo(d) - dayNo(today)) < 7) bad.push(`a full date for a near day: ${m[0]}`); }
  if (/\b20\d\d\b/.test(own) && !/\b20\d\d\b/.test(c.said)) bad.push('a year');
  const called = address ? own.split(address).length - 1 : 0; if (called > 1 || (called && gentle)) bad.push('the address');
  if (lang === 'hi') { const w = own.replace(address, '').match(ENGLISH); if (w) bad.push(`English inside Hindi: ${w[0]}`); }
  if (job === 'weigh') {
    if (/^(it fits|ho jayega|that fits|yes\b|no\b)/i.test(line)) bad.push('opens with the verdict and not the thing');
    for (const side of ['yes', 'no']) { const of = c.facts.filter((f) => f.side === side); if (of.length && !of.some((f) => names(f, raw, line))) bad.push(`nothing of what a ${side} costs`); }
  } else {
    if (!/\bnote\b/i.test(c.said) && /^(the |your |an? )?(latest |last )?(record|records|note|entry|entries|search)\b|^you (asked|said)\b|^according\b/i.test(line)) bad.push('opens with where it was found');
    const first = raw.split(/[.?] /).find((s) => /\{[RCM]\d/.test(s)); if (c.expect.says && first && !/^(yes|no|not yet|haan|nahi|abhi nahi)\b/i.test(raw) && !c.expect.says.some((id) => first.includes(`{${id}}`))) bad.push('the answer does not come first');
  }
  return bad;
}
const opening = (line) => line.toLowerCase().replace(/[^\p{L}\p{M}\p{N}₹ ]/gu, '').split(/\s+/).slice(0, 2).join(' ');
/** Over a whole run: two lines that open alike, and one frame worn out. */
export function alike(rows) {
  const by = Map.groupBy(rows, (r) => opening(r.line)), same = [...by].filter(([, v]) => v.length > 1).map(([k, v]) => `${v.map((r) => r.id).join(', ')} all open "${k}"`);
  const frame = rows.filter((r) => /\bfits\b[^.]{0,12}\bif\b/i.test(r.line)); return [...same, ...(frame.length > rows.length / 3 ? [`${frame.length} of ${rows.length} say "fits if"`] : [])];
}
