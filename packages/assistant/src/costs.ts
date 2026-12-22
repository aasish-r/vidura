// What a choice costs, in words. The phone's own line when no model writes one, the facts as a model is told them, and what a model's line may not do with them.
import type { Fact } from '@vidura/core';
import type { Me, Weighed } from './hands.ts';
import { COSTS, say, type Voice } from './lines.ts';
import { isName, Mask } from './mask.ts';

/** The name of the thing in a fact, out of core's wording for its kind. A test runs core's own facts through this. */
export const thingOf = (f: Fact) => f.text.replace(/^\{F\d+\}(?: an? \w+)? (?:from|less for) /, '').replace(/^(?:the )?time for (?=the )/i, '').replace(/(, moved to \{F\d+\}|, this time| would be late| is at the same hour| has no day again| (?:is|are) shorter(?: by \{F\d+\})?)$/, '');

// ---- A title, said aloud. "Mark the class 8 papers" is a note to oneself. In a sentence it is "marking the class 8 papers".

const pairs = (s: string) => new Map(s.trim().split(/\s+/).map((x) => x.split(':') as [string, string]));
const DOING = pairs('buy:buying pay:paying send:sending write:writing finish:finishing submit:submitting clean:cleaning wash:washing get:getting fix:fixing meet:meeting take:taking make:making read:reading renew:renewing cook:cooking pack:packing return:returning collect:collecting ask:asking tell:telling see:seeing prepare:preparing feed:feeding apply:applying register:registering update:updating complete:completing cancel:cancelling sign:signing learn:learning bake:baking pick:picking give:giving go:going find:finding put:putting talk:talking bring:bringing');
/** Also names of things: "water bill", "review notes". They are something to do only before "the", "my", a name and the like. */
const EITHER = pairs('call:calling phone:phoning mark:marking book:booking order:ordering review:reviewing check:checking water:watering walk:walking iron:ironing paint:painting plan:planning file:filing print:printing post:posting drop:dropping visit:visiting repair:repairing email:emailing message:messaging text:texting study:studying practise:practising practice:practising draft:drafting sort:sorting reply:replying move:moving schedule:scheduling');
const OBJECT = /^(?:the|a|an|my|our|his|her|their|your|this|that|these|those|some|up|off|out|for|with|to|about|on|all)$/i, BARE = /^(?:the|a|an|my|our|his|her|their|your|this|that|\p{Lu}?[\p{L}]+['’]s|(?:sun|mon|tues|wednes|thurs|fri|satur)day|today|tomorrow|tonight|being|time)$/iu;
const CAPITAL = /^(?:(?:sun|mon|tues|wednes|thurs|fri|satur)day|christmas|eid|diwali|holi|easter|january|february|march|april|may|june|july|august|september|october|november|december)(?:['’]s)?$/i;
export function asSpeech(title: string, me: Pick<Me, 'people' | 'places'>, hi = false): string {
  const t = title.trim(), [first, next = ''] = t.split(/\s+/), low = first.toLowerCase(), rest = t.slice(first.length), name = isName(me, first) || CAPITAL.test(first) || !/^(?:\p{Lu}?\p{Ll}+|A)$/u.test(first);
  const doing = DOING.get(low) ?? (OBJECT.test(next) || isName(me, next) ? EITHER.get(low) : undefined);
  if (/[:/|]/.test(t) || (hi && doing)) return `"${t}"`; if (doing) return doing + rest; if (hi) return t.replace(/^the /i, '');
  if (!next) return t; const plain = name ? t : low + rest; return name && /^\p{Lu}\p{Ll}/u.test(first) || BARE.test(first) || /(?<!morn|even|wedd)ing$/.test(low) ? plain : `the ${plain}`;
}

/** Money that is owed. "The hospital balance gets 9,000 less" sounds as if the debt went down. */
const OWED = /\b(balance|bills?|fees?|loans?|rent|emis?|instalments?|installments?|tuition|debts?|dues?|mortgage|insurance|premium|tax(?:es)?|hospital|card payment|overdraft|udhaar|udhar|karz\w*|kisht\w*|kiraya)\b/i;
/** "The hospital balance" is paid to the hospital, and "the card payment" to the card. */
const payee = (x: string) => x.replace(/(?<=\p{L} ?\p{L}{3,}) (?:balance|payment|dues?)$/iu, '');
/** A fact as the model is told it: the title as people say it, and money for a debt as money to pay it with. Where somebody has died, what the sale of a thing would bring is said as it is, and not as a loss. */
export function told(f: Fact, me: Pick<Me, 'people' | 'places'>, lost = false): string {
  const x = thingOf(f); if (lost && f.kind === 'less' && f.side === 'no') return f.text.replace(/ less for .*$/, ` would go to ${x}`);
  if (f.kind === 'less' && OWED.test(x)) return f.text.replace(/ less for .*$/, ` less to pay ${payee(x)} with`);
  const as = asSpeech(x, me); return /^"/.test(as) || !['moved', 'skipped', 'late', 'unplaced', 'shorter'].includes(f.kind) ? f.text : f.text.replace(x, () => as.replace(/^the /, '')).replace(/, this time$/, ', left out this once');
}
const words = (s: string) => (s.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}]{4,}/gu) ?? []).filter((w) => !/^(?:this|that|with|from|have|time|same|hour|would|could|should|when|what)$/.test(w)).map((w) => w.slice(0, 6));
/** They named both things themselves, so the clash is no news to them. What each choice loses is. */
export const theySaid = (f: Fact, said: string): boolean => { const w = words(thingOf(f)), heard = new Set(words(said)); return f.kind === 'clash' && w.length > 0 && w.every((x) => heard.has(x)); };

// ---- The phone's own line

/** Every cost that touches a person is named, and so are the three heaviest. In grief only what makes room for the day. */
export function fixedLine(w: Weighed, h: { me: Pick<Me, 'people' | 'places'> }, v: Voice, val: (f: Fact) => string, o: { said?: string; lost?: boolean } = {}): string {
  const hi = v.lang === 'hi', bare = { ...v, address: '' }, seen = new Mask(h.me as Me), person = (f: Fact) => /\b[PN]\d/.test(seen.hide(thingOf(f))), yes = w.facts.filter((f) => f.side === 'yes' && f.kind !== 'without'), no = w.facts.filter((f) => f.side === 'no');
  const clause = (f: Fact): string => {
    const x = asSpeech(thingOf(f), h.me, hi), kind = f.kind === 'less' && OWED.test(x) ? 'owed' : f.kind === 'shorter' && !f.value ? 'shorterBare' : o.lost && f.kind === 'moved' ? 'canMove' : f.kind;
    const c: { en: string; hi: string } | undefined = COSTS[kind as keyof typeof COSTS]; const many = !/^\p{Ll}+ing /u.test(x) && /[^s]s$/i.test(x.split(/ (?:for|with|of|at|in|from|before|to) |,/)[0].replace(/['’]s$/, ''));
    return (hi ? c.hi : many ? c.en.replace(/\{thing\} (moves|is|has)/, (_, y: string) => `{thing} ${{ moves: 'move', is: 'are', has: 'have' }[y]}`) : c.en).replace('{thing}', () => (kind === 'owed' ? payee(x) : x)).replace('{value}', () => (hi && f.kind === 'moved' ? val(f).replace(/ ko$/, '') : val(f)));
  };
  const join = (c: string[]) => (c.length < 2 ? c.join('') : `${c.slice(0, -1).join(', ')}${hi ? ' aur ' : c.length > 2 ? ', and ' : ' and '}${c.at(-1)}`);
  if (o.lost) { const m = yes.find((f) => f.kind === 'moved') ?? yes.find((f) => ['skipped', 'clash', 'late', 'unplaced'].includes(f.kind)); return m ? `${upper(clause(m))}.` : say(w.facts.length ? 'bothWays' : 'fitsFree', {}, bare); }
  const named = yes.filter((f, i) => i < 3 || person(f)), left = yes.length - named.length;
  // What is missed: only a person, or what a person asked for, and never the thing they have just named.
  const heard = new Set(words(o.said ?? '')), missed = no.flatMap((f) => { if (f.kind !== 'without') return [clause(f)]; const x = f.text.split(/[.,]/)[0].trim(); return person(f) && !words(x).every((y) => heard.has(y)) ? [COSTS.without[hi ? 'hi' : 'en'].replace('{thing}', () => asSpeech(x, h.me, hi).replace(/^Being /, 'being '))] : []; }).slice(0, 2);
  const out = [...(named.length ? [say('ifYes', { costs: join(named.map(clause)) }, bare)] : []), ...(missed.length ? [say('ifNo', { costs: join(missed) }, bare)] : [])];
  if (!out.length) return w.ways.length ? say(w.facts.length ? 'futuresOnly' : 'fitsFree', {}, v) : say('noPlaceFound', {}, v);
  return `${out.join(' ')}${left ? ` ${say('restBelow', {}, bare)}` : ''}`;
}
const upper = (s: string) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());

// ---- A model's line

/** Nothing moves, so nothing is said about it. In English, Hindi, and the languages the first readers met. */
const STILL = /(?<!\p{L})(?:nothing (?:else |here )?(?:has to |needs to |will |would )?(?:moves?|changes?|be moved)|(?:moves?|changes?|displaces?|shifts?|moving|changing) (?:nothing|no (?:other )?(?:plans?|days?|one|thing)|anything)|no (?:other )?(?:plans?|day|thing) (?:has to |have to |will |would )?(?:moves?|changes?)|(?:kuch|koi|kisi)(?: \p{L}+){0,3} nahi(?:n)? (?:hil|hat|badal|khisak|sarak)\p{L}*|(?:no se mueve|nada se mueve|não muda|nada muda|rien ne (?:bouge|change)|nichts verschiebt|non si sposta|nulla cambia))(?!\p{L})/iu;
/** A sentence, or the end of one, that only says that nothing moves, or that no means no ("Saying no means going without it"), is taken out, and "a no means", which nobody says, becomes "saying no means". The rest of the line stands. */
export function quiet(text: string): string {
  const line = text.replace(/\b(a) (no|yes) (?=(?:means|leaves|takes|costs|makes|would)\b)/gi, (_, a: string, w: string) => `${a === 'A' ? 'S' : 's'}aying ${w.toLowerCase()} `), all = line.match(/[^.?]+(?:[.?]+["”]?|$)\s*/g) ?? [line], keep = all.filter((s, i) => (!STILL.test(s) || /\{F\d/.test(s)) && !(i && /\b(?:going|go|be|being) without (?:it|them)[. ]*$/i.test(s) && s.split(' ').length < 9)); if (!keep.length) return line;
  return keep.map((s) => { const m = s.match(/^(.*?),? (?:and|but|aur|y|e|et|und) ([^,]*?)([.]\s*)$/u); return m && STILL.test(m[2]) && !/\{F\d/.test(m[2]) ? m[1] + m[3] : s; }).join('').trim();
}
const SAME_HOUR = /(?<!\p{L})(?:at (?:the|that) same (?:hour|time)|(?:usi|ek hi) (?:waqt|samay|time)|(?:stessa ora|misma hora|mesma hora|même heure|gleichen zeit|zelfde (?:uur|tijd)|jam yang sama|saa (?:hiyo hiyo|ileile)|aynı saatte|parehong oras))(?!\p{L})/iu;
/** What is wrong with the way a line speaks of the costs. The figures are checked elsewhere. */
export function misspoken(line: string, facts: Fact[], said: string, lost: boolean): string[] {
  const bad: string[] = [], own = line.replace(/["“][^"”]*["”]/g, '');
  if (STILL.test(own) || /\bfits?,? with(?:out)?\b|\bshorter by\b/i.test(own)) bad.push("a scheduler's words");
  for (const f of facts) if (f.kind === 'less' && OWED.test(thingOf(f)) && new RegExp(`(?<!\\p{L})(?:gets?|has|have|receives?|with|of|goes|queda con|ha|fica com|hat|a|tiene|tem) \\{${f.id}\\} (?:less|menos|in meno|a menos|weniger|de moins)(?! (?:to|towards?|for|para|per|pour|für)(?!\\p{L}))|(?:ko|mein) \\{${f.id}\\} kam (?:mil|ja)`, 'iu').test(own)) bad.push('a debt that seems to shrink');
  if (SAME_HOUR.test(own) && facts.some((f) => theySaid(f, said))) bad.push('tells them the clash they told');
  if (lost && /(?<!\p{L})(?:otherwise|or else|if not|nahi to|nahin to|warna|varna|si no|senão|se no|sinon|sonst|kama sivyo|kalau tidak)(?!\p{L})/iu.test(own)) bad.push('a price on staying away, in grief');
  return bad;
}
