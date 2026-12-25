// What plain code can check about the voice of a line, from the lead's marks on the first round. Whether it is kind and clear is still for a person.
import { dayNo } from '../../packages/core/src/index.ts';
import { plan } from '../../packages/assistant/src/costs.ts';
import { DATE, dayIn, SPAN, spanIn } from '../../packages/assistant/src/moments.ts';

const bare = (line) => line.replace(/["“][^"”]*["”]/g, '');                                                  // their own words may be long, dated and in any language
const ENGLISH = /\b(the|two|three|four|five|six|seven|eight|nine|ten|nights?|days?|weeks?|months?|hours?|minutes|last|and|of|from|yesterday|tomorrow|today|tonight|morning|afternoon|evening|nothing)\b/i;
/** For Spanish, Portuguese and the rest. Short words that they share with English are left out. */
const ENGLISH_TOO = /\b(the|two|three|four|five|eight|nine|ten|nights?|days?|weeks?|months?|hours?|minutes|and|yesterday|tomorrow|today|tonight|morning|afternoon|evening|nothing|this|with|from|January|February|March|May|June|July|August|October|December|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)\b/i;
const FRAME = /^(without|skipping|leaving|turning|passing|staying|keeping|missing|declining|saying no|not (?:going|doing|taking|buying)|an? no)\b/i;
/** The word that joins a loss to the other way. It is meant to come back, so it is not counted as a worn opening. */
const JOINS = /^(?:otherwise|or else|if not|nahi to|nahin to|warna|varna|si no|senão|se não|sinon|sonst|wenn nicht)[, ]*/i;
const EVERYDAY = new Set('the and has had its are was two not out for this that with from would will have been were they their them only last time take same hour late short before after next still there does over into back once account'.split(' '));
const stems = (s) => (s.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}]{3,}/gu) ?? []).filter((w) => !EVERYDAY.has(w)).map((w) => w.slice(0, 5));
/** Is this cost in the line, by its figure or by one of its words? It is loose: it finds a side that was forgotten, and does not prove that a named one is clear. */
const names = (fact, raw, line) => raw.includes(`{${fact.id}}`) || (fact.kind === 'sleep' && /\b(sleep|neend)\b/i.test(line)) || stems(fact.text.replace(/\{\w+\}/g, '')).some((w) => stems(line).includes(w));

/** `raw`: what the model wrote, with ids. `line`: what the person reads. */
export function voice(job, c, raw, line, { today, address, lang, gentle, people = [] }) {
  const bad = [], own = bare(line), words = line.trim().split(/\s+/).length;
  if (words > 30) bad.push(`${words} words`);
  for (const m of own.replace(new RegExp(SPAN, 'gi'), (x) => (spanIn(x, today) ? '' : x)).matchAll(new RegExp(DATE, 'gi'))) { const d = dayIn(m[0], today); if (d && Math.abs(dayNo(d) - dayNo(today)) < 7) bad.push(`a full date for a near day: ${m[0]}`); }
  // A year belongs with a day that is far back, and with no other.
  const far = JSON.stringify([c.found, c.sums, c.facts]).match(/20\d\d-\d\d-\d\d/g)?.filter((d) => Math.abs(dayNo(d) - dayNo(today)) > 300).map((d) => d.slice(0, 4)) ?? [];
  for (const y of own.match(/\b20\d\d\b/g) ?? []) if (!c.said.includes(y) && !far.includes(y) && !/(?<!\p{L})(?:when|cu[aá]ndo|quando|quand|wann|kab|last time)(?!\p{L})/iu.test(c.said)) bad.push(`a year: ${y}`);
  const twice = own.match(/(?<![\p{L}\p{M}])([\p{L}\p{M}]+)\s+\1(?![\p{L}\p{M}])/iu); if (twice && !/^(kabhi|saath|dheere|alag|roz|bye|ha)$/i.test(twice[1])) bad.push(`a word twice: ${twice[0]}`);
  // A name in small letters beside the same name with a capital is one person who looks like two.
  for (const p of people) { const seen = [...new Set(own.match(new RegExp(`(?<![\\p{L}\\p{M}])${p}(?![\\p{L}\\p{M}])`, 'giu')) ?? [])]; if (seen.length > 1 || (seen[0] && seen[0] !== p)) bad.push(`a name spelled ${seen.join(' and ')}`); }
  const called = address ? own.split(address).length - 1 : 0; if (called > 1 || (called && gentle)) bad.push('the address');
  if (lang === 'hi') { const w = own.replace(address, '').replace(/(?<=\p{L}[aei]) the(?=[,.]| nahi|$)/gu, '').match(ENGLISH); if (w) bad.push(`English inside Hindi: ${w[0]}`); }
  else if (lang && lang !== 'en') { const w = own.match(ENGLISH_TOO); if (w && !new RegExp(`\\b${w[0]}\\b`, 'i').test(c.said)) bad.push(`English inside another language: ${w[0]}`); }
  if (/\b(?:a (?:no|yes) \p{L}+s|saying (?:no|yes) gives? up|skipping means|staying means)(?!\p{L})|(?<!\p{L})(?:un non|um não|un no) \p{L}/iu.test(own)) bad.push('a worn phrase');
  if (c.grief && /\brecords?\b|\bwritten\b|\bthe latest I have\b|\bnoted\b|\bentr(?:y|ies)\b/i.test(own)) bad.push('speaks of records in grief');
  // The one detail that carries the feeling, the rule of theirs that bears on it, or who can tell when the phone cannot.
  if (c.expect.feels && !c.expect.feels.some((w) => line.toLowerCase().includes(w.toLowerCase()))) bad.push(`leaves out ${c.expect.feels.join(' or ')}`);
  if (job === 'weigh') {
    const heard = new Set(stems(c.said)), p = plan(c, c.said, lang === 'hi' ? 'en' : lang), free = !raw || p.form === 'told';      // no model was asked, or they told the clash themselves and get a way out of it
    if (p.form === 'told' && raw && !/\?/.test(line) && !p.losses.some((f) => names(f, raw, line))) bad.push('tells nothing new about a clash they told');
    const second = own.split(/[.?] +/)[1] ?? ''; if (/^(skipping|leaving|taking|turning|missing|keeping|passing) it\b|\bskipping it\b/i.test(second)) bad.push('"it" could be two things');
    if (/^(it fits|ho jayega|that fits|yes\b|no\b)/i.test(line)) bad.push('opens with the verdict and not the thing');
    for (const side of ['yes', 'no']) { const of = side === 'yes' ? p.news : p.losses; if (free || (side === 'no' && (c.grief || c.earlier || (lang !== 'en' && JOINS.test(second))))) continue; if (of.length && !of.some((f) => names(f, raw, line))) bad.push(`nothing of what a ${side} costs`); }
    // The second sentence has a loss or a move in it, or it should not be there. In grief there is nobody to tell what a no would cost.
    const said2 = raw.replace(/["“][^"”]*["”]/g, '').split(/[.?] +/)[1] ?? '', no = c.facts.filter((f) => f.side === 'no');
    // A fact in English and a line in Hindi share no words, so there only an empty second sentence can be seen by the word that joins it.
    // Asked about two things, a line speaks of both, and one of them may cost nothing: "With the wobbly one, that money stays put."
    if (said2 && !free && p.form !== 'either' && !c.earlier && c.facts.length && !(lang !== 'en' && JOINS.test(second)) && !c.facts.some((f) => names(f, said2, second))) bad.push('a second sentence that costs nothing');
    else if (said2 && !/\{F\d/.test(said2) && no.some((f) => f.kind === 'without' && names(f, said2, second)) && !no.some((f) => f.kind !== 'without') && stems(second.replace(JOINS, '')).every((w) => heard.has(w))) bad.push('says again what they just said');
    if (c.grief && JOINS.test(second)) bad.push('puts a price on staying away, in grief');
  } else {
    if (/\b(written down|on record|recorded as|unknown|is not written|kuch likha nahi)\b/i.test(own)) bad.push('talks about the record'); if ((own.match(/\bnothing\b|\bno entries\b|\bpata nahi\b/gi) ?? []).length > 1) bad.push('says twice that something is missing');
    // Nothing said about a gap at all, a gap that sounds like zero, and money that sounds stolen.
    if (c.missing.length && !/\{M\d/.test(raw) && !c.missing.some((m) => line.toLowerCase().includes(m.toLowerCase()))) bad.push('leaves out what is missing'); if (/(?<!I have |know )\b(nothing(?! about| you | here )|none|no entries|zero|nada|kuch nahi)\b[^.]*\{M\d/i.test(raw)) bad.push('a gap that sounds like zero');
    if (/\{M\d+\} (?:is|are) (?:missing|gone|lost)/i.test(raw) && c.missing.some((m) => !/\b(days?|nights?|mornings?|evenings?|weeks?|months?|\d|January|February|March|April|May|June|July|August|September|October|November|December|week)\b/i.test(m))) bad.push('a missing thing that sounds like theft');
    if (!/\bnote\b/i.test(c.said) && /^(the |your |an? )?(latest |last )?(record|records|note|entry|entries|search)\b|^you (asked|said(?! no\b| yes\b))\b|^according\b/i.test(line)) bad.push('opens with where it was found');
    const first = raw.split(/[.?] /).find((s) => /\{[RCM]\d/.test(s)); if (c.expect.says && first && !/^(yes|no|not yet|haan|nahi|abhi nahi)\b/i.test(raw) && !c.expect.says.some((id) => first.includes(`{${id}}`))) bad.push('the answer does not come first');
  }
  return bad;
}
const opening = (line) => line.toLowerCase().replace(/[^\p{L}\p{M}\p{N}₹ ]/gu, '').split(/\s+/).slice(0, 2).join(' ');
/** Over a whole run: two lines that open alike, and one frame worn out. */
export function alike(rows) {
  const by = Map.groupBy(rows, (r) => opening(r.line)), same = [...by].filter(([, v]) => v.length > 1).map(([k, v]) => `${v.map((r) => r.id).join(', ')} all open "${k}"`);
  const frame = rows.filter((r) => /\bfits\b[^.]{0,12}\bif\b/i.test(r.line)); const seconds = rows.map((r) => ({ id: r.id, line: r.line.replace(/["“][^"”]*["”]/g, '').split(/[.?] +/)[1] ?? '' })).filter((r) => r.line), worn = seconds.filter((r) => FRAME.test(r.line)), again = [...Map.groupBy(seconds, (r) => opening(r.line.replace(JOINS, '')))].filter(([k, v]) => k && v.length > 2);
  for (const [k, v] of again) same.push(`${v.map((r) => r.id).join(', ')} go on with "${k}"`); if (worn.length > Math.max(1, seconds.length / 5)) same.push(`${worn.length} of ${seconds.length} second sentences are about choosing ("Without it", "Skipping"): ${worn.map((r) => r.id).join(', ')}`);
  return [...same, ...(frame.length > rows.length / 3 ? [`${frame.length} of ${rows.length} say "fits if"`] : [])];
}
