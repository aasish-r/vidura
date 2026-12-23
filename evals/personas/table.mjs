// One table out of the interviews, the rough places and the machine's side.
//   node evals/personas/table.mjs draft <folder of results>...      writes out/points.json, with a question mark wherever a person has to decide. play.mjs does this by itself
//   node evals/personas/table.mjs page out/points.json              refuses while something is undecided, then writes the table, and the text of an issue for everything that is clear
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const KINDS = ['UX', 'words', 'reliability', 'missing', 'speed', 'trust'], BAD = ['stops them', 'slows them', 'a wish'], PILES = ['CLEAR', "THE OWNER'S"];
/** Only for one of these reasons may something be mended before the owner has read it. */
export const REASONS = ['a promise broken', 'a task that cannot be done', 'a wrong record', 'a word that two people did not understand', 'medicine, danger or privacy'];
export const SAID = '> **Simulated.** These people are invented, and a model played them. Nobody lived this. Such a player is good at dead ends and confusing words, and bad at delight, boredom and trust: what stands here about those three is a guess. **It shows where to look and proves nothing.**';
const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : undefined), cap = (s) => s[0].toUpperCase() + s.slice(1), plain = (a) => a.english?.trim() || a.answer;

/** `all`: for each person `{ name, end, answers, days, marks }`. What sounds alike in other words is not joined here: somebody has to do that. */
export function draft(all) {
  const points = [], add = (p) => points.push({ point: '?', who: [], times: 1, kind: '?', bad: '?', pile: '?', reason: '', mend: '', for: '', against: '', moments: [], machine: '', ...p });
  for (const { name, end, answers: a = {}, days = [], marks = [], way } of all) {
    const who = [name], quit = /^Gave up/.test(end ?? ''), faults = new Map(), at = (x) => (x?.when ? [`${cap(name)}, ${x.when}`] : []);
    for (const d of days) for (const w of d.wishes) if (['missing', 'wrong'].includes(w.state)) { const f = faults.get(w.want) ?? { ...w, times: 0 }; faults.set(w.want, { ...f, ...w, times: f.times + 1 }); }
    /** The lead's rule: whoever cannot do what our own page asks of them has met a fault and has no wish. It shows by their being lost or cross on the day they looked for it. Whoever sorts looks at it once more. */
    const stuck = (x) => marks.some((m) => ['misunderstood', 'annoyed'].includes(m.feels) && m.when.split(' ')[0] === x.when?.split(' ')[0]);
    // Whether they said so themselves is the other half: a fault that nobody complained about is the one we would never hear of.
    const complaints = [a.doubt, a.in_the_way].filter((x) => x && !x.none), sameDay = (w) => complaints.some((c) => c.when && w.moment && c.when.split(' ')[0] === w.moment.split(' ')[0]) || marks.some((m) => ['misunderstood', 'annoyed'].includes(m.feels) && m.when.split(' ')[0] === w.moment?.split(' ')[0]);
    for (const w of faults.values()) add({ point: `Wanted: ${w.want}. ${cap(w.found)}`, who, times: w.times, kind: 'reliability', bad: 'stops them', pile: 'CLEAR', reason: w.grave ? 'medicine, danger or privacy' : w.state === 'wrong' ? 'a wrong record' : 'a promise broken', moments: w.moment ? [`${cap(name)}, ${w.moment}`] : [], machine: sameDay(w) ? 'found by the machine; they were unhappy about something that day' : 'found by the machine; they never complained' });
    // Who lost all because nobody ever offered the lock was let down by us. Who was offered it and said no is a question for the owner's judgement.
    if (way?.had && way.there < way.had) add({ point: `On ${way.kind}: ${way.end}. ${way.old ? 'The old phone was at hand' : 'Nothing of the old phone was at hand'}; the lock was ${way.offered ? 'offered' : 'never offered'} and ${way.locked ? 'taken' : 'not taken'}`, who, kind: 'trust', bad: 'stops them', ...(way.offered && !way.locked && !way.old ? {} : { pile: 'CLEAR', reason: 'a task that cannot be done' }), machine: `counted by the machine: ${way.taps} taps, ${way.words} words, ${way.back + way.missed + way.again} wrong turns` });
    else if (way?.had && way.back + way.missed + way.again > 0) add({ point: `In on ${way.kind}, after ${way.back + way.missed + way.again} wrong turns, ${way.taps} taps, ${way.words} words and ${way.seconds} seconds`, who, kind: 'UX', bad: 'slows them', machine: 'counted by the machine' });
    if (way?.left) add({ point: 'The old phone was given away with all the records still open on it', who, kind: 'trust', bad: 'stops them', machine: 'seen by the machine; whether they looked for a way stands in the diary' });
    if (a.doubt && !a.doubt.none) add({ point: plain(a.doubt), who, kind: 'reliability', moments: at(a.doubt), machine: faults.size ? `the machine found ${faults.size} ${faults.size === 1 ? 'fault' : 'faults'} in their days` : 'the machine found nothing wrong in their days' });
    if (a.in_the_way && !a.in_the_way.none) add({ point: plain(a.in_the_way), who, bad: quit ? 'stops them' : 'slows them', moments: at(a.in_the_way) });
    if (a.ease && a.ease.mark < 5) add({ point: `${a.ease.mark} of 5 for ease: ${plain(a.ease)}`, who, kind: 'UX', bad: a.ease.mark <= 2 ? 'stops them' : 'slows them', moments: at(a.ease) });
    if (a.missing && !a.missing.none) add({ point: `Looked for: ${plain(a.missing)}${a.missing.today_instead ? ` Today: ${a.missing.today_instead}` : ''}`, who, kind: 'missing', moments: at(a.missing), ...(stuck(a.missing) ? { bad: 'stops them', pile: 'CLEAR', reason: 'a task that cannot be done' } : { bad: 'a wish', pile: "THE OWNER'S", for: '?', against: '?' }) });
    if (a.tomorrow && a.tomorrow.again !== 'yes') add({ point: `Would ${a.tomorrow.again === 'no' ? 'not' : 'perhaps'} open it tomorrow: ${plain(a.tomorrow)}`, who, kind: 'trust', bad: a.tomorrow.again === 'no' ? 'stops them' : 'slows them', moments: at(a.tomorrow) });
  }
  const words = new Map(); for (const { name, answers: a = {} } of all) if (a.word && !a.word.none && a.word.word?.trim()) { const k = a.word.word.trim().toLowerCase().replace(/^\W+|\W+$/g, ''); words.set(k, [...(words.get(k) ?? []), { name, a: a.word }]); }
  for (const [w, by] of words) add({ point: `Not understood: "${w}". ${by.map((b) => plain(b.a)).join(' / ')}`, who: by.map((b) => b.name), times: by.length, kind: 'words', bad: 'slows them', ...(by.length > 1 ? { pile: 'CLEAR', reason: 'a word that two people did not understand' } : {}), moments: by.flatMap((b) => (b.a.when ? [`${cap(b.name)}, ${b.a.when}`] : [])) });
  return points;
}
/** What is still missing before it may be shown. */
export function undecided(points) {
  return points.flatMap((p, i) => {
    const no = []; if (!p.point || p.point === '?') no.push('the point'); if (!p.who?.length) no.push('who'); if (!(p.times >= 1)) no.push('how often');
    if (!KINDS.includes(p.kind)) no.push('the kind'); if (!BAD.includes(p.bad)) no.push('how bad'); if (!PILES.includes(p.pile)) no.push('the pile');
    if (p.pile === 'CLEAR' && !REASONS.includes(p.reason)) no.push('why it is clear'); if (p.pile === 'CLEAR' && !/\S{3}/.test(p.mend ?? '')) no.push('the small mend, and how it is undone');
    if (p.reason === REASONS[3] && new Set(p.who).size < 2) no.push('a second person who did not understand it');
    if (p.pile === PILES[1]) for (const k of ['for', 'against']) if (!/\S{3}/.test(p[k] ?? '')) no.push(`one line ${k}`);
    return no.length ? [`${i + 1}. ${String(p.point).slice(0, 60)}: ${no.join(', ')}`] : [];
  });
}
const cell = (x) => String(x || '–').replaceAll('|', '/').replaceAll('\n', ' '), names = (p) => p.who.map(cap).join(', ');
export function pageOf(points) {
  const sort = (pile) => points.filter((p) => p.pile === pile).sort((a, b) => BAD.indexOf(a.bad) - BAD.indexOf(b.bad) || b.who.length - a.who.length), [clear, owners] = PILES.map(sort), open = points.filter((p) => !PILES.includes(p.pile));
  const row = (p, ...rest) => `| ${[p.point, names(p), p.times, p.kind, p.bad, p.moments.join('; '), p.machine, ...rest].map(cell).join(' | ')} |`, head = (...rest) => [`| ${['Point', 'Who', 'How often', 'Kind', 'How bad', 'When', "The machine's side", ...rest].join(' | ')} |`, `|${' --- |'.repeat(7 + rest.length)}`], or = (rows, h) => (rows.length ? [...h, ...rows] : ['Nothing.']);
  return ['# What the simulated people found', '', SAID, '', '## Clear: may be mended at once', '', ...or(clear.map((p) => row(p, p.reason, p.mend)), head('Why it is clear', 'The mend, and how it is undone')), '', "## The owner's: nobody builds these before the owner has read them", '', ...or(owners.map((p) => row(p, p.for, p.against)), head('For', 'Against')), ...(open.length ? ['', '## Not sorted yet', '', ...or(open.map((p) => row(p)), head())] : []), ''].join('\n');
}
export const issueOf = (p) => ({ title: p.point.slice(0, 100), labels: ['ready'], body: `${SAID}\n\n**${p.point}**\n\n- Who: ${names(p)} (${p.times} times)\n- When: ${p.moments.join('; ') || 'no single moment'}\n- Kind: ${p.kind}. ${cap(p.bad)}.\n- Why it is clear: ${p.reason}.\n${p.machine ? `- The machine's side: ${p.machine}.\n` : ''}\n**The mend, and how it is undone:** ${p.mend}\n\nFrom \`evals/personas\`.` });
/** The folders of a run in, `points.json` and the unsorted table out. */
export function write(folders, to) {
  const points = draft(folders.map((f) => ({ ...read(path.join(f, 'interview.json')), ...read(path.join(f, 'machine.json')) })).filter((x) => x.name));
  writeFileSync(path.join(to, 'points.json'), JSON.stringify(points, null, 1)); writeFileSync(path.join(to, 'table.md'), pageOf(points)); return points;
}

if (process.argv[1] === import.meta.filename) {
  const [mode, ...at] = process.argv.slice(2);
  if (mode === 'draft' && at.length) { const p = write(at, path.join(import.meta.dirname, 'out')); console.log(`${p.length} points, ${undecided(p).length} to be decided: evals/personas/out/points.json`); } else if (mode === 'page' && at.length === 1) {
    const points = read(at[0]), no = undecided(points); if (no.length) { console.log(`Not decided yet:\n${no.join('\n')}`); process.exit(1); }
    writeFileSync(at[0].replace(/points\.json$/, 'table.md'), pageOf(points)); writeFileSync(at[0].replace(/points\.json$/, 'issues.json'), JSON.stringify(points.filter((p) => p.pile === 'CLEAR').map(issueOf), null, 1)); console.log('The table and the issues are written.');
  } else { console.log('See the first lines of table.mjs.'); process.exit(2); }
}
