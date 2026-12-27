// Long lists of words that are looked for in any case, in any language. With the flags `i` and `u` together a browser works out for every letter class which other letters it stands for,
// and that is most of what the first sentence of a day waits for. Text and words are both put into small letters here instead, and compared as they are. What is found is the same: test/even.test.ts goes through every letter there is.
// But for one thing nobody would miss: with `i` and `u` a Greek iota also counts as a mark, because of a sign that is written under a letter. Here it is a letter and nothing else.

/** The few letters that `i` and `u` take for another one although their own small form is a different letter: the long s, the signs for kelvin and angstrom, the sigma at the end of a word, and an iota that is written under a letter. */
const ALSO: Record<string, string> = { '\u017f': '\u0073', '\u212a': '\u006b', '\u212b': '\u00e5', '\u2126': '\u03c9', '\u03c2': '\u03c3', '\u0345': '\u03b9', '\u1fbe': '\u03b9', '\u00b5': '\u03bc', '\u03d0': '\u03b2', '\u03d1': '\u03b8', '\u03d5': '\u03c6', '\u03d6': '\u03c0', '\u03f0': '\u03ba', '\u03f1': '\u03c1', '\u03f5': '\u03b5', '\u1e9b': '\u1e61', '\u03f4': '\u03b8', '\u1e9e': '\u00df', '\u1c80': '\u0432', '\u1c81': '\u0434', '\u1c82': '\u043e', '\u1c83': '\u0441', '\u1c84': '\u0442', '\u1c85': '\u0442', '\u1c86': '\u044a', '\u1c87': '\u0463', '\u1c88': '\ua64b', '\u1fd3': '\u0390', '\u1fe3': '\u03b0', '\ufb05': '\ufb06' };
const ODD = new RegExp(`[${Object.keys(ALSO).join('')}]`, 'g');
/** Small letters, place for place: whatever is found in this stands at the same place in the text. The Turkish capital I with its dot would become two signs, and stays. */
export const small = (s: string): string => s.replace(/[^\u0130]+/g, (x) => x.toLowerCase()).replace(ODD, (c) => ALSO[c]);
/** The same for an expression. What stands behind a backslash is a sign with a meaning, and the name of a group is a name. */
export const smallSource = (s: string): string => s.replace(/\\(?:[pPku]\{[^}]*\}|k<[^>]*>|u[\da-fA-F]{4}|x[\da-fA-F]{2}|[\s\S])|\(\?<[A-Za-z]\w*>|[^\\(]+|\(/gu, (x) => (x[0] === '\\' || x[0] === '(' ? x : small(x)));

/** A text of plain letters and of signs that are no letter, no mark and no figure anywhere. In such a text "any letter" is a to z and "any figure" is 0 to 9, and to say so is ready at once, where the class of all letters of the world takes milliseconds, in each place where it stands. */
const PLAIN = /^[\t\n\r -~₹€£–—‘’“”…•·\ue000-\ue002]*$/;
/** The same expression for such a text. Nothing, when it asks for something that this does not know: then the whole one is used. */
export function plainSource(s: string, small: boolean): string | undefined {
  const letters = small ? 'a-z' : 'A-Za-z', of: Record<string, string> = { L: letters, Ll: 'a-z', Lu: small ? '' : 'A-Z', M: '', Mn: '', N: '0-9', Nd: '0-9' }; let out = '', inside = false;
  for (const [x] of s.matchAll(/\\(?:[pP]\{[^}]*\}|[\s\S])|[[\]]|[^\\[\]]+/gu)) {
    if (x === '[' && !inside) inside = true; else if (x === ']') inside = false;
    const m = /^\\([pP])\{(.*)\}$/.exec(x); if (!m) { out += x; continue; }
    const is = of[m[2]] ?? (/^Script=(?!Latin|Common|Inherited)/.test(m[2]) ? '' : undefined); if (is === undefined || (m[1] === 'P' && inside)) return undefined;
    out += inside ? is : m[1] === 'P' ? `[^${is}]` : `[${is}]`;
  }
  return out;
}

interface Seen { of: string; is: string; plain: boolean; anyCase: boolean }
const seen = (s: string, anyCase: boolean): Seen => { const is = anyCase ? small(s) : s; return { of: s, is, plain: PLAIN.test(is), anyCase }; };
/** One long text is asked for every match in it, so it is looked at once and not each time. Words in between do not push it out. */
let long: Seen = { of: '', is: '', plain: true, anyCase: true };
function look(s: string, anyCase: boolean): Seen { if (s.length < 64) return seen(s, anyCase); if (long.of !== s || long.anyCase !== anyCase) long = seen(s, anyCase); return long; }
/** An expression that is ready quickly. Used like any other one, and it finds what the same one would find as a plain RegExp. */
export class Even extends RegExp {
  private light: RegExp | undefined; private anyCase: boolean;
  constructor(source: string | RegExp, flags?: string) {
    const from = source instanceof RegExp ? source.source : source, f = flags ?? (source instanceof RegExp ? source.flags : ''), any = source instanceof Even ? source.anyCase : f.includes('i'); if (any && /\\[pP]\{L[ult]\}/.test(from)) throw new Error('in any case there are no capitals to ask for'); super(any && !(source instanceof Even) ? smallSource(from) : from, f.replace('i', '')); this.anyCase = any;
    const plain = plainSource(this.source, any); if (plain !== undefined) this.light = new RegExp(plain, this.flags);
  }
  /** Every match in a text. The built-in way makes a new expression of the same kind each time it is asked, and to make one of ours is most of the work: it was a tenth of what a sentence took. */
  override [Symbol.matchAll](s: string): RegExpStringIterator<RegExpExecArray> {
    const from = this.lastIndex, all: RegExpExecArray[] = []; if (!this.global) { const m = this.exec(s); return (m ? [m] : [])[Symbol.iterator]() as RegExpStringIterator<RegExpExecArray>; }
    for (let m = this.exec(s); m; m = this.exec(s)) { all.push(m); if (m[0] === '') this.lastIndex += (s.codePointAt(this.lastIndex) ?? 0) > 0xffff ? 2 : 1; }
    this.lastIndex = from; return all[Symbol.iterator]() as RegExpStringIterator<RegExpExecArray>;
  }
  override exec(s: string): RegExpExecArray | null {
    const { is: text, plain } = look(s, this.anyCase); let m: RegExpExecArray | null;
    if (this.light && plain) { this.light.lastIndex = this.lastIndex; m = this.light.exec(text); this.lastIndex = this.light.lastIndex; } else m = super.exec(text);
    if (!m || !this.anyCase) return m;
    // Given back as it was typed. A part of it is only right when it stands in the whole once, and nobody here asks for more.
    const typed = s.slice(m.index, m.index + m[0].length); for (let i = 1; i < m.length; i++) if (m[i] !== undefined) { const at = m[0].indexOf(m[i]); m[i] = typed.slice(at, at + m[i].length); } m[0] = typed; m.input = s; return m;
  }
}
