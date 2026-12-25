// A medicine that is left out for some days, or stopped, and what is asked of it then: "Do not stop it", "Move tonight's to 9". What is said to ring rings (the LEAD, 8000821709).
// No native speaker has read these words.
import { addDays, type Day, fold } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Deed } from './acts.ts';
import { daysText, ringsSay } from './confirm.ts';
import type { Asks, Dose, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';

const LINE = {
  off: ['{thing} is off now.', '{thing} abhi band hai.', '{thing} no suena ahora.', '{thing} não está tocando agora.', '{thing} ne sonne pas en ce moment.', '{thing} klingelt gerade nicht.', '{thing} ora non suona.'],
  today: ['Today it rings at {at}.', 'Aaj {at} par bajegi.', 'Hoy suena a las {at}.', 'Hoje toca às {at}.', "Aujourd'hui, il sonne à {at}.", 'Heute klingelt es um {at}.', 'Oggi suona alle {at}.'],
  still: ['{thing} rings at {at}, as before. Tell me if it should stop.', '{thing} pehle ki tarah {at} par bajegi. Band karni ho to bataiye.', '{thing} suena a las {at}, como antes. Dime si debe parar.', '{thing} toca às {at}, como antes. Diga se deve parar.', '{thing} sonne à {at}, comme avant. Dites-moi si cela doit cesser.', '{thing} klingelt um {at}, wie bisher. Sag mir, wenn es aufhören soll.', '{thing} suona alle {at}, come prima. Dimmi se deve smettere.'],
  begin: ['Shall it start again?', 'Kya phir se shuru karun?', '¿Empieza otra vez?', 'Começa de novo?', 'On recommence ?', 'Soll es wieder anfangen?', 'Ricomincia?'],
};
export const lineOf = (all: string[], v: Voice, slots: Record<string, string>): string => all[(CLAIMED as readonly string[]).indexOf(v.other ?? '') + 2 - (v.other ? 0 : v.lang === 'hi' ? 0 : 1)].replace(/\{(\w+)\}/g, (_, k: string) => slots[k] ?? '').replace(/^./u, (c) => c.toUpperCase());

export const clockOf = (h: Hands, at: string): string => h.f.clock((at.length > 5 ? at : `${h.me.today}T${at}`) as Dose['at']), same = (m: Medicine, meds: Medicine[]): Medicine[] => meds.filter((x) => fold(x.name) === fold(m.name));
const endsToo = (m: Medicine, h: Hands, v: Voice): string => { const all = same(m, h.me.medicines ?? []).filter((x) => x.at).map((x) => h.stands?.(x.id)?.last), last = all.every((x) => x) ? all.sort().at(-1) : undefined; return last ? ` ${ringsSay([{ dose: m.name, last }], h, v)}` : ''; };
/** It has not begun: the first day it rings, and nothing where it has. It is not off, so it is never offered to start again (#86, row 42). */
const firstOf = (of: Medicine[], h: Hands): Day | undefined => { const all = of.filter((x) => x.at).map((x) => h.stands?.(x.id)?.first ?? '').sort(); return (all[0] || undefined) as Day | undefined; };
const startsToo = (m: Medicine, h: Hands, v: Voice): string => { const mine = same(m, h.me.medicines ?? []), first = mine.some((x) => x.at && !x.daily) ? undefined : firstOf(mine, h); return first ? ` ${say('ringsOnly', { days: daysText({ do: 'task', what: '', repeat: 'daily', when: { day: first } }, h, v) }, { ...v, address: '' })}` : ''; };
/** Today's was moved: it rings at another hour than the one it has every day, and that is said beside it (#86, row 22). */
const todayToo = (m: Medicine, h: Hands, v: Voice): string => { const mine = same(m, h.me.medicines ?? []).filter((x) => x.at), at = mine.flatMap((x) => (x.doses ?? []).filter((d) => !d.took && d.at > h.me.now && d.at.slice(-5) !== x.at).map((d) => clockOf(h, d.at))); return at.length ? ` ${lineOf(LINE.today, v, { at: [...new Set(at)].sort().join(', ') })}` : ''; };
/** "I changed nothing. Metformin rings at 20:00 as before." */
export const ringsOn = (m: Medicine, h: Hands, v: Voice): string => say('ringsOn', { thing: m.name, times: [...new Set(same(m, h.me.medicines ?? []).filter((y) => y.at).map((y) => clockOf(h, y.at!)))].sort().join(', ') }, { ...v, address: '' }) + todayToo(m, h, v) + startsToo(m, h, v) + endsToo(m, h, v);
/** It is left out for some days, or tonight, and says nothing until then: the day it rings next. Only for one that is every day's, where a gap can be nothing else. */
export function silentTill(m: Medicine, h: Hands, of = same(m, h.me.medicines ?? [])): Day | undefined {
  const mine = of.filter((x) => x.at); if (!mine.length || !mine.every((x) => x.daily) || firstOf(mine, h)) return undefined; const next = mine.flatMap((x) => h.stands?.(x.id)?.turns ?? []).filter((t) => !t.over).map((t) => t.day).sort()[0], today = h.me.today;
  return next && (next > addDays(today, 1) || (next > today && mine.some((x) => `${today}T${x.at}` > h.me.now && !x.doses?.length))) ? next : undefined;
}
export const offTill = (m: Medicine, next: Day, h: Hands, v: Voice): string => `${lineOf(LINE.off, v, { thing: m.name })} ${ringsSay([{ dose: m.name, next }], h, v)}`;
/** Nothing was changed, and that is how it stands: its hours, or until when it is off. */
export const standsAs = (m: Medicine, h: Hands, v: Voice): string => { const off = silentTill(m, h); return off ? offTill(m, off, h, v) : ringsOn(m, h, v); };
/** "I am allergic to aspirin", and Aspirin rings at eight: that it goes on is said, and never that it should (#123). */
export const ringsYet = (m: Medicine, h: Hands, v: Voice): string => { const off = silentTill(m, h); return off ? offTill(m, off, h, v) : lineOf(LINE.still, v, { thing: m.name, at: [...new Set(same(m, h.me.medicines ?? []).filter((y) => y.at).map((y) => clockOf(h, y.at!)))].sort().join(', ') }); };
/** "Metformin is off now. It rings again on Mon 28 Dec. Shall it start again?" `at`: today's was wanted at this hour, and the yes does both. */
export const beginAgain = (m: Medicine, next: Day, h: Hands, v: Voice, at?: Medicine['at']): Asks => ({ text: `${offTill(m, next, h, v)} ${lineOf(LINE.begin, v, {})}`, options: [{ key: 'again', label: say('yesMedicine', {}, v), deeds: [{ do: 'task', what: m.name, dose: m.name, id: m.id, resumes: true, ...(at ? { when: { day: h.me.today, at } } : { repeat: 'daily' as const, when: { at: m.at! } }) }] }, { key: 'leave', label: say('leaveIt', {}, v) }] });
const WILL = /(?<!\p{L})(?:will|['’]ll|want to|going to|remind|after all|should|doch|will ich|lunga|lungi|loonga|loongi|leni|lena|yaad|voy a|tomar[eé]|vou|vais|prendrai|werde|prender[oò]|sto per)(?!\p{L})/iu, NOT = /(?<!\p{L})(?:not|won['’]?t|don['’]?t|never|no|nahi+n?|mat|nicht|n[aã]o|non|pas|think|maybe|perhaps|if|whether|tomorrow|kal|ma[nñ]ana|amanh[aã]|demain|morgen|domani)(?!\p{L})/iu;
/** Said of one that does not ring now, where the line would be "It rings as before" (#86). "I will take it after all": whether it starts again is asked. A doubt, a no or another day only gets told until when it is off. Nothing: it does ring as before. */
export function wakes(m: Medicine, said: string, h: Hands, v: Voice): { question: Asks } | { line: string } | undefined {
  const mine = same(m, h.me.medicines ?? []), live = mine.filter((x) => x.at); if (!live.length) return { line: say('nothingRings', {}, { ...v, address: '' }) };
  for (const x of live) { const next = silentTill(x, h, [x]); if (next) return WILL.test(said) && !NOT.test(said) ? { question: beginAgain(x, next, h, v) } : { line: offTill(x, next, h, v) }; } return undefined;
}
/** "Move tonight's Metformin to 9", and tonight's is not open, or the medicine is stopped: nothing would ring, so it is never said to be at nine. Left out, whether it starts again is asked. Taken already, or stopped for good, nothing is changed, and that is said. */
export function silentMove(deeds: Deed[], h: Hands, v: Voice): { question?: Asks; kept?: string; rest: Deed[] } | undefined {
  for (const d of deeds) {
    if ((d.do !== 'move' && d.do !== 'correct') || !d.dose || !d.when.at || (d.when.day && d.when.day !== h.me.today)) continue;
    const mine = (h.me.medicines ?? []).filter((x) => x.id === d.id || fold(x.name) === fold(d.dose!)), today = mine.flatMap((x) => x.doses ?? []); if (!d.when.day && mine.some((x) => x.at)) continue; if (today.some((x) => !x.took) || mine.some((x) => x.at && !x.daily)) continue;
    const m = mine.find((x) => x.at), rest = deeds.filter((x) => x !== d), next = m && mine.flatMap((x) => h.stands?.(x.id)?.turns ?? []).filter((t) => !t.over).map((t) => t.day).sort()[0];
    if (m && next && !today.length && !firstOf(mine, h)) return { question: beginAgain(m, next, h, v, `${h.me.today}T${d.when.at}` > h.me.now ? d.when.at : undefined), rest };
    return { kept: m ? standsAs(m, h, v) : say('notChanged', {}, { ...v, address: '' }), rest };
  } return undefined;
}
