// Turned round once more, and with one way out: where a sentence names a PIN, a password, a one-time code or the number of a card, every word that is not on the short list below is the secret.
// No table of number words has to be whole for that, and no other list of ordinary words may let anything through: "correct horse battery staple" is four ordinary words, and "the year Amma was born plus two" is a number.
// What it costs is a sentence stopped for nothing. The list may be longer for that, and never because something has to be caught.
// A file of its own, fetched together with that list (beside.ts): nothing may import it at once but `#unread`. Whether a sentence names a secret at all is asked there, by `beside`.
import { around, type Named, UNSPACED, type Unread, WRITTEN } from './beside.ts';
import { barren, digitHomes, digitWord, tens } from './numbers.ts';

/** "Code" alone is too wide a word ("fix my code"). It names a secret beside a door, a card or a bank, when it is told what it is, or with a number in the sentence. */
const LOOSE = /^(?:codes?|code's|keycode|combo|combination|keypad|c[oó]digos?|combinaci[oó]n|combina[cç][aã]o|combinaison|\p{L}{0,14}codes?|kombination\p{L}{0,2}|codic[ei]|combinazione|parole|clave|\p{L}{0,14}kod\p{L}{0,5}|\p{L}{0,14}kode\p{L}{0,3}|koodi\p{L}{0,3}|\p{L}{2,10}koodi|код\p{L}{0,3}|קוד|הקוד|رمز\p{L}*|الرمز|كود|الكود|कोड|कूट|კოდ\p{L}*|կոդ\p{L}*|kodi|kodin|koda|kood\p{L}{0,2}|kodea|шифр\p{L}{1,2}|рамз\p{L}{0,2})$/iu;
/** It is told what it is: "the code is ...", "code: ...". */
const TOLD = /^['’]?s?\s*(?:[:=]|(?:is|are|was|hai|h|es|é|è|est|ist|lautet|to|jest|är|er|on(?! (?:the|my|a|an|our|his|her|their|your|this|that|it)(?!\p{L}))|adalah|ni|है|हैं|আছে|হল|ہے)(?![\p{L}\p{M}]))/iu;

type Is = 'figure' | 'secret' | 'maybe' | 'everyday' | 'name';
interface Bit { at: number; to: number; is: Is; number: boolean }
/** "At ten thirty", "by nine", "two hours": an hour or a length of time beside a door is no code. */
const HOURLY = /(?<![\p{L}\p{M}])(?:at|by|till|until|around|from|um|gegen|bis|a las|a la|às|à|vers|alle|jam|saa|kl|om)\s*$/iu, LENGTH = /^\s*(?:hours?|minutes?|mins?|days?|weeks?|months?|years?|times|people|ghante|minute|din|horas?|minutos?|dias|días|heures?|stunden|tage|ore|jam|baje)(?![\p{L}\p{M}])/iu;

/** "The wifi password. It is ...": the next breath says what the last one named. Dictation writes it so. */
const GOES_ON = /^\s*(?:(?:(?:so|and|now|ok|okay) )?(?:it|that|this|mine|(?:the|my) (?:new|old|other|current) one|the (?:new|old) one)(?:['’]?s been| has been|['’]?s| is| was| will be)|(?:i(?: have|['’]ve)? |we(?: have|['’]ve)? |just |now )*(?:set|changed|made|reset|switched)(?: (?:it|that|this))? to|(?:ahora )?es|(?:la|el) (?:nueva|nuevo) es|(?:agora )?é|(?:a|o) (?:nova|novo) é|c['’]est|(?:il|elle|le nouveau) est|(?:es|er|sie|das|das neue) (?:ist|lautet)|lautet|(?:quella nuova |ora )?è|(?:het|dat|hij) is|(?:det|den) (?:är|er)|to|yeh|ye|woh?|vo|ab|यह|ये|वह|वो|अब)(?![\p{L}\p{M}])/iu;
/** Where a sentence ends. "1.", "a." and "iv." stand before something in a list, and end nothing. */
export const SENTENCE = /(?<=\n)|(?<=[.!?;।။።؟。！？])(?<!(?:^|[\s(])(?:\p{Nd}{1,3}|\p{L}|[ivx]{1,4})[.।。])(?=\s|[^ -~])/iu;
export function unread(text: string, { secrets, holders }: Named): Unread[] {
  const shown = barren(text);
  const out: Unread[] = []; let from = 0, s0 = 0, h0 = 0, bare = false, open = false;
  for (const part of text.split(SENTENCE)) {
    const start = from; from += part.length; const mine: Unread[] = [], held: Unread[] = []; while (s0 < secrets.length && secrets[s0].at < from) mine.push(secrets[s0++]); while (h0 < holders.length && holders[h0].at < from) held.push(holders[h0++]); const goes = open && !mine.length ? GOES_ON.exec(part) : null; open = false; if (goes) mine.push({ at: start, to: start + goes[0].length });
    if (!mine.length && !held.length) {
      // "Wifi password. Blarg zeep." The name stands by itself, and what follows has not one word of an ordinary sentence in it.
      const ws = [...part.matchAll(/\p{Nd}+|[\p{L}\p{M}〇'’ʼ\u200c\u200d]+/gu)]; if (!ws.length) continue; const after = bare; bare = false;
      if (after && ws.length < 7 && ws.every((m) => !around().has(m[0].toLowerCase()) && !WRITTEN().some((w) => UNSPACED.test(w) && m[0].startsWith(w)))) out.push({ at: start + ws[0].index, to: start + ws[ws.length - 1].index + ws[ws.length - 1][0].length });
      continue;
    }
    bare = mine.length > 0 && [...part.matchAll(/[\p{L}\p{M}\p{Nd}]+/gu)].every((m) => { const w = m[0].toLowerCase(); return around().has(w) || mine.some((n) => start + m.index < n.to && start + m.index + m[0].length > n.at); });
    const bits: Bit[] = [], put = (a: number, b: number, is: Is, number = false) => bits.push({ at: a, to: b, is, number }), names = [...mine].sort((a, b) => a.at - b.at); let k0 = 0;
    const nameAt = (a: number, b: number): Unread | undefined => { while (k0 < names.length && names[k0].to <= a) k0++; return names.slice(k0, k0 + 3).find((n) => a < n.to && b > n.at); };
    for (const m of part.matchAll(/\p{Nd}+|[\p{L}\p{M}〇'’ʼ\u200c\u200d]+/gu)) {
      const a = start + m.index, b = a + m[0].length; if (/[\uE000\uE001\uE002]/.test(text[a - 1] ?? '')) continue; if (shown.slice(a, b).trim() === '') { put(a, b, 'everyday'); continue; }
      if (UNSPACED.test(m[0])) { cut(a, b); continue; }
      const w = m[0].toLowerCase().replace(/^['’ʼ]+|['’ʼ]+$/g, '').replace(/[’ʼ]/g, "'"), number = digitWord(w), on = around().has(w) || around().has(w.replace(/'s$/, ''));
      put(a, b, nameAt(a, b) ? 'name' : /^\p{Nd}/u.test(w) ? 'figure' : !w ? 'everyday' : on ? (number ? 'maybe' : 'everyday') : 'secret', number);
    }
    const said = bits.filter((b, i) => b.number && b.is === 'secret' && ((bits[i - 1]?.number && bits[i - 1].is !== 'name') || (bits[i + 1]?.number && bits[i + 1].is !== 'name'))), timed = said.length > 0 && said.length < 4 && (HOURLY.test(text.slice(Math.max(0, said[0].at - 8), said[0].at)) || LENGTH.test(text.slice(said[said.length - 1].to, said[said.length - 1].to + 14))), strong = !!goes || mine.some((n) => { const word = text.slice(n.at, n.to); return !LOOSE.test(word) || held.length > 0 || TOLD.test(text.slice(n.to, n.to + 12)); });
    const was = out.length;
    // Something with a lock and no word for a code: only when numbers are said beside it.
    if (!strong && (said.length < 2 || timed)) continue;
    // "Do" is a small word in English and a two in Hindi. Beside something that is on no list, or beside its like, it is a number.
    for (let i = 0; i < bits.length; i++) {
      if (bits[i].is !== 'maybe') continue; let j = i; while (bits[j + 1]?.is === 'maybe') j++; const row = bits.slice(i, j + 1);
      if (bits[i - 1]?.is === 'secret' || bits[j + 1]?.is === 'secret' || (row.length > 2 && row.map((b) => digitHomes(text.slice(b.at, b.to))).reduce((a, b) => a.filter((l) => b.includes(l))).length)) for (const b of row) b.is = 'secret';
      i = j;
    }
    for (let i = 0; i < bits.length; i++) {
      if (bits[i].is !== 'secret') continue; let j = i;
      // A small word or two between two parts of it belongs to it, and so does a figure at its side.
      for (let k = i + 1, gap = 0; k < bits.length && gap < 3 && bits[k].is !== 'name'; k++) { if (bits[k].is === 'secret') { j = k; gap = 0; } else gap++; }
      let a = i; while (bits[a - 1]?.is === 'figure') a--; while (bits[j + 1]?.is === 'figure') j++; out.push({ at: bits[a].at, to: bits[j].to, ...(told(bits[a].at) || digits(bits.slice(a, j + 1)) > 3 ? { sure: true as const } : {}) }); i = j;
    }
    // Named, and nothing of it found so far: the next breath may say it.
    open = out.length === was;
    /** "PIN: ...", "my pin is ...": the value begins right behind the word that tells it. */
    function told(at: number): boolean { return [...mine, ...held].some((n) => { const m = TOLD.exec(text.slice(n.to, n.to + 16)); return m !== null && n.to < at && !/[\p{L}\p{N}]/u.test(text.slice(n.to + m[0].length, at)); }); }
    /** How many digits can be read in it: figures, and words for numbers in any language of the table. "Forty" may stand for two of them, so a word that is ten or more counts twice. */
    function digits(row: Bit[]): number { return row.reduce((n, b) => n + (b.is === 'figure' ? b.to - b.at : b.number ? (tens(text.slice(b.at, b.to)) ? 2 : 1) : 0), 0); }
    /** A stretch without spaces: the name and the everyday words are taken out of it, and the rest is the secret. */
    function cut(a: number, b: number): void {
      const s = text.slice(a, b); let i = 0, open = -1; const end = (to: number) => { if (open >= 0) { put(a + open, a + to, 'secret', digitWord(s.slice(open, to)) || [...s.slice(open, to)].some((c) => digitWord(c))); open = -1; } };
      while (i < s.length) {
        const name = nameAt(a + i, a + i + 1); if (name) { end(i); put(a + i, Math.min(b, name.to), 'name'); i = Math.min(b, name.to) - a; continue; }
        if (/^\p{Nd}/u.test(s.slice(i, i + 2))) { end(i); let f = i; while (f < s.length && /\p{Nd}/u.test(s[f])) f++; put(a + i, a + f, 'figure'); i = Math.max(f, i + 1); continue; }
        const w = WRITTEN().find((x) => s.startsWith(x, i)); if (w && !digitWord(w)) { end(i); put(a + i, a + i + w.length, 'everyday'); i += w.length; continue; }
        if (open < 0) open = i; i++;
      }
      end(s.length);
    }
  }
  // Dozens of them in one text: then everything from the first to the last is one.
  return out.length > 40 ? [{ at: out[0].at, to: out[out.length - 1].to, ...(out.some((x) => x.sure) ? { sure: true as const } : {}) }] : out;
}
