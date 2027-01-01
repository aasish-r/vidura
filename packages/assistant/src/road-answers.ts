// A question on the one road (#192). The model has said what is asked (`about`), of whom and of which days, and the device looks it up. The words of the question go to the model that words an answer, and nothing here reads them.
import { addDays, type Day, type Wall } from '@vidura/core';
import type { Query } from './acts.ts';
import { plainVoice } from './confirm.ts';
import type { Answer, DaysAbout, DoseSeen, Hands, Looked } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { Mask } from './mask.ts';
import type { OnRecord } from './road.ts';
import { forWords, fresh, neverLine, speak } from './shared.ts';

/** `asked`: the question as it was typed. `medicine`: the names on record that it is about; empty: any of theirs.
 *  Each question of a sentence has its own line. What no code can answer whole goes to the model together, once. `quick`: no model is waited for, and what would need one comes back in `left`. */
export async function answersTo(all: Query[], asked: string, medicine: string[], listed: OnRecord['medicines'], h: Hands, v: Voice, a: Answer, quick = false): Promise<{ answer: Answer; left: Query[] }> {
  const lines: string[] = [], seen = nothing(), open: Query[] = []; let show: string[] | undefined, uses: string[] | undefined;
  const tell = (x: { line?: string; show?: string[] }): void => { if (x.line && !lines.includes(x.line)) lines.push(x.line); if (x.show) show = [...new Set([...show ?? [], ...x.show])]; };
  for (const q of all) { const one = nothing(), x = await known(q, one, all.length > 1 ? medicine.filter((n) => n === q.what) : medicine, listed, h, v); if (x) tell(x); else { open.push(q); join(seen, one); } }
  if (open.length && !quick) { const x = await worded(open, asked, seen, h, v, a); tell(x); ({ uses } = x); } else if (seen.must?.length) tell({ line: neverLine({ warn: seen.must, lifted: [], asked: false }, plainVoice(v)) });
  return { answer: { ...a, state: 'done', ...(lines.length ? { line: lines.join(' ') } : {}), ...(show ? { show } : {}), ...(uses ? { uses } : {}) }, left: quick ? open : [] };
}
const nothing = (): Looked => ({ found: [], sums: [], missing: [] });
/** What was found for one question beside what was found for the others. */
function join(seen: Looked, l: Looked): void { seen.found.push(...l.found); seen.sums.push(...l.sums); seen.missing.push(...l.missing); if (l.must) seen.must = [...seen.must ?? [], ...l.must]; }
/** What code can answer by itself. Nothing: it is worded from `seen`. */
async function known(q: Query, seen: Looked, medicine: string[], listed: OnRecord['medicines'], h: Hands, v: Voice): Promise<{ line: string; show?: string[] } | undefined> {
  const quiet = plainVoice(v);
  // What stands on the list is told whole, with whose it is, and nobody words it.
  if (q.about === 'medicines') { const name = q.who?.name.toLowerCase(), mine = listed.filter((m) => (medicine.length ? medicine.some((n) => n.includes(m.name.split(',')[0])) : !name || m.whose?.toLowerCase() === name)); return { line: mine.length ? say('myMedicines', { list: mine.map((m) => `${m.whose ? `${m.whose}: ` : ''}${[m.name, m.times.map((t) => h.f.clock(t)).join(' and '), m.days ?? 'every day', m.until ? `until ${h.f.day(m.until, { from: h.me.today })}` : ''].filter(Boolean).join(', ')}`).join('; ') }, quiet) : name ? say('noSuch', { thing: `medicine for ${q.who!.name}` }, quiet) : say('noMedicines', {}, quiet) }; }
  if (q.about === 'stock') return { line: say('noStock', {}, quiet) };
  if (q.about === 'dose') {
    const last = q.when.day ? undefined : { last: true as const }, day = q.when.day ?? h.me.today, until = q.when.untilDay && q.when.untilDay > day ? q.when.untilDay : day;
    // "This week" is each of its days that is over or has begun, and never the first of them for all.
    const days = Array.from({ length: 31 }, (_, i) => addDays(day, i)).filter((d) => d <= until && (d <= h.me.today || d === day)), l = await h.look({ ...q, took: { days, ...last } }); if (l.dose) return { line: doses(l.dose, medicine, days, h, quiet, listed.flatMap((m) => (m.whose ? [`${m.whose}'s `] : []))) };
  }
  const l = await h.look(q); join(seen, l); seen.plan = l.plan; seen.never = l.never; seen.apart = l.apart;
  if (q.about === 'owed' && !seen.found.length && !seen.sums.length) return { line: q.who ? say('nothingOpen', { who: q.who.name }, quiet) : say('nobodyOwes', {}, quiet) };
  // Whole days are told whole, by code: a model that words them could leave out the dentist.
  if (seen.plan && h.days) { const told = (await import('./asked-days.ts')).daysLine(seen.plan as DaysAbout, await h.days(seen.plan), h, v); if (told) return told; }
  if (seen.never) return { show: seen.found.map((f) => f.id), line: neverLine(seen.never, quiet) };
  if (seen.apart) return { line: say('twoSay', { a: seen.apart[0], b: seen.apart.slice(1).join('", "') }, quiet), show: seen.found.map((f) => f.id) };
  return undefined;
}
/** The rest is worded by a model from what was found, once for all of it. */
async function worded(all: Query[], asked: string, seen: Looked, h: Hands, v: Voice, a: Answer): Promise<{ line: string; show?: string[]; uses?: string[] }> {
  const quiet = plainVoice(v), mask = new Mask(h.me), send = forWords(h, a.sent);
  const any = () => seen.found.length || seen.sums.length;
  if (!any() && !seen.missing.length) { const r = await send('widen_search', { question: mask.hide(asked).slice(0, 400) }), other = r.ok ? (r.out as { words?: unknown } | null)?.words : [], more = Array.isArray(other) ? other.filter((x): x is string => typeof x === 'string' && x.length > 1 && x.length < 31).slice(0, 6) : []; if (more.length) join(seen, await h.look({ ...all[0], what: more.join(' ') })); }
  const first = seen.must?.length ? neverLine({ warn: seen.must, lifted: [], asked: false }, quiet) : ''; if (!any()) return { line: [first, say('notTold', {}, quiet)].filter(Boolean).join(' ') };
  h.step({ state: 'done', show: seen.found.map((f) => f.id) }); const o = await (await speak()).recall(asked, seen, h, mask, send, v);
  return { line: [first, o.why === 'limit' ? say('wordsUsed', { time: fresh(h) }, v) : o.why === 'resting' ? say('restingWords', {}, quiet) : o.line].filter(Boolean).join(' '), show: o.show, uses: a.sent.some((s) => s.job === 'recall') ? seen.found.slice(-30).map((f) => f.id) : [] };
}
/** Whether a tablet was taken is the most dangerous line there is, so no model says it, and there is no yes and no no in it: only the marks, with name, day and hour, and what was said since and not read. */
function doses(seen: DoseSeen, of: string[], days: Day[], h: Hands, v: Voice, whose: string[]): string {
  const [day] = days;
  const names = of.length ? of : [...new Set(seen.doses.map((d) => d.name))], when = (x: Wall | undefined, d: Day) => h.f.clock((x ?? `${d}T00:00`) as Wall), on = (d: Day) => h.f.day(d, { from: h.me.today });
  const open = seen.open.filter((x) => !x.words).slice(-3).map((x) => say(x.asked === 'open' ? 'saidOpen' : x.asked ? 'saidOnly' : 'saidUnread', { time: x.day && x.day !== h.me.today ? `${h.f.clock(x.at)} (${on(x.day)})` : h.f.clock(x.at), words: x.text }, v));
  if (!names.length) return [...open, say('noMedicines', {}, v)].join(' '); let gap = false;
  const lines = names.flatMap((name) => {
    const mine = seen.doses.filter((d) => d.name === name && (seen.last || days.includes(d.day))); if (seen.last) { const x = mine.filter((d) => d.state === 'done').at(-1); if (x) return [say('lastDose', { thing: name, day: `${on(x.day)}${x.took ? `, ${when(x.took, x.day)}` : ''}` }, v)]; gap = true; return [say('neverMarked', { thing: name }, v)]; }
    if (!mine.length) { gap = true; return [say('noDose', { dose: name }, v)]; }
    return mine.map((d) => { const dose = `${name}, ${on(d.day)}${d.at ? `, ${when(d.at, day)}` : ''}`; if (d.state === 'done') return say(d.took ? 'marked' : 'markedOnly', { dose, time: when(d.took, day) }, v); if (d.state === 'skipped') return `${dose}: left out.`; gap = true; return `${dose}: nothing is marked.`; });
  });
  return [...open, ...lines, ...(gap ? [say(/* somebody else's was not for them to take */ names.every((n) => whose.some((w) => n.startsWith(w))) ? 'cannotTellTheirs' : 'cannotTell', {}, v)] : [])].join(' ');
}
