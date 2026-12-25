// A payment that comes again and is on record already (proposal 045, #96). Filed once more it would be counted twice, and two salaries make a purchase fit that does not.
// The same again writes nothing. Another sum, or other days, is asked and never done in silence: two flats have two rents. No native speaker has read these lines.
import type { Day, Often } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Deed } from './acts.ts';
import { cap, daysText, whenText } from './confirm.ts';
import type { Asks, Hands, Option, Paying } from './hands.ts';
import { say, type Voice } from './lines.ts';

const LINE = {
  stands: ['{thing} is on record already: {had}.', '{thing} pehle se darj hai: {had}.', '{thing} ya está anotado: {had}.', '{thing} já está anotado: {had}.', '{thing} est déjà noté : {had}.', '{thing} steht schon da: {had}.', '{thing} è già annotato: {had}.'],
  // The button of a medicine says "las" and "das" before an hour, which is wrong before a sum.
  instead: ['Instead of {had}', '{had} ki jagah', 'En lugar de {had}', 'No lugar de {had}', 'À la place de {had}', 'Statt {had}', 'Invece di {had}'],
  until: ['Until then it stays as it is.', 'Tab tak jaise hai waise hi rahega.', 'Hasta entonces queda como está.', 'Até lá fica como está.', "D'ici là, rien ne change.", 'Bis dahin bleibt es, wie es ist.', 'Fino ad allora resta com’è.'],
  either: ['Shall it be {fresh} instead, or as well?', 'Uski jagah {fresh}, ya dono?', '¿Que sea {fresh} en su lugar, o también?', 'Deve ser {fresh} no lugar, ou também?', 'Faut-il {fresh} à la place, ou aussi ?', 'Soll es stattdessen {fresh} sein, oder zusätzlich?', 'Deve essere {fresh} al suo posto, o anche?'],
};
const line = (k: keyof typeof LINE, v: Voice, slots: Record<string, string>): string => LINE[k][v.other ? (CLAIMED as readonly string[]).indexOf(v.other) + 2 : v.lang === 'hi' ? 1 : 0].replace(/\{(\w+)\}/g, (_, s: string) => slots[s] ?? '');

/** On these days, from this one on. The day of the month is written down where the first day does not say it: the 31st begins on 28 February. */
function onItsDays(d: Deed, o: Often, day?: Day, until?: Day): Deed {
  const { days: _, ...rest } = d, { day: __, untilDay: ___, ...when } = d.when, plain = !Object.keys(o).length || (o.months === 1 && !!day && +day.slice(8) === o.monthDay);
  return { ...rest, repeat: o.months ? 'monthly' : o.on || o.weeks ? 'weekly' : 'daily', ...(plain ? {} : { days: o }), when: { ...when, ...(day ? { day } : {}), ...(until ? { untilDay: until } : {}) } };
}
/** The payment that was said, as it would stand in the place of this one. What nobody said stays as it is on record, and is said back: its days and its last one. */
function inPlaceOf(d: Deed, p: Paying): Deed {
  const until = d.when.untilDay ?? (p.until && p.until >= p.first ? p.until : undefined); if (p.keeps) return onItsDays(d, p.often, p.first, until);
  const own = d.repeat === 'monthly' && !d.days?.monthDay && d.when.day && d.when.day.slice(8) !== p.first.slice(8) ? { days: { months: 1, ...d.days, monthDay: +d.when.day.slice(8) } } : {};
  return { ...d, ...own, when: { ...d.when, day: p.first, ...(until ? { untilDay: until } : {}) } };
}
const sum = (m: Deed['money'], h: Hands): string => h.f.money(m!.minor, m!.currency), instead = (d: Deed, p: Paying): Deed => ({ ...inPlaceOf(d, p), replaces: p.id, was: p.money });

/** `deeds`: none of them is asked about. `rest`: what else the sentence holds, and is filed meanwhile. */
export function saidAgain(given: Deed[], h: Hands, v: Voice): { deeds: Deed[] } | { question: Asks; rest: Deed[] } | { kept: string; rest: Deed[] } {
  const quiet = { ...v, address: '' }, deeds: Deed[] = [];
  for (const [i, x] of given.entries()) {
    if (!x.repeat || !x.money || x.dose || x.beside) { deeds.push(x); continue; }
    const { replaces, was, ...said } = x, { month, week } = said.when, begins = said.anyDay && (month ? `${month}-01` : week), d: Deed = begins ? { ...said, when: { ...said.when, day: begins } } : said, has = h.pays?.({ ...d, ...(replaces ? { replaces } : {}) }) ?? [];
    // A button that was tapped: what it names may be stopped, paid or of another sum by now, also through the answer before this one.
    const tapped = replaces ? has.find((p) => p.id === replaces) : undefined; if (tapped && was && sum(tapped.money, h) === sum(was, h)) { deeds.push(instead(d, tapped)); continue; }
    if (!has.length) { deeds.push(d); continue; }
    const rest = [...deeds, ...given.slice(i + 1)], day = (at: string) => whenText({ day: at as Day }, h, quiet), tell = (y: Deed, who = '') => [sum(y.money, h), who, daysText(y, h, quiet)].filter(Boolean).join(', '), name = cap(has[0].name), same = has.find((p) => p.same);
    const had = (p: Paying) => [p.before && `${sum(p.before.money, h)}, ${day(p.before.day)}`, tell(onItsDays({ ...d, money: p.money }, p.often, p.next, p.until))].filter(Boolean).join('; ');
    if (same) return { rest, kept: line('stands', v, { thing: name, had: had(same) }) };
    const two = new Set(has.map((p) => sum(p.money, h))).size < has.length, fresh = inPlaceOf(d, has[0]);
    const options: Option[] = [...has.slice(0, 4).map((p, k) => ({ key: `p${k + 1}`, label: line('instead', v, { had: two ? had(p) : sum(p.money, h) }), deeds: [instead(d, p)] })), { key: 'well', label: say('asWell', {}, v), deeds: [{ ...fresh, beside: true as const }] }, { key: 'leave', label: say('leaveIt', {}, v) }];
    return { rest, question: { text: `${line('stands', v, { thing: name, had: has.map(had).join('; ') })} ${line('either', v, { fresh: tell(fresh, d.who?.name) })}${has[0].stays ? ` ${line('until', v, {})}` : ''}`, options } };
  } return { deeds };
}
