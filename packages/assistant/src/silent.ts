// A medicine that is left out for some days, or stopped, and what is asked of it then: "Do not stop it", "Move tonight's to 9". What is said to ring rings (the LEAD, 8000821709).
// No native speaker has read these words.
import { addDays, type Day, fold } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Deed } from './acts.ts';
import { ringsSay } from './confirm.ts';
import type { Asks, Dose, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';

const LINE = {
  off: ['{thing} is off now.', '{thing} abhi band hai.', '{thing} no suena ahora.', '{thing} não está tocando agora.', '{thing} ne sonne pas en ce moment.', '{thing} klingelt gerade nicht.', '{thing} ora non suona.'],
  begin: ['Shall it start again?', 'Kya phir se shuru karun?', '¿Empieza otra vez?', 'Começa de novo?', 'On recommence ?', 'Soll es wieder anfangen?', 'Ricomincia?'],
};
export const lineOf = (all: string[], v: Voice, slots: Record<string, string>): string => all[(CLAIMED as readonly string[]).indexOf(v.other ?? '') + 2 - (v.other ? 0 : v.lang === 'hi' ? 0 : 1)].replace(/\{(\w+)\}/g, (_, k: string) => slots[k] ?? '').replace(/^./u, (c) => c.toUpperCase());

export const clockOf = (h: Hands, at: string): string => h.f.clock((at.length > 5 ? at : `${h.me.today}T${at}`) as Dose['at']), same = (m: Medicine, meds: Medicine[]): Medicine[] => meds.filter((x) => fold(x.name) === fold(m.name));
const endsToo = (m: Medicine, h: Hands, v: Voice): string => { const last = same(m, h.me.medicines ?? []).map((x) => h.stands?.(x.id)?.last).find((x) => x); return last ? ` ${ringsSay([{ dose: m.name, last }], h, v)}` : ''; };
/** "I changed nothing. Metformin rings at 20:00 as before." */
export const ringsOn = (m: Medicine, h: Hands, v: Voice): string => say('ringsOn', { thing: m.name, times: [...new Set(same(m, h.me.medicines ?? []).filter((y) => y.at).map((y) => clockOf(h, y.at!)))].sort().join(', ') }, { ...v, address: '' }) + endsToo(m, h, v);
/** It is left out for some days, or tonight, and says nothing until then: the day it rings next. Only for one that is every day's, where a gap can be nothing else. */
export function silentTill(m: Medicine, h: Hands): Day | undefined {
  const mine = same(m, h.me.medicines ?? []).filter((x) => x.at); if (!mine.length || !mine.every((x) => x.daily)) return undefined; const next = mine.flatMap((x) => h.stands?.(x.id)?.turns ?? []).filter((t) => !t.over).map((t) => t.day).sort()[0], today = h.me.today;
  return next && (next > addDays(today, 1) || (next > today && mine.some((x) => `${today}T${x.at}` > h.me.now && !x.doses?.length))) ? next : undefined;
}
export const offTill = (m: Medicine, next: Day, h: Hands, v: Voice): string => `${lineOf(LINE.off, v, { thing: m.name })} ${ringsSay([{ dose: m.name, next }], h, v)}`;
/** "Metformin is off now. It rings again on Mon 28 Dec. Shall it start again?" `at`: today's was wanted at this hour, and the yes does both. */
export const beginAgain = (m: Medicine, next: Day, h: Hands, v: Voice, at?: Medicine['at']): Asks => ({ text: `${offTill(m, next, h, v)} ${lineOf(LINE.begin, v, {})}`, options: [{ key: 'again', label: say('yesMedicine', {}, v), deeds: [{ do: 'task', what: m.name, dose: m.name, id: m.id, resumes: true, ...(at ? { when: { day: h.me.today, at } } : { repeat: 'daily' as const, when: { at: m.at! } }) }] }, { key: 'leave', label: say('leaveIt', {}, v) }] });
/** "I will take it after all", and it is left out until some day: it does not ring as before, so whether it starts again is asked (#86). */
export const wakes = (m: Medicine, h: Hands, v: Voice): Asks | undefined => { const next = silentTill(m, h); return next ? beginAgain(m, next, h, v) : undefined; };
/** "Move tonight's Metformin to 9", and tonight's is not open, or the medicine is stopped: nothing would ring, so it is never said to be at nine. Left out, whether it starts again is asked. Taken already, or stopped for good, nothing is changed, and that is said. */
export function silentMove(deeds: Deed[], h: Hands, v: Voice): { question?: Asks; kept?: string; rest: Deed[] } | undefined {
  for (const d of deeds) {
    if ((d.do !== 'move' && d.do !== 'correct') || !d.dose || !d.when.at || (d.when.day && d.when.day !== h.me.today)) continue;
    const mine = (h.me.medicines ?? []).filter((x) => x.id === d.id || fold(x.name) === fold(d.dose!)), today = mine.flatMap((x) => x.doses ?? []); if (!d.when.day && mine.some((x) => x.at)) continue; if (today.some((x) => !x.took) || mine.some((x) => x.at && !x.daily)) continue;
    const m = mine.find((x) => x.at), rest = deeds.filter((x) => x !== d), next = m && mine.flatMap((x) => h.stands?.(x.id)?.turns ?? []).filter((t) => !t.over).map((t) => t.day).sort()[0];
    if (m && next && !today.length) return { question: beginAgain(m, next, h, v, `${h.me.today}T${d.when.at}` > h.me.now ? d.when.at : undefined), rest };
    const off = m && silentTill(m, h); return { kept: m && off ? offTill(m, off, h, v) : m ? ringsOn(m, h, v) : say('notChanged', {}, { ...v, address: '' }), rest };
  } return undefined;
}
