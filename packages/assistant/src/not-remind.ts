// "Don't remind me to call Kiran": the reminder goes, with an Undo, and no new one is made of the words (proposal 072). Read on the phone, in English only.
// A file of its own, fetched only for such a sentence. A medicine never comes here first: it has its own road (dose-said.ts), and nothing of one is ended here.
import { type Day, fold } from '@vidura/core';
import { act } from './acts.ts';
import { clocked } from './clock.ts';
import { cap, plainVoice } from './confirm.ts';
import type { Answer, Hands } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { Mask } from './mask.ts';
import { plain, REFUSED } from './remind.ts';
import { ending } from './shapes.ts';
import { nothing } from './shared.ts';
import { carryOut } from './turn.ts';

/** More was said than what the reminder is of. Nobody guesses at the rest, so nothing is changed and nothing is made. */
const MORE = /[,;:?？]|(?<!\p{L})(?:until|till|unless|if|when|while|before|after|but|because|since|except|instead|twice|only|so)(?!\p{L})/iu;
/** What the reminder is of, with the day and the hour that were said. Undefined where more was said than that. */
function heard(text: string, h: Hands): { what: string; day?: string; time?: string } | undefined {
  const rest = plain(text).replace(REFUSED, '').replace(/[.!]+$/, '').replace(/,? (?:please|pls|any ?more|again|now)$/iu, '').trim(), of = rest.match(/^(?:to|about|of|for|that|on) (?:the |my )?(.+)$/iu); if (!of || MORE.test(rest)) return undefined;
  const e = ending(clocked(of[1]), h.me.today), what = (e?.what ?? of[1]).trim(); if (e?.until || (e?.repeat && e.repeat !== 'daily')) return undefined;
  // "Milk and bread" may be one errand of that name. Otherwise two things were named, and which is which is not guessed.
  return / (?:and|or) /iu.test(what) && !h.me.open.some((o) => fold(o.name) === fold(what)) ? undefined : { what, ...(e?.day ? { day: e.day } : {}), ...(e?.time ? { time: e.time } : {}) };
}
/** The answer, or undefined where the sentence was not understood to its end. */
export async function noReminder(text: string, h: Hands, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer | undefined> {
  const x = heard(text, h); if (!x) return undefined;
  const all = await h.find(x.what, 'open'), own = new Set(h.me.own?.map(fold)), errand = (n: { id: string; name: string }) => h.me.open.some((o) => o.id === n.id) && !own.has(fold(n.name)), stays = all.filter((n) => !h.me.open.some((o) => o.id === n.id));
  // An appointment does not ring, and to want no reminder is not to call it off. It stays, and the answer says so.
  if (stays.length && !all.some(errand)) return { ...nothing(keep), state: 'done', sent, line: stays.slice(0, 3).map((n) => { const t = h.stands?.(n.id)?.turns[0]; return t ? say('staysAt', { thing: cap(n.name), when: [h.f.day(t.day as Day, { from: h.me.today }), t.at ? h.f.clock(t.at) : ''].filter(Boolean).join(', ') }, plainVoice(v)) : ''; }).filter(Boolean).join(' ') || say('kept', {}, plainVoice(v)) };
  return carryOut({ acts: [act('drop', { ...x })], unsure: 'none' }, text, { ...h, find: async (words, among) => (await h.find(words, among)).filter((n) => among !== 'open' || errand(n)) }, new Mask(h.me), v, keep, sent);
}
