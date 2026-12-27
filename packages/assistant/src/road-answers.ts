// A question on the one road (#192). The model has said what is asked (`about`), of whom and of which days, and the device looks it up. The words of the question go to the model that words an answer, and nothing here reads them.
import type { Day, Wall } from '@vidura/core';
import type { Query } from './acts.ts';
import { plainVoice } from './confirm.ts';
import type { Answer, DaysAbout, DoseSeen, Hands, Looked } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { Mask } from './mask.ts';
import { forWords, fresh, neverLine, speak } from './turn.ts';

/** `asked`: the question as it was typed. `medicine`: the names on record that it is about; empty: any of theirs. */
export async function answersTo(all: Query[], asked: string, medicine: string[], h: Hands, v: Voice, a: Answer): Promise<Answer> {
  const quiet = plainVoice(v), mask = new Mask(h.me), send = forWords(h, a.sent), done: Answer = { ...a, state: 'done' }, [q] = all;
  if (q.about === 'dose') {
    const last = q.when.day ? undefined : { last: true as const }, day = q.when.day ?? h.me.today, l = await h.look({ ...q, took: { days: [day], ...last } }); if (l.dose) return { ...done, line: doses(l.dose, medicine, day, h, quiet) };
  }
  const seen: Looked = { found: [], sums: [], missing: [] }, look = async (x: Query) => { const l = await h.look(x); seen.found.push(...l.found); seen.sums.push(...l.sums); seen.missing.push(...l.missing); seen.plan ??= l.plan; seen.never ??= l.never; seen.apart ??= l.apart; if (l.must) seen.must = [...seen.must ?? [], ...l.must]; };
  for (const x of all) await look(x);
  // Whole days are told whole, by code: a model that words them could leave out the dentist.
  if (seen.plan && h.days) { const told = (await import('./asked-days.ts')).daysLine(seen.plan as DaysAbout, await h.days(seen.plan), h, v); if (told) return { ...done, ...told }; }
  if (seen.never) return { ...done, show: seen.found.map((f) => f.id), line: neverLine(seen.never, quiet) };
  if (seen.apart) return { ...done, line: say('twoSay', { a: seen.apart[0], b: seen.apart.slice(1).join('", "') }, quiet), show: seen.found.map((f) => f.id) };
  const any = () => seen.found.length || seen.sums.length;
  if (!any() && !seen.missing.length) { const r = await send('widen_search', { question: mask.hide(asked).slice(0, 400) }), other = r.ok ? (r.out as { words?: unknown } | null)?.words : [], more = Array.isArray(other) ? other.filter((x): x is string => typeof x === 'string' && x.length > 1 && x.length < 31).slice(0, 6) : []; if (more.length) await look({ ...q, what: more.join(' ') }); }
  const first = seen.must?.length ? neverLine({ warn: seen.must, lifted: [], asked: false }, quiet) : ''; if (!any()) return { ...done, line: [first, say('notTold', {}, quiet)].filter(Boolean).join(' ') };
  h.step({ state: 'done', show: seen.found.map((f) => f.id) }); const o = await (await speak()).recall(asked, seen, h, mask, send, v);
  return { ...done, line: [first, o.why === 'limit' ? say('wordsUsed', { time: fresh(h) }, v) : o.why === 'resting' ? say('restingWords', {}, quiet) : o.line].filter(Boolean).join(' '), show: o.show, uses: a.sent.some((s) => s.job === 'recall') ? seen.found.slice(-30).map((f) => f.id) : [] };
}
/** Whether a tablet was taken is the most dangerous line there is, so no model says it, and there is no yes and no no in it: only the marks, with name, day and hour, and what was said since and not read. */
function doses(seen: DoseSeen, of: string[], day: Day, h: Hands, v: Voice): string {
  const names = of.length ? of : [...new Set(seen.doses.map((d) => d.name))], when = (x: Wall | undefined, d: Day) => h.f.clock((x ?? `${d}T00:00`) as Wall), on = (d: Day) => h.f.day(d, { from: h.me.today });
  const open = seen.open.filter((x) => !x.words).slice(-3).map((x) => say(x.asked === 'open' ? 'saidOpen' : x.asked ? 'saidOnly' : 'saidUnread', { time: x.day && x.day !== h.me.today ? `${h.f.clock(x.at)} (${on(x.day)})` : h.f.clock(x.at), words: x.text }, v));
  if (!names.length) return [...open, say('noMedicines', {}, v)].join(' '); let gap = false;
  const lines = names.flatMap((name) => {
    const mine = seen.doses.filter((d) => d.name === name && (seen.last || d.day === day)); if (seen.last) { const x = mine.filter((d) => d.state === 'done').at(-1); if (x) return [say('lastDose', { thing: name, day: `${on(x.day)}${x.took ? `, ${when(x.took, x.day)}` : ''}` }, v)]; gap = true; return [say('neverMarked', { thing: name }, v)]; }
    if (!mine.length) { gap = true; return [say('noDose', { dose: name }, v)]; }
    return mine.map((d) => { const dose = `${name}, ${on(d.day)}${d.at ? `, ${when(d.at, day)}` : ''}`; if (d.state === 'done') return say(d.took ? 'marked' : 'markedOnly', { dose, time: when(d.took, day) }, v); if (d.state === 'skipped') return `${dose}: left out.`; gap = true; return `${dose}: nothing is marked.`; });
  });
  return [...open, ...lines, ...(gap ? [say('cannotTell', {}, v)] : [])].join(' ');
}
