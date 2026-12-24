// A payment that comes again and is on record already (proposal 045, #96). Filed once more it would be counted twice, and two salaries make a purchase fit that does not.
// The same again writes nothing. Another sum, or other days, is asked and never done in silence: two flats have two rents. No native speaker has read these lines.
import type { Often } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Deed } from './acts.ts';
import { cap, daysText } from './confirm.ts';
import type { Asks, Hands, Option, Paying } from './hands.ts';
import { say, type Voice } from './lines.ts';

const LINE = {
  stands: ['{thing} is on record already: {had}.', '{thing} pehle se darj hai: {had}.', '{thing} ya está anotado: {had}.', '{thing} já está anotado: {had}.', '{thing} est déjà noté : {had}.', '{thing} steht schon da: {had}.', '{thing} è già annotato: {had}.'],
  // The button of a medicine says "las" and "das" before an hour, which is wrong before a sum.
  instead: ['Instead of {had}', '{had} ki jagah', 'En lugar de {had}', 'No lugar de {had}', 'À la place de {had}', 'Statt {had}', 'Invece di {had}'],
  either: ['Shall it be {fresh} instead, or as well?', 'Uski jagah {fresh}, ya dono?', '¿Que sea {fresh} en su lugar, o también?', 'Deve ser {fresh} no lugar, ou também?', 'Faut-il {fresh} à la place, ou aussi ?', 'Soll es stattdessen {fresh} sein, oder zusätzlich?', 'Deve essere {fresh} al suo posto, o anche?'],
};
const line = (k: keyof typeof LINE, v: Voice, slots: Record<string, string>): string => LINE[k][v.other ? (CLAIMED as readonly string[]).indexOf(v.other) + 2 : v.lang === 'hi' ? 1 : 0].replace(/\{(\w+)\}/g, (_, s: string) => slots[s] ?? '');

/** What the days on record are as a deed has them, from its next day on: "every month, from Tue 5 Jan". */
function onItsDays(d: Deed, p: Paying): Deed {
  const { days: _, ...rest } = d, { day: __, untilDay: ___, ...when } = d.when, o: Often = p.often, plain = Object.keys(o).length === 0, repeat = o.months ? 'monthly' as const : o.on || o.weeks ? 'weekly' as const : 'daily' as const;
  return { ...rest, repeat, ...(plain || (o.months === 1 && p.next) ? {} : { days: o }), when: { ...when, ...(p.next ? { day: p.next } : {}), ...(p.until ? { untilDay: p.until } : {}) } };
}
const sum = (m: Deed['money'], h: Hands): string => h.f.money(m!.minor, m!.currency);

/** Nothing: none of them is on record. `rest`: what else the sentence holds, and is filed meanwhile. */
export function saidAgain(deeds: Deed[], h: Hands, v: Voice): { question: Asks; rest: Deed[] } | { kept: string; rest: Deed[] } | undefined {
  const quiet = { ...v, address: '' };
  for (const d of deeds) {
    const has = d.repeat && d.money && !d.replaces && !d.beside && !d.dose ? h.pays?.(d) ?? [] : []; if (!has.length) continue;
    const rest = deeds.filter((x) => x !== d), tell = (x: Deed) => `${sum(x.money, h)}, ${daysText(x, h, quiet)}`, had = (p: Paying) => tell(onItsDays({ ...d, money: p.money }, p)), name = cap(has[0].name), same = has.find((p) => p.same);
    if (same) return { rest, kept: line('stands', v, { thing: name, had: had(same) }) };
    // A day that nobody said stays as it is on record: "Rent is 22,000 every month now" is no word about the 5th.
    const fresh = d.anyDay && has[0].often.months === (d.repeat === 'monthly' ? 1 : undefined) && (d.repeat === 'monthly' || !!has[0].often.on === (d.repeat === 'weekly')) ? onItsDays(d, has[0]) : { ...d, when: { ...d.when, day: d.when.day ?? h.me.today } };
    const two = new Set(has.map((p) => sum(p.money, h))).size < has.length, label = (p: Paying) => line('instead', v, { had: two ? had(p) : sum(p.money, h) });
    // Each of them keeps its own days, also where two are on record.
    const instead = (p: Paying): Deed => ({ ...(d.anyDay && has.length > 1 && fresh !== d && p.often.months === has[0].often.months && !!p.often.on === !!has[0].often.on ? onItsDays(d, p) : fresh), replaces: p.id });
    const options: Option[] = [...has.slice(0, 4).map((p, i) => ({ key: `p${i + 1}`, label: label(p), deeds: [instead(p)] })), { key: 'well', label: say('asWell', {}, v), deeds: [{ ...fresh, beside: true as const }] }, { key: 'leave', label: say('leaveIt', {}, v) }];
    return { rest, question: { text: `${line('stands', v, { thing: name, had: has.map(had).join('; ') })} ${line('either', v, { fresh: tell(fresh) })}`, options } };
  } return undefined;
}
