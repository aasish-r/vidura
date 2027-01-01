// The plain form of a text, for looking only. Every check on numbers and secrets looks at this, so none of them has to know what a digit can look like or what can stand unseen between two.
// What nobody sees is left out, every line break, tab and space of any width is one ordinary space, every kind of digit is a digit, and letters drawn in another style are letters. It is one walk over the text, and it keeps where each piece came from, so the person's own words stay as they were typed.

/** Digits that Unicode calls symbols and gives no plain form: ⓿, ❶ to ❿, ➀ to ➉, ➊ to ➓, ⓵ to ⓾, 🄋, 🄌. */
const ROUND = new Map<string, string>([['⓿', '0'], ['🄋', '0'], ['🄌', '0'], ...[0x2776, 0x2780, 0x278a, 0x24f5].flatMap((from) => Array.from({ length: 10 }, (_, i) => [String.fromCodePoint(from + i), String(i + 1)] as [string, string])), ...Array.from({ length: 10 }, (_, i) => [String.fromCodePoint(0x24eb + i), String(i + 11)] as [string, string]), ...Array.from({ length: 9 }, (_, i) => [String.fromCodePoint(0x1369 + i), String(i + 1)] as [string, string]), ['🔟', '10']]);
/** Might anything in it look other than it is? Nearly every sentence is through here at once. */
const ODD = /[^\n\t\r -~\u00a1-\u00ac\u00ae-\u00b1\u00b4-\u00b8\u00ba-\u024f\u0370-\u052f\u0600-\u061b\u061d-\u0dff–—‘’“”…•₹€]/u;
/** What parts two words, however it is drawn: every break, every width of space, and the blank sign of braille. Not U+FEFF, which the language counts as a space and nobody sees. */
const GAP = /[\t-\r\p{Z}\u0085\u2800]/u, GAPS = /[^\S ]|\u0085| {2}/;
const UNSEEN = /[\p{Cf}\p{Default_Ignorable_Code_Point}\p{C}]/u, WRAPS = /\p{M}/u, PICTURE = /\p{Extended_Pictographic}/u, RAISED = /[⁰¹²³⁴-⁹₀-₉]/u;
/** What a letter can be put together from: accents, vowel signs, the marks of kana, and the parts of a Korean syllable. */
const APART = /[\p{M}\u1160-\u11ff]/u;
/** Scripts in which an unseen joiner is part of how a word is spelled. */
const JOINS = /[\u0600-\u0dff\u0f00-\u109f\u1780-\u17ff]/u;
export interface Plain { text: string; /** The piece of the typed text that stands behind a piece of the plain one. */ typed: (from: number, to: number) => string }
/** `lines`: this is a finished request, in which a line break parts one field from the next. In what a person says or pastes it parts nothing. */
export function plainForm(text: string, lines = false): Plain {
  if (!ODD.test(text) && !GAPS.test(text) && text.normalize('NFC') === text) return { text, typed: (a, b) => text.slice(a, b) };
  const from: number[] = [], to: number[] = []; let out = '', at = 0, last = '', tail = '';                          // last: what was seen last. tail: the end of what is written, kept apart because to cut a long text costs its whole length
  const put = (s: string, n: number) => { for (let i = 0; i < s.length; i++) { from.push(at); to.push(at + n); } out += s; tail = (tail + s).slice(-6); };
  const chars = [...text], nextSeen = (i: number) => { let j = i + 1; while (j < chars.length && j < i + 9 && (UNSEEN.test(chars[j]) || WRAPS.test(chars[j]))) j++; return chars[j] ?? ''; }; for (let i = 0; i < chars.length; i++) {
    const c = chars[i], n = c.length;
    // A letter whose accents stand apart, as in the names of files: one letter with its accent, and all of it stands behind that. Never longer than it was, so what has no sign of its own stays as it is.
    if (/\p{L}/u.test(c) && APART.test(chars[i + 1] ?? '')) { let j = i + 1, all = c; while (j < chars.length && j < i + 9 && APART.test(chars[j])) all += chars[j++]; const one = all.normalize('NFC'); if (one.length < all.length) { put(one, all.length); last = one[0]; at += all.length; i = j - 1; continue; } }
    if (GAP.test(c)) {
      // A run of them is one, and the whole run stands behind it.
      if (lines && c === '\n') { put('\n', n); last = ' '; } else if (/[ \n]$/.test(tail)) to[to.length - 1] = at + n; else { put(' ', n); last = ' '; }
    }
    else if (UNSEEN.test(c)) { if (PICTURE.test(last) || ((c === '\u200c' || c === '\u200d') && JOINS.test(last) && !/\p{N}/u.test(last))) put(c, n); }
    else if (WRAPS.test(c) && /\p{N}$/u.test(last)) { /* a ring, a key or a stroke round a digit */ }
    else {
      const round = ROUND.get(c);
      // "25 m²", "10³": a small figure behind a unit or a number is a power, unless there is a whole row of them.
      if (RAISED.test(c) && !RAISED.test(last) && /(?:\p{L}|(?<!\p{N})\p{N}{1,4})$/u.test(tail) && !/\p{N}/u.test(nextSeen(i)) && !ROUND.has(nextSeen(i))) put(c, n);
      else if (round) put(round, n);
      else if (c > '~' && (RAISED.test(c) || !/[\u00a1-\u024f\u0370-\u1fff]/u.test(c))) {
        // "⑴" and "⒈" are a one with something round it. A dash of any kind is a dash; the two that people type are known everywhere.
        const k = c.normalize('NFKC'), figure = /^\p{No}$/u.test(c) && /^[ -~]+$/.test(k) ? k.replace(/\D/g, '') : ''; put(figure || (/^[\p{Pd}\u2212]$/u.test(c) && c !== '–' && c !== '—' ? '-' : /^[ -~]+$/.test(k) || /^\p{Nd}+$/u.test(k) ? k : c), n);
      } else put(c, n);
      last = c;
    }
    at += n;
  }
  // From the first piece to the last, and what stands unseen after it goes with it.
  return { text: out, typed: (a, b) => (b <= a ? '' : text.slice(from[a], b < from.length ? Math.max(to[b - 1], from[b]) : text.length)) };
}
