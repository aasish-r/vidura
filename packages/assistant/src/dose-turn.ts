// Which dose of today somebody means who says that they took it (#69). It is the newest one whose hour has come. Before its hour, or when it is marked already, nothing is marked in silence: that is asked, with two answers and no advice.
import { fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import type { Asks, Dose, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { partSaid } from './which.ts';

const mins = (at: string): number => +at.slice(-5, -3) * 60 + +at.slice(-2), apart = (a: string, b: string): number => { const d = Math.abs(mins(a) - mins(b)); return Math.min(d, 1440 - d); };
/** Further from its hour than this, another dose may be meant, or none that is on record. */
const FAR = 240;
/** Every dose of today of this medicine, whatever its records are called, the earliest first. */
const dosesOf = (d: Deed, all: Medicine[]): Dose[] => { const own = all.find((m) => m.id === d.id && m.name === d.dose), same = all.filter((m) => m.id === d.id || fold(m.name) === fold(own?.name ?? d.dose ?? '')); return [...new Map(same.flatMap((m) => m.doses ?? []).map((x) => [x.id, x])).values()].sort((a, b) => (a.at < b.at ? -1 : 1)); };
const inPart = (at: string, part: string): boolean => { const h = +at.slice(-5, -3); return part === 'morning' ? h >= 4 && h < 12 : part === 'afternoon' ? h >= 11 && h < 18 : h >= 16 || h < 4; };

/** The deed with its dose, or the question. A deed about another day, about a dose that was left out, or about a medicine without an hour today comes back as it was. */
export function doseTurn(d: Deed, said: string, h: Hands, v: Voice, unsaid = false): { deed: Deed } | { question: Asks } {
  if (d.do !== 'log' || !d.dose || d.left || d.turn || d.another || (d.when.day && d.when.day !== h.me.today)) return { deed: d };
  const all = dosesOf(d, h.me.medicines ?? []); if (!all.length) return { deed: d };
  const now = h.me.now, clock = (at: string) => h.f.clock(at as Dose['at']), part = d.when.at ? undefined : partSaid(said), fits = part ? all.filter((x) => inPart(x.at, part)) : all, due = (list: Dose[]) => list.findLast((x) => x.at <= now) ?? list[0];
  const x = d.when.at ? [...all].sort((a, b) => apart(a.at, d.when.at!) - apart(b.at, d.when.at!))[0] : due(fits.length ? fits : all), it: Deed = { ...d, turn: { id: x.id, at: x.at } }, quiet = { ...v, address: '' };
  const ask = (text: string, yes: Deed): { question: Asks } => ({ question: { text: `${d.dose}: ${text}`, options: [{ key: 'yes', label: say('yesMedicine', {}, v), deeds: [yes] }, { key: 'no', label: say('noMedicine', {}, v) }] } });
  if (x.took) { const { turn: _, ...more } = it; return ask(say('markedAnother', { time: clock(x.at), at: clock(x.took) }, quiet), { ...more, another: true }); }
  if (x.at > now) return ask(say('stillToCome', { time: clock(x.at) }, quiet), it);
  if (unsaid || (d.when.at && apart(x.at, d.when.at) > FAR) || !fits.length) return ask(say('thatOne', { time: clock(x.at) }, quiet), it);
  return { deed: it };
}
