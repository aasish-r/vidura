// Which dose of today somebody means who says that they took it (#69). It is the newest one whose hour has come. Before its hour, or when it is marked already, nothing is marked in silence: that is asked, with two answers and no advice.
import { fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import type { Asks, Dose, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { plain } from './meals.ts';
import { countOf, TOOK } from './taken.ts';
import { partSaid } from './which.ts';
import { whoseIs } from './whose.ts';

const mins = (at: string): number => +at.slice(-5, -3) * 60 + +at.slice(-2), apart = (a: string, b: string): number => { const d = Math.abs(mins(a) - mins(b)); return Math.min(d, 1440 - d); };
/** Further from its hour than this, another dose may be meant, or none that is on record. */
const FAR = 240;
/** Every dose of today of this medicine, whatever its records are called, the earliest first. */
const dosesOf = (d: Deed, all: Medicine[]): Dose[] => { const own = all.find((m) => m.id === d.id && m.name === d.dose), same = all.filter((m) => m.id === d.id || fold(m.name) === fold(own?.name ?? d.dose ?? '')); return [...new Map(same.flatMap((m) => m.doses ?? []).map((x) => [x.id, x])).values()].sort((a, b) => (a.at < b.at ? -1 : 1)); };
const inPart = (at: string, part: string): boolean => { const h = +at.slice(-5, -3); return part === 'morning' ? h >= 4 && h < 12 : part === 'afternoon' ? h >= 11 && h < 18 : h >= 16 || h < 4; };

/** Somebody gave it, and nobody gives a tablet to themselves: English, Hindi and Telugu in both scripts, Spanish, German, French. No native speaker has read these words. */
const GAVE = /(?<!\p{L})(?:gave|given|giving|fed|de di|de diya|de di hai|diya|di hai|khila d\w+|khilai|khilayi|khilaya|ichch?anu|icch?anu|ichesanu|ichchesanu|le (?:di|he dado)|le[hs]? di|gegeben|gab|donnee?s?)(?!\p{L})/u, TO_ME = /(?<!\p{L})(?:(?:gave|given|giving|fed) (?:it )?(?:to )?(?:me|us|myself)|(?:doctor|nurse|she|he|they|amma|mom|mum|wife|husband) gave|mujhe|muje|humein|naaku|naku|me (?:dio|dieron|ha dado)|mir|m'a donnee?)(?!\p{L})/u;
/** Whose it is, where somebody else has the same medicine (#167, C). It was given, or theirs is due and one's own is not, and nobody said who took it: whose it was is asked, theirs first. "Her" is a word and no name, so it marks nothing by itself (#86, row 5). */
function whoGot(d: Deed, said: string, h: Hands): Medicine[] | undefined {
  if (d.picked || !d.dose || whoseIs(d.dose) !== undefined) return undefined; const all = h.me.medicines ?? [], base = (n: string): string => fold(n.replace(/^.*?(?:['’]s| k[aie]) /iu, '')), theirs = [...new Map(all.filter((m) => m.at && whoseIs(m.name) !== undefined && base(m.name) === fold(d.dose!)).map((m) => [fold(m.name), m])).values()]; if (!theirs.length) return undefined;
  const p = plain(said), who = d.who?.name, of = who ? theirs.filter((m) => fold(whoseIs(m.name)!) === fold(who)) : [], fit = of.length ? of : theirs;
  const waits = (name: string): boolean => dosesOf({ ...d, id: '', dose: name }, all).some((x) => !x.took && x.at <= h.me.now), own = all.find((m) => m.id === d.id) ?? all.find((m) => fold(m.name) === fold(d.dose!)); if (!own) return undefined; if (GAVE.test(p) && !TO_ME.test(p)) return [...fit, own]; if (waits(own.name) || TOOK.test(p) || /(?<!\p{L})(?:i|my|mine|mer[aei]|maine|naa|mi|mein\w*|ich|yo|j'ai|je|ma|mon)(?!\p{L})/u.test(p)) return undefined;
  const due = fit.filter((m) => waits(m.name)); return due.length ? [...due, own] : undefined;
}
/** "Took 2 Metformin": the number that was said of this one, in its own part of the sentence. Two can be the dose, so it is marked, and the number is said back. */
const manyOf = (d: Deed, said: string): number | undefined => said.split(/[,;]|(?<!\p{L})(?:and|aur|y|e|et|und|और|మరియు)(?!\p{L}|\p{M})/iu).flatMap((s) => (plain(s).includes(plain(d.dose!).split(' ')[0]) ? countOf(s, [d.dose!])?.n ?? [] : []))[0];
/** The deed with its dose, or the question. A deed about another day, about a dose that was left out, or about a medicine without an hour today comes back as it was. */
export function doseTurn(d: Deed, said: string, h: Hands, v: Voice, unsaid = false): { deed: Deed } | { question: Asks } {
  if (d.do !== 'log' || !d.dose || d.left || d.turn || d.another || (d.when.day && d.when.day !== h.me.today)) return { deed: d };
  const got = whoGot(d, said, h), to = (m: Medicine): Deed => ({ ...d, id: m.id, dose: m.name, what: m.name, picked: true as const }); if (got) return { question: { text: say('whichOne', {}, { ...v, address: '' }), options: [...got.slice(0, 4).map((m, i) => ({ key: `o${i + 1}`, label: m.name, deeds: [to(m)] })), { key: 'leave', label: say('leaveIt', {}, v) }] } };
  const all = dosesOf(d, h.me.medicines ?? []); if (!all.length) return { deed: d };
  const now = h.me.now, clock = (at: string) => h.f.clock(at as Dose['at']), part = d.when.at ? undefined : partSaid(said), fits = part ? all.filter((x) => inPart(x.at, part)) : all, due = (list: Dose[]) => list.findLast((x) => x.at <= now) ?? list[0];
  const x = d.when.at ? [...all].sort((a, b) => apart(a.at, d.when.at!) - apart(b.at, d.when.at!))[0] : due(fits.length ? fits : all), many = manyOf(d, said), it: Deed = { ...d, ...(many ? { many } : {}), turn: { id: x.id, at: x.at } }, quiet = { ...v, address: '' };
  const ask = (text: string, yes: Deed): { question: Asks } => ({ question: { text: `${d.dose}: ${text}`, options: [{ key: 'yes', label: say('yesMedicine', {}, v), deeds: [yes] }, { key: 'no', label: say('noMedicine', {}, v) }] } });
  if (x.took) { const { turn: _, ...more } = it; return ask(say('markedAnother', { time: clock(x.at), at: clock(x.took) }, quiet), { ...more, another: true }); }
  if (x.at > now) return ask(say('stillToCome', { time: clock(x.at) }, quiet), it);
  if (unsaid || (d.when.at && apart(x.at, d.when.at) > FAR) || !fits.length) return ask(say('thatOne', { time: clock(x.at) }, quiet), it);
  return { deed: it };
}
