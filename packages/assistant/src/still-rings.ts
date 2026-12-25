// Something was told of a medicine that rings, and nothing was changed on it: "The doctor stopped my Metformin", "I am allergic to aspirin", "Amma passed away".
// The answer says how it rings, or somebody believes that it is settled (proposal 067). Nothing ends without a tap. No list of words decides whether the line is said. No native speaker has read these words.
import { fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import { KIN, ownerOf } from './alike.ts';
import type { Answer, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { emptyBox } from './empty-box.ts';
import { ended, namedIn } from './medicine.ts';
import { clockOf, lineOf, offTill, ringsOn, same, silentTill } from './silent.ts';

const END = ['End the reminder for {thing}', '{thing} ka reminder band karein', 'Terminar el recordatorio de {thing}', 'Encerrar o lembrete de {thing}', 'Arrêter le rappel de {thing}', 'Erinnerung an {thing} beenden', 'Chiudere il promemoria di {thing}'];
const STILL = ['{thing} rings at {at} as before.', '{thing} pehle ki tarah {at} par bajegi.', '{thing} suena a las {at} como antes.', '{thing} toca às {at} como antes.', '{thing} sonne à {at} comme avant.', '{thing} klingelt wie bisher um {at}.', '{thing} suona alle {at} come prima.'];
/** "Metformin rings at 20:00 as before.", or until when it is off. It is the line of `ringsOn` without "I changed nothing.", and with all that stands behind it there. */
const ringsStill = (m: Medicine, h: Hands, v: Voice): string => {
  const off = silentTill(m, h); if (off) return offTill(m, off, h, v); const times = [...new Set(same(m, h.me.medicines ?? []).filter((y) => y.at).map((y) => clockOf(h, y.at!)))].sort().join(', ');
  return lineOf(STILL, v, { thing: m.name, at: times }) + ringsOn(m, h, v).slice(say('ringsOn', { thing: m.name, times }, v).length);
};
/** Somebody has died, said of the word right before it. Between the two only a small word may stand: "the plant Amma gave me died" is about a plant, and "Amma's sister died" about her sister. */
const DIED = "(?:died|passed (?:away|on)|is no more|expired|guzar gay[aei]|chal bas[aei]|nahi rah[aei]|muri[oó]|falleci[oó]|morreu|faleceu|est (?:morte?|d[eé]c[eé]d[eé]e?)|ist (?:gestorben|verstorben)|[eè] mort[ao]|[eè] mancat[ao])";
const SMALL = "(?:(?:has|had|have|just|sadly|suddenly|peacefully|today|yesterday|also|now|ji|last|night|this|morning|evening|a|ha|ab|aaj|kal|heute|gestern|hier|ayer|hoy|ontem|hoje|ieri|oggi)\\s+){0,4}";
/** It is not told as something that is so. */
const UNSURE = /(?<!\p{L})(?:if|when|before|until|unless|almost|nearly|not|never|dream\p{L}*|dreamt|thought|afraid|scared|fear\p{L}*|worr\p{L}*|film|movie|book|story|serial|agar|sapna|sapne)(?!\p{L})|n['’]t(?!\p{L})/iu;
/** Whose medicine still rings though they have died. The person is found by the word that names them, "mother" as well as "Amma" where they are one. */
const mourned = (said: string, meds: Medicine[]): Medicine[] => {
  const s = said.normalize('NFC'), who = [...s.matchAll(new RegExp(`(\\p{L}[\\p{L}\\p{M}]*)\\s+${SMALL}${DIED}(?!\\p{L})`, 'giu')), ...s.matchAll(/(?<!\p{L})(?:i|we)(?: have|['’]ve)? (?:just )?lost (?:my |our )?(\p{L}[\p{L}\p{M}]*)(?=\s*(?:[.,!]|$|today|yesterday|last|this|on))/giu)].map((m) => ownerOf(`${m[1]}'s tablet`)).filter((x) => x !== undefined);
  return !who.length || UNSURE.test(s) ? [] : meds.filter((m) => { const of = ownerOf(m.name); return of !== undefined && who.includes(of); });
};
const once = (all: Medicine[]): Medicine[] => [...new Map(all.map((m) => [fold(m.name), m])).values()], short = (m: Medicine): string => m.name.replace(/^(?:my )?\p{L}[\p{L}\p{M}]*(?:['’]s| k[aie]) /iu, '');
/** Is it said already, or was something done with it? A payment for it or a purchase is not a word about how it rings either. */
const touched = (a: Answer, m: Medicine): boolean => `${a.line ?? ''} ${a.question?.text ?? ''}`.toLowerCase().includes(m.name.toLowerCase()) || a.deeds.some((d) => !['remember', 'note', 'words'].includes(d.do) && (d.id === m.id || namedIn(`${d.dose ?? ''} ${d.what}`, [m]).length > 0));

/** "Metformin is finished in the box, order more": the box has ended and not the medicine, so nobody is asked whether to stop it. A word of stopping beside it counts for more. */
const EMPTY = /(?<!\p{L})(?:finish\p{L}*|over|khat[a]?m)(?!\p{L}).*(?<!\p{L})(?:box|strips?|pack\p{L}*|bottle|order|buy|get more|refill|restock|chemist|pharmacy|manga\p{L}*|khar[ie]+d\p{L}*)(?!\p{L})/iu, STOPPED = /(?<!\p{L})(?:stop\p{L}*|discontinu\p{L}*|no longer|quit|for good|for ever|course|band)(?!\p{L})/iu;
const boxEmpty = (said: string): boolean => EMPTY.test(said) && !STOPPED.test(said);

/** The answer, with how it rings behind it. A question goes before this one, so only the line is said then. */
export async function stillRings(a: Answer, said: string, h: Hands, v: Voice): Promise<Answer> {
  const meds = (h.me.medicines ?? []).filter((m) => m.at), quiet: Voice = { ...v, address: '' }, add = (line: string): Answer => ({ ...a, line: [a.line, line].filter(Boolean).join(' ') });
  const theirs = once(mourned(said, meds)).filter((m) => !a.deeds.some((d) => d.id === m.id));
  if (theirs.length) {
    const lines = theirs.map((m) => ringsStill(m, h, quiet)).join(' '); if (a.question || h.askedEnd?.(theirs.map((m) => m.id))) return add(lines);
    const deeds = meds.filter((m) => theirs.some((x) => fold(x.name) === fold(m.name))).map((m): Deed => ({ do: 'drop', what: m.name, dose: m.name, id: m.id, picked: true, when: {} }));
    return { ...a, state: 'asking', question: { text: lines, options: [{ key: 'over', sure: true, label: lineOf(END, v, { thing: theirs.map(short).join(', ') }), deeds }] } };
  }
  // An empty box: more is to be ordered, and nobody said that it ends. How it rings is always said, and nothing is asked.
  const box = emptyBox(said, meds); if (box) { const of = box.of.filter((m) => !(a.line ?? '').includes(ringsStill(m, h, quiet))); return of.length ? add(of.map((m) => ringsStill(m, h, quiet)).join(' ')) : a; }
  // Said to be left as it is, or not Vidura's to arrange: the answer has its line for that.
  if (a.near || (['nothingMarked', 'medicine'] as const).some((k) => a.line?.includes(say(k, {}, quiet)))) return a;
  // "My sister thinks Metformin is a bad idea": she stands in it and it is mine all the same, or hers. How mine rings is true either way, and nothing is asked.
  const sure = namedIn(said, meds), named = sure.length ? sure : namedIn(said.replace(new RegExp(`(?<!\\p{L})(?:${KIN})(?!\\p{L})`, 'giu'), ' '), meds), all = once(named).filter((m) => !touched(a, m)); if (!all.length || all.length > 3) return a;
  const [m] = all; if (sure.length && all.length === 1 && !a.question && ended(said, m) && !boxEmpty(said)) { const g = await import('./stops.ts').catch(() => undefined), x = g && !g.hear(said, m.name).not && g.stopSure([{ do: 'drop', what: m.name, dose: m.name, id: m.id, when: {} }], said, h, v); if (x && 'question' in x) return { ...a, state: 'asking', question: x.question }; }
  return add(all.map((x) => ringsStill(x, h, quiet)).join(' '));
}
