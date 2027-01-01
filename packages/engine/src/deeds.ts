// What a sentence becomes. A deed is already checked: every amount, day and person in it is settled, so here is only filing.
// All deeds of one sentence are laid on one draft and written as one change, so that one Undo takes them all back.
import { addDays, beforeHour, canon, type Clock, type Day, dayNo, days as daysOf, digitsOf, doseName, dow, type Effect, fold, type Happening, type Id, isDose, isMoney, isThing, isWork, mins, pick, planWeek, type Rec, type Rule, ruleOf, sameDose, spotOf, terms, type Thing, wall, type Window, WORK, goesBy } from '@vidura/core';
import { tagUnder } from './answers/tags.ts';
import { type Deed, parseAmount, type When, type Who, whoseIs } from '@vidura/assistant';
import { balanceOf, Draft, gaveBack, lastTime, moves, owedBy, sharedOut, sort, UNSORTED } from '@vidura/money';
import type { Go } from './api.ts';
import { given } from './apart.ts';
import { idsFrom } from './made-of.ts';
import { HOME, lookOn } from './look-open.ts';
import { filedFor } from './must-not.ts';
import { unsettled, warns } from './warning.ts';
import { called, mine, renamed } from './called.ts';
import { piecesOf, addressed, edited, happening, moved, ticked, title, withAmount, ownTurn } from './commands.ts';
import { inCalendar, nameOf } from './answers/rows.ts';
import { dosesOf, twice } from './doses.ts';
import { upper } from './format.ts';
import { L } from './lines.ts';
import { billName, givesWay } from './pays.ts';
import { packOf } from './place.ts';
import { planDays } from './takes.ts';
import type { Ctx } from './views/types.ts';

/** What looks whether the bank has told of a payment already. Left out: it has told of none. */
type BankTold = NonNullable<Ctx['bank']>;
type Next = Rec | { id: Id; gone: true };
/** `now` and `rest`: a correction reached the one, and not the others that were said in the same sentence. */
export interface Filed { recs: Next[]; forget: Id[]; placed?: number; left?: number; unknown?: number; cannot?: number[]; now?: string; rest?: string[]; /** A correction said what stands there already. */ same?: true; /** The bank had told of this payment before: the sum that it has, and no second entry. */ told?: { n: number; unit: string }; /** What is open between them after somebody paid back. */ settled?: { who: string; left: number; unit: string; mine?: true } }

/** A cycle to follow, by its bare name: not a bicycle ride, not a notice period. */
const CYCLE = /^(?:(?:my|mera|meri|menstrual|monthly)\s+)*(?:cycles?|periods?)$/i;
/** The first day of one, and only that. One that is late, over or hurts is a note. */
const DAY_ONE = /^(?:(?:my|the)\s+)?periods?\s+(?:(?:has|have|just)\s+)*(?:start(?:s|ed)?|began|begun|came)(?:\s+today)?$|^(?:i\s+)?(?:got|started)\s+my\s+periods?(?:\s+today)?$/i;
const PARTS: Record<NonNullable<When['part']>, Window> = { morning: { from: '07:00', to: '12:00' }, afternoon: { from: '12:00', to: '17:00' }, evening: { from: '17:00', to: '21:00' }, night: { from: '20:00', to: '23:00' } };
/** What everyday words for spending mean. A shop's name is looked up first, by what it was last time. */
const SPOKEN: [RegExp, string][] = [
  [/\b(gift|present for)\b/i, 'gift'], [/\b(rent|kiraya)\b/i, 'rent'], [/\b(lunch|dinner|breakfast|brunch|coffee|tea|chai|snacks?|food|khana|nashta|groceries|grocery|sabzi|vegetables|fruits?|milk|doodh|kirana|restaurant|cafe|café|pizza|biryani|canteen|mess|tiffin|samosas?|vada ?pav|dosa|idli|juice|swiggy|zomato|bhojanam|saap+a+du)\b/i, 'food'],
  [/\b(cab|auto|taxi|metro|bus|train|flights?|tickets? to|petrol|diesel|fuel|parking|toll|rickshaw|uber|ola|rapido)\b/i, 'travel'], [/\b(electricity|bijli|recharge|phone bill|internet|wi-?fi|broadband|gas|water|bills?|subscription|maintenance)\b/i, 'bills'],
  [/\b(films?|movies?|cinema|concert|party|drinks|picnic|play|match tickets?)\b/i, 'outings'], [/\b(clothes|kapde|shoes|shirt|jeans|dress|kurta|saree|headphones|furniture|books?)\b/i, 'shopping'], [/\b(doctor|medicines?|dawai?|pharmacy|chemist|dentist|hospital|tests?|physio)\b/i, 'health'], [/\binsurance|premium\b/i, 'insurance'],
];
const BACK = /\b(back|return(ed)?|owed?|repa(id|y)|settle[d]?|wapas|lauta\w*|udhaar|loan)\b/i;
/** Words beside a medicine's name that are no part of it, and the hours by which one of its doses is meant. No native speaker has read them. */
const NO_NAME = /^(?:the|my|one|s|am|pm|baje|uhr|w[ao]l[aie]|meri|वाली|वाला|बजे|tablets?|pills?|capsules?|medicines?|goli|dawa|dawai)$/u, AN_HOUR = /(?<![\p{L}\p{M}])(?:morning|noon|afternoon|evening|night|subah|dopahar|sh?aa?m|raat|सुबह|दोपहर|शाम|रात|mañana|tarde|noche|manhã|noite|matin|midi|soir|nuit|morgen|mittag|abend|nacht|mattina|pomeriggio|sera|notte)(?![\p{L}\p{M}])|\d ?(?:am|pm|baje|बजे|uhr)|\d:\d\d/iu;

/** `home`: the currency they live in. A payment in another one is its own line, and is never added in. */
export function file(c: Ctx, all: Deed[], from: Id, home: string, here?: Go, bank?: BankTold): Filed {
  const deeds = all.map((d) => (d.do === 'correct' && d.what && d.money ? ofTwo(c, d) : d));
  const f = new Filing(c, new Draft({ s: c.s, me: c.w.me, pack: packOf(home), today: c.today }), from, here, bank), debt = (d: Deed) => Number(!!d.owes || !!d.part || !!d.share), moves = deeds.some((d) => d.do === 'move' && d.dose), last = (d: Deed) => debt(d) + (moves && d.dose && (d.do === 'log' || d.do === 'done') ? 2 : 0); f.goes = new Set(deeds.flatMap((d) => d.replaces ?? [])); for (const d of [...deeds].sort((a, b) => last(a) - last(b))) f.one(d);   // what is owed may be a part of a payment beside it. A dose that was taken is marked after its hour is moved: the other way round it would ring once more
  // Of one medicine everything that was said is done, or nothing: half of "the evening one to ten and the morning one to eight" is another plan than anybody had.
  const not = new Set(deeds.filter((d) => !f.keepsTo(d)).map((d) => f.medicineOf(d) ?? d)), cannot = deeds.flatMap((d, i) => (not.has(f.medicineOf(d) ?? d) ? [i] : [])); return cannot.length ? { recs: [], forget: [], cannot } : f.out();
}

/** "The tea was 350", and the last sentence told of a cab and of tea: the one that is named is put right, and not the last of them under another name. */
function ofTwo(c: Ctx, x: Deed): Deed {
  const last = x.id ? c.s.get(x.id) : undefined, said = last && !isThing(last) ? last.from?.map((f) => f.id) ?? [] : []; if (!last || isThing(last) || fold(last.text ?? '') === fold(x.what)) return x;
  const named = said.flatMap((id) => c.s.witnessedBy(id)).filter((r) => !isThing(r) && !r.gone && r.effects.some((e) => e.kind === 'moves') && fold(r.text ?? '') === fold(x.what)); return named.length === 1 ? { ...x, id: named[0].id } : x;
}
/** The money of something that was weighed, filed as if it had been said: which account, which kind, and any line that has to be made for it. */
export function legsFor(c: Ctx, what: string, n: number, unit: string, from: Id, home: string): { recs: Rec[]; effects: Effect[] } {
  const f = new Filing(c, new Draft({ s: c.s, me: c.w.me, pack: packOf(home), today: c.today }), from), effects = f.legs({ do: 'spend', what, when: {} }, n, unit);
  return { recs: f.out().recs as Rec[], effects };
}

const ahead = (x: Deed): { ahead?: number } => (x.ahead === undefined ? {} : { ahead: x.ahead });
class Filing {
  private readonly c: Ctx; private readonly d: Draft; private readonly from: Id; private readonly here?: Go;
  /** The hours that another deed of this sentence puts a new one in the place of. */
  goes = new Set<Id>();
  private gone: Next[] = []; private forget: Id[] = []; private placed?: number; private left?: number; private unknown?: number;
  private readonly own: (kind: string) => Id; private told?: Filed['told']; private settled?: Filed['settled']; private readonly bank?: BankTold;
  constructor(c: Ctx, d: Draft, from: Id, here?: Go, bank?: BankTold) { this.bank = bank; this.own = idsFrom(c, from); this.c = { ...c, id: () => this.own('more') }; this.d = d; this.from = from; this.here = here; }
  /** The medicine a deed is about, as it is called on record before the deed. */
  medicineOf(x: Deed): string | undefined { const r = x.id ? this.c.s.get(x.id) : undefined, name = isDose(this.c.s, r) ? doseName(this.c.s, r!) : x.dose; return name && fold(name.trim()); }
  /** The same for a medicine. An hour that is said rings, no medicine comes to have two doses at one minute, and a correction gives none the name of another one. */
  private keepsDose(x: Deed, name: string): boolean {
    const { c } = this, w = x.when; if (onlyWhose(x)) return true; if (x.do === 'correct' && x.what && this.notItsName(x.what, name)) return false;
    // With two hours a day, other words and an hour are one of the two ("the first dose", in any language), and no new name: the other hour would be lost.
    if (x.do === 'correct' && x.what && w.at && fold(x.what.trim()) !== name && c.s.things('rhythm').filter((t) => t.state !== 'dropped' && isDose(c.s, t) && fold(doseName(c.s, t).trim()) === name && t.rule?.until !== t.rule?.from && (t.rule?.until ?? '9') >= c.today).length > 1) return false;
    const gone = new Set(this.gone.map((r) => r.id)), until = addDays(c.today, 40), open = dosesOf(c.s, name, [...c.s.things('rhythm')], [], new Set()), now = dosesOf(c.s, name, [...this.d.things('rhythm')], this.d.records(), gone); if (twice(now(c.today, until)) > twice(open(c.today, until))) return false;
    if (x.do !== 'move' && x.do !== 'correct') return true;
    // "Skip it today", then "No, tomorrow": the day that was left out would stay silent, and the other one ring as well (#86, row 27). One that was taken is not put on another day either: this one would be neither open nor marked.
    if (x.do === 'correct' && w.day) { const it = c.s.get(x.id!); if (it && !isThing(it) && it.slot && (it.state === 'skipped' || it.state === 'done') && it.when.day !== w.day && !(it.state === 'done' && !!w.at && w.at < '04:00' && w.day === addDays(it.when.day, 1))) return false; }
    // "Took it", then "No, 9 pm", at half past eight: nobody has taken it at an hour that is still to come (#86, row 48). At one at night, two is still to come as well.
    if (x.do === 'correct' && w.at) { const had = c.s.get(x.id!), is = this.d.get(x.id!), clock = c.now.slice(11, 16); if (had && !isThing(had) && had.state === 'done' && is && !isThing(is) && ((is.when.start ?? '') > c.now || (!w.day && clock < '04:00' && w.at < '04:00' && w.at > clock))) return false; }
    // An open dose that is put to an hour that is over would be silent (#86, row 19).
    if (this.d.records().some((r) => !isThing(r) && r.act === 'do' && r.state === 'planned' && !!r.when.start && r.when.start <= c.now.slice(0, 16) && isDose(c.s, r) && fold(doseName(c.s, r).trim()) === name && r.when.start !== this.wasAt(r))) return false;
    if (this.d.records().some((r) => isThing(r) && r.role === 'rhythm' && r.state !== 'dropped' && !!r.rule?.at && r.rule.from === r.rule.until && `${r.rule.from}T${r.rule.at}` <= c.now.slice(0, 16) && isDose(c.s, r) && fold(doseName(c.s, r).trim()) === name && c.s.find(r.id)?.rule?.at !== r.rule.at && !!c.s.find(r.id))) return false;
    // "Move it to 1 am", then "No, today 11 pm": one day was said, and every day's hour would be another one for good (#86, row 33).
    if (x.do === 'correct' && w.day && w.at && !x.repeat && this.d.records().some((r) => { const old = isThing(r) && r.role === 'rhythm' && r.state !== 'dropped' && isDose(c.s, r) ? c.s.find(r.id)?.rule : undefined; return !!old && old.until !== old.from && old.at !== (r as Thing).rule?.at && !(old.from > c.today && old.from === w.day); })) return false;   // its own first day, still to come, is the whole of it
    // How many are open from four in the morning to four: an hour before that is the night's of the day before.
    const nights = (all: string[]) => { const n = new Map<Day, number>(); for (const at of all) { const d = at.slice(11) < '04:00' ? addDays(at.slice(0, 10), -1) : at.slice(0, 10); n.set(d, (n.get(d) ?? 0) + 1); } return n; }, had = nights(open(c.today, until)), will = nights(now(c.today, until));
    // "10 pm today", then "Move it to 1 am", or the other way round: that night would have one too many (#86, row 26).
    if ((x.do === 'move' || !w.day) && (will.get(c.today) ?? 0) > (had.get(c.today) || 99)) return false;
    // Taken at eight, and then "Move it to 1 am": it would ring again in the same night, and somebody takes a second one (#95, f).
    if (!w.day && w.at && w.at < '04:00' && !had.get(c.today) && (will.get(c.today) ?? 0) > 0 && nights(open(c.today, c.today, true)).get(c.today)) return false;
    // "10 pm today", then "No, tomorrow 9 am": today would be silent, and tomorrow would have one too many (#86, row 21). Only where another day is named: "No, 1 am" of every day's moves no day.
    if (x.do === 'correct' && w.day && w.day !== c.today && [...had].some(([d, n]) => (will.get(d) ?? 0) < n) && [...will].some(([d, n]) => had.has(d) && n > had.get(d)!)) return false;
    // Put on a day that has a dose of its own, nothing is moved, and the day it was taken from still has its dose.
    if (x.do === 'move' && w.day && !(w.at && w.day === c.today)) { const of = new Set(this.hours(name).map((t) => t.id)); if (!this.d.records().some((r) => of.has(r.id) || (!isThing(r) && of.has(r.thing!)))) return false; }
    // Its last day stands, and none of its days is left before it: at the new hour it would never ring (#95).
    if (x.do === 'move' && w.at && !w.day && this.hours(name).some((t) => t.rule!.at === w.at && !!t.rule!.until && t.rule!.until >= c.today && t.rule!.until < until) && !now(c.today, until).some((at) => at > c.now)) return false;
    if (!w.at) return true; const has = (at?: string) => at?.slice(11) === w.at;
    // One that was taken is not moved: it would be said to ring, and the hour at which it was taken would be another one.
    if (w.day) return now(w.day, w.at < '04:00' ? addDays(w.day, 1) : w.day, x.do === 'correct' || undefined).some(has);
    if (this.hours(name).some((t) => t.rule!.at === w.at && (t.rule!.until ?? '9') >= c.today && (x.do === 'correct' || t.rule!.until !== t.rule!.from))) return true;
    // What is put right can be one dose of one day, planned or taken.
    if (x.do === 'move') return false; const it = x.id ? this.d.get(x.id) : undefined, from = addDays(c.today, -40), was = new Set(open(from, until, true)); return (!!it && !isThing(it) && it.state !== 'skipped' && has(it.when.start)) || now(from, until, true).some((at) => has(at) && !was.has(at));
  }
  /** The hour that a dose had before this sentence, its rule's where it had no record of its own. */
  private wasAt(r: Happening): string | undefined { const old = this.c.s.get(r.id); if (old && !isThing(old)) return old.when.start; const at = r.thing ? this.c.s.find(r.thing)?.rule?.at : undefined; return r.slot && at ? `${r.slot}T${at}` : undefined; }
  /** "Thyronorm", where Thyronorm 50 is another one on record, and "the morning one", which is an hour and no name. A word that two names share, a syrup or whose it is, makes them no one medicine. */
  private notItsName(what: string, name: string): boolean {
    const { c } = this, words = (x: string) => (x.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []).filter((w) => !NO_NAME.test(w)).map(fold), own = words(name), hours = new Set((what.toLowerCase().match(new RegExp(AN_HOUR, 'giu')) ?? []).map(fold)), said = words(what), within = (x: string[], y: string[]) => x.length > 0 && x.every((w) => y.includes(w)); if (fold(what.trim()) === name) return false;
    if (AN_HOUR.test(what) && said.every((w) => own.includes(w) || hours.has(w))) return true; const same = within(said, own) && within(own, said);
    return [...c.s.things('line'), ...c.s.things('rhythm')].some((t) => { if (t.state === 'dropped' || !isDose(c.s, t)) return false; const n = doseName(c.s, t), w = words(n); return fold(n.trim()) !== name && (sameDose(n, what) || (!same && (within(said, w) || within(w, said)))); });
  }
  /** A sum that is put right stands on that record, in the currency that was said, and it is still what it was (#89, proposal 039): a debt of the same person, money that came in, a balance. Else a debt or a balance would be written down as money spent. */
  private keepsSum(x: Deed): boolean {
    const { minor, currency } = x.money!, was = this.c.s.get(x.id!), is = this.d.get(x.id!), of = (r: Rec | undefined): Effect[] => (!r ? [] : isThing(r) ? r.does ?? [] : r.effects.length ? r.effects : this.c.s.find(r.thing)?.does ?? []), legs = of(is).filter((e) => e.kind === 'moves');
    if (is && isThing(is) && is.target?.value === minor && is.line?.unit === currency) return true;
    if (was && isThing(was) && was.role === 'goal' && this.d.records().some((r) => isThing(r) && r.role === 'line' && r.parent === was.id && r.line?.unit === currency && r.target?.value === minor)) return true;   // its figure, which stands on the line under it
    // Words that hold a number, "the rent is 9500": the words were put right, and no sum stands on them.
    if (is && isThing(is) && ['known', 'note', 'task'].includes(is.role) && !is.does?.length && x.what && this.d.records().some((r) => isThing(r) && r.role === is.role && r.state !== 'dropped' && (r.name === upper(x.what) || r.text === x.what))) return true;
    if (is && isThing(is) && ['note', 'task', 'goal'].includes(is.role) && !is.does?.length && this.d.records().includes(is) && (is.text ?? is.name).includes(figure(x.money!)) && (!x.what || (!!was && isThing(was) && wordsOf(was) === wordsOf(is)))) return true;   // the sum stands in its words
    if (!legs.some((e) => e.unit === currency && Math.abs(e.n!) === minor)) return false;
    // Nothing that it was may be lost. Something can come to it: a price to a dinner, a friend's share, also when it is the whole. Which account a purchase left does not count, and who owes it may change with a name.
    const what = (r: Rec | undefined) => of(r).filter((e) => e.kind !== 'uses' && e.kind !== 'serves').map((e) => { const l = this.d.thing(e.thing), k = l?.line?.kind; return [e.kind, k, Math.sign(e.n ?? 0), k === 'loan' && !x.who ? l?.about : ''].join(); }), now = what(is), had = what(was), bought = had.some((k) => k.startsWith('moves,spend')); return had.every((k) => now.includes(k) || (bought && (!/^moves,(?:spend|loan|income|fund)/.test(k) || (k.startsWith('moves,spend') && now.some((x) => x.startsWith('moves,loan,1'))))));
  }
  /** Would the records hold what this deed claims, once it is filed? Only what changes something that is there, and everything about a medicine. An answer that says more than the records is worse than none. */
  keepsTo(x: Deed): boolean {
    if (this.mixes(x)) return false;
    const dose = this.medicineOf(x); if (dose) return this.keepsDose(x, dose); if ((x.do !== 'move' && x.do !== 'correct') || !x.id) return true; const w = x.when, all = [...this.d.records()], gone = new Set(this.gone.map((r) => r.id));
    const there = [x.id, ...this.c.s.touching(x.id).filter((h) => h.act === 'do' && h.thing === x.id).map((h) => h.id)].flatMap((id) => (gone.has(id) ? [] : [all.find((r) => r.id === id) ?? this.c.s.get(id)])).filter((r): r is Rec => !!r), recs = [...all, ...there], rules = recs.flatMap((r) => (isThing(r) && r.rule ? [r.rule] : [])), days = recs.flatMap((r) => (isThing(r) ? [] : [r.when]));
    if (x.do === 'correct' && this.stayed) return false;
    // "It was Arjun, not Kiran", of a note in which nobody here knows a Kiran: the note says Kiran still.
    const whom = x.do === 'correct' && x.who ? this.c.s.find(x.id) : undefined; if (whom?.role === 'note' && (this.d.thing(whom.id)?.text ?? '') === (whom.text ?? '')) return false;
    if (x.do === 'correct' && x.money && !this.keepsSum(x)) return false;
    // A note with a sum in it is the only place where that sum stands. One word that is put right never takes the place of all of them.
    const note = x.do === 'correct' && x.what && !x.on ? this.c.s.find(x.id) : undefined, now = note && this.d.get(note.id); if (note?.role === 'note' && now && isThing(now) && (note.text ?? note.name).match(FIGURE) && wordsOf(note) !== wordsOf(now) && !/\d/.test(x.what)) return false;
    if (x.repeat) return all.some((r) => isThing(r) && !!r.rule && (!w.at || r.rule.at === w.at));
    if (x.do === 'move' && !(w.day && w.at && all.some((r) => !isThing(r) && r.state === 'planned' && r.when.start === wall(w.day!, w.at!))) && ownTurn(this.c, x.turns?.length === 1 ? x.turns[0] : x.id, w.day)) return all.some((r) => !isThing(r) && r.state === 'skipped');   // that day has its own turn, which stands
    if (w.day && !days.some((h) => h.day === w.day)) return false;
    if (w.at && !days.some((h) => h.start?.slice(11) === w.at) && !rules.some((r) => r.at === w.at)) return false;
    if (!w.day && !w.at && !w.part && (w.week || w.month) && !all.some((r) => isThing(r) && !!(r.needs?.notBefore ?? r.due))) return false;
    if (x.do === 'correct' && x.who) { const who = x.who.self ? this.c.w.me : this.person(x.who); return !!who && recs.some((r) => r.about === who); }
    return true;
  }
  out(): Filed { return { recs: [...this.d.records(), ...this.gone], forget: this.forget, ...(this.placed !== undefined ? { placed: this.placed, left: this.left ?? 0, ...(this.unknown ? { unknown: this.unknown } : {}) } : {}), ...(this.rest.length ? { now: this.now ?? '', rest: this.rest } : {}), ...(this.same ? { same: true as const } : {}), ...(this.told ? { told: this.told } : {}), ...(this.settled ? { settled: this.settled } : {}) }; }
  private rest: string[] = []; private now: string | undefined;

  /** Every new record names the sentence it came from. One that was there already gains it as one more witness. */
  /** An event of the person's calendar. Whatever a sentence was read as, its record is not written to: it is changed in the calendar (#140). */
  private notMine(id: Id): boolean { const r = this.c.s.get(id); return !!r && !isThing(r) && inCalendar(r); }
  private put(r: Next): void { if (this.notMine(r.id)) return; if ('gone' in r) this.gone.push(r as { id: Id; gone: true }); else { const w = (r as Rec).from ?? []; this.d.set(w.some((x) => x.id === this.from) ? r as Rec : { ...r as Rec, from: [...w, { id: this.from, as: 'said' }] }); } }
  /** Changes to what is there keep their own witnesses: it was not this sentence that made them. */
  private change(rs: Next[]): void { for (const r of rs) if (this.notMine(r.id)) continue; else if ('gone' in r) this.gone.push(r as { id: Id; gone: true }); else this.d.set(r as Rec); }
  private get mine() { return { by: this.c.w.me, via: 'said' as const }; }
  private thing(role: Thing['role'], name: string, more: Partial<Thing> = {}): Thing { return { id: this.own(role), role, name, ...this.mine, made: this.c.now, ...more }; }
  private hap(more: Partial<Happening> & Pick<Happening, 'when'>): Happening { return { id: this.own('do'), act: 'do', ...this.mine, state: more.when.day <= this.c.today ? 'done' : 'planned', effects: [], ...more }; }

  one(given: Deed): void {
    const t = given.dose === undefined && given.id && ['move', 'drop', 'done'].includes(given.do) ? this.c.s.find(given.id) : undefined, x: Deed = t && isDose(this.c.s, t) ? { ...given, dose: doseName(this.c.s, t) } : given;
    if (x.replaces && x.money && x.repeat && !x.dose && this.payInstead(x)) return;
    switch (x.do) {
      case 'spend': case 'receive': case 'lend': case 'borrow': this.money(x); break;
      case 'task': this.task(x); break;
      case 'event': if (x.when.at && x.dose) this.medicine(x); else if (x.when.day || x.repeat) this.event(x); else this.task(x); break;
      case 'move': this.move(x); break;
      case 'done': this.done(x); break;
      case 'drop': this.drop(x); break;
      case 'log': this.log(x); break;
      // Counted already under that name: it goes on, and there is no second count of it.
      case 'track': { const m = this.measure(x), has = [...this.d.things()].some((t) => t.role === 'line' && t.id !== m.id && t.state !== 'dropped' && !t.with && t.line?.unit === m.line!.unit && t.line.shape === m.line!.shape && t.about === m.about && fold(t.name) === fold(m.name)); if (has) this.same = true; else this.put(m); break; }
      case 'goal': this.goal(x); break;
      case 'remember': this.remember(x); break;
      case 'forget': if (x.id) this.forget.push(x.id); break;
      case 'correct': this.correct(x); this.reads(x); break;
      case 'note': {
        // "Add to this note": the words go under what is there.
        const h = this.here, open = h?.to === 'note' ? this.c.s.find(h.id) : undefined; if (open?.role === 'note') { this.change([{ ...open, text: [open.text ?? open.name, x.what.trim()].join('\n\n') }]); break; }
        const g = this.goalHere(), at = this.here, w = at?.to === 'notes' ? tagUnder(this.c, at.filter) : undefined; this.put(this.thing('note', title(upper(x.what.trim())), { text: x.what.trim(), ...(g ? { parent: g } : {}), ...(w ? { tagWords: [w] } : {}) })); break; }
      case 'who_is': { const t = this.c.s.find(x.who?.id); if (t?.role === 'person') this.change([{ ...t, text: x.what }]); break; }
      case 'address': this.change([addressed(this.c, x.what)]); break;
      case 'plan_day': case 'plan_week': this.plan(x); break;
      case 'words': break;                                                       // the sentence itself is the record
    }
  }

  /** Of two people with that name nobody can say which. Then the name stays in the words, and it is never taken for one's own. */
  private remember(x: Deed): void {
    const text = x.what.trim(), named = x.who && !x.who.self ? this.person(x.who, true) : undefined, said = this.c.s.get(this.from), whole = said && !isThing(said) ? said.text ?? '' : '';
    // "He is allergic to penicillin", and no reader says who. He is somebody else, and what is known of him is nobody's until that is settled. It stands as it was said, and it is about that sentence.
    const he = !x.who && !!whole && !filedFor(this.c, text, whole).some((p) => p === this.c.w.me || p === 'any'), of = named ?? (x.who && !x.who.self ? undefined : he ? undefined : this.c.w.me);
    const own = he && !unsettled(text) ? whole.replace(/^(?:please )?(?:remember|note|yaad rakh\p{L}*)(?: that| ki)?[ ,:]+/iu, '') : text; this.put(this.thing('known', of ?? he ? upper(own) : `${x.who!.name}: ${upper(text)}`, { about: of ?? this.from }));
  }
  // ---- who and where
  /** A person already on the list, or a new one when they matter to the record: money owed, or a fact about them. */
  private person(who: Who | undefined, make = false): Id | undefined {
    if (!who || who.self) return undefined;
    if (who.id) { const p = this.d.thing(who.id); if (p?.role === 'person' && /\s/.test(who.name) && fold(who.name).startsWith(`${fold(p.name)} `)) this.change([{ ...p, name: upper(who.name) }]); return who.id; }   // they said that Kiran Rao is this Kiran
    const said = who.name.toLowerCase(), people = [...this.d.things()].filter((t) => t.role === 'person' && t.id !== this.c.w.me), exact = people.find((t) => t.name.toLowerCase() === said), first = exact ? [exact] : people.filter((t) => t.name.toLowerCase().split(' ')[0] === said);
    if (first.length) return first.length === 1 ? first[0].id : undefined;         // two people are called Kiran: tied to neither, and never a third
    if (!make && (who.unsure || !/^\p{Lu}/u.test(who.name))) return undefined;       // a word that was heard wrongly must not stand among the people for good
    const p = this.thing('person', upper(who.name)); this.put(p); return p.id;
  }
  private goalHere(): Id | undefined { const h = this.here, at = this.c.s.find(h && 'id' in h ? h.id : h?.to === 'notes' ? h.filter : undefined); return at && (at.role === 'goal' || at.role === 'project') ? at.id : undefined; }
  /** Said on a goal's page it belongs to the goal; in the list under a tag it has that tag; on the page of a task at work it is work too. Said anywhere else it has none. */
  private under(what = ''): Pick<Thing, 'parent' | 'tagWords'> {
    const h = this.here, g = this.goalHere(); if (g) return { parent: g };
    const w = h?.to === 'tasks' ? tagUnder(this.c, h.filter) : undefined; if (w) return { tagWords: [w] };
    // Told on the page of a look at work, as what else is promised: that is work too, unless its words say otherwise. What is for somebody by name is work also in a kitchen.
    const l = h?.to === 'turn' ? lookOn(this.c, h.id) : undefined, more = !!l && !l.wants.every((x) => x.home) && (!HOME.test(what) || /(?<!\p{L})(?:for|para|pour|für|per|ke liye) (?:the )?\p{Lu}/u.test(what));
    return more || (h?.to === 'task' && isWork(this.c.s.find(h.id))) ? { tagWords: [WORK] } : {};
  }

  // ---- when
  /** Something that comes again, without the days that were left out: each of them stands on record as left out, so that it can be put back. */
  private again(t: Thing, x: Deed): void {
    this.put(t); for (const [a, b] of x.but ?? []) for (const day of daysOf(t.rule!, a, b)) this.put({ id: `${t.id}@${day}`, act: 'do', ...this.mine, thing: t.id, slot: day, state: 'skipped', effects: [], when: { day, ...(t.rule!.at ? { start: wall(day, t.rule!.at) } : {}) } });
  }
  private rule(x: Deed): Rule {
    // An hour that has passed today begins tomorrow: nobody missed what they had not asked for yet.
    const w = x.when, late = !w.day && !!w.at && wall(this.c.today, w.at) <= this.c.now, next = addDays(this.c.today, 1), from = w.day ?? (late ? wall(next, w.at!) <= this.c.now ? addDays(next, 1) : next : this.c.today), minutes = this.minutes(w), at = { ...(w.at ? { at: w.at } : {}), ...(minutes ? { minutes } : {}) };   // a last day that was said is kept: "until 31 March" is not for ever
    return { ...ruleOf(x, from), ...at };
  }
  /** When it was, on a day as lived: "at ten past midnight", said at 00:18, is ten minutes ago and not a day. */
  private at(day: Day, clock: Clock): string { const next = wall(addDays(day, 1), clock); return day === this.c.today && clock < '04:00' && next <= this.c.now ? next : wall(day, clock); }
  private minutes(w: When): number | undefined { if (!w.at || !w.untilAt) return undefined; const n = mins(w.untilAt) - mins(w.at); return n > 0 ? n : n + 1440; }
  /** What was said about time without naming a day. "This week" is a week to do it in, and the last day of it is the last day. */
  private limits(w: When): Partial<Thing> {
    const first = w.week ?? (w.month ? `${w.month}-01` : undefined), last = w.untilDay ?? (w.week ? addDays(w.week, 6) : w.month ? addDays(`${addDays(`${w.month}-28`, 4).slice(0, 8)}01`, -1) : undefined);
    const needs = { ...(first && first > this.c.today ? { notBefore: wall(first, '00:00') } : {}), ...(w.part ? { windows: [PARTS[w.part]] } : {}) };
    return { ...(last && (!w.day || (w.untilDay && w.untilDay > w.day)) ? { due: { day: last } } : {}), ...(Object.keys(needs).length ? { needs } : {}) };
  }

  // ---- things to do
  private task(x: Deed): void {
    // One without an hour would never ring, and no hour is made up here: it is asked for before it comes this far.
    if (x.when.at && x.dose) { this.medicine(x); return; }
    const w = x.when, who = this.person(x.who), base = { ...this.under(x.what), ...(who ? { about: who } : {}) };
    const does = x.money ? { does: this.legs(x, x.money.minor, x.money.currency) } : {};
    if (x.repeat) { this.again(this.thing('rhythm', upper(x.what), { ...base, ...does, ...(x.note ? { text: x.note } : {}), ...ahead(x), give: 'move', rule: this.rule(x) }), x); return; }
    const minutes = this.minutes(w) ?? x.work?.n, t = this.thing('task', upper(x.what), { ...base, ...does, ...this.limits(w), state: 'open', ...(minutes ? { minutes } : {}), ...(x.concentrate ? { concentrate: true } : {}), ...(x.byPlace?.guessed ? { guessed: ['at'] } : {}) }); this.put(t);   // no length was said: none is written, and it is asked (takes.ts)
    if (w.day) this.put(this.hap({ id: `plan:${t.id}`, thing: t.id, state: 'planned', ...ahead(x), when: { day: w.day, ...(w.at ? { start: wall(w.day, w.at), ...(minutes ? { minutes } : {}) } : {}) }, ...this.byPlace(x) }));
  }
  /** The place that may bring it forward. It is made once and found again. Only the phone it was said on rings it; said on a page, any phone does. */
  private byPlace(x: Deed): Partial<Happening> {
    const p = x.byPlace, { c } = this; if (!p || !x.when.at) return {}; let t = (p.id ? c.s.find(p.id) : undefined) ?? ((all) => all.find((x) => !!spotOf(x)) ?? all[0])([...c.s.things('place')].filter((x) => x.name === p.name));
    if (!t || t.role !== 'place') { t = this.thing('place', p.name, p.asks ? { asked: 1 } : {}); this.put(t); } else if (p.asks && !spotOf(t)) this.change([{ ...t, asked: (t.asked ?? 0) + 1 }]);
    return { byPlace: { place: t.id, on: p.on, from: beforeHour(p.from ?? c.now, wall(x.when.day ?? c.today, x.when.at), !!p.from), ...(c.place.kind === 'phone' ? { phone: c.s.device } : {}) } };
  }
  /** Something to take: a line that counts the doses, and the hours it is due. It has its own answer to "did I take it?", and clearing a day never clears it.
   *  One evening's tablet is the same thing for one day, so that it too rings twice and shows no name. */
  /** A medicine at another hour from now on. Is that hour over for today, and today's dose still to come? Then today's stays where it is: it would neither ring at the old hour nor at the new one. An hour before four in the morning is this night's, and rings, where it has a dose tomorrow: a weekly one would lose its week. */
  private atHour(r: Thing, rule: Rule): void {
    const { c } = this, open = c.s.between(c.today, c.today).find((h) => h.act === 'do' && h.thing === r.id && h.state === 'planned' && !!h.slot && !!h.when.start), next = addDays(c.today, 1), over = !!rule.at && (rule.at >= '04:00' || (!!open && open.when.start! > c.now && !c.s.between(next, next).some((h) => h.act === 'do' && h.thing === r.id && h.state === 'planned' && !!h.slot))) && wall(c.today, rule.at) <= c.now;
    // One that has rung already and is not marked: it is written down where it goes, with the hour it leaves, so that the notice on the screen can go and "Taken" on it still finds it.
    const kept = !open || open.moves?.length ? [] : over ? [{ ...open }] : open.when.start! <= c.now && rule.at ? moved(c, open.id, c.today, rule.at) : [];
    this.change([...kept, { ...r, rule }]);
  }
  private medicine(x0: Deed): void {
    if (x0.resumes) { const tonight = x0.when.day === this.c.today && x0.when.at ? this.tonight(x0.dose!, x0.when.at) : undefined; for (const t of this.hours(x0.dose!)) { if (x0.goesOn && t.rule!.until && t.rule!.until !== t.rule!.from) { const { until: _, ...on } = t.rule!; this.put({ ...t, rule: on }); } this.lift(t.id, this.c.today, tonight); } return; }
    const { c } = this, name = (x0.dose || x0.what).trim(), x = x0, day = x.when.day ?? c.today;
    const there = [...this.d.things()].find((t) => t.role === 'line' && t.line?.unit === 'dose' && t.state !== 'dropped' && sameDose(t.name, name)), rule: Rule = x.repeat ? { ...this.rule(x), ...(x.when.untilDay ? { until: x.when.untilDay } : {}) } : { freq: 'day', from: day, until: day, at: x.when.at, minutes: 60 };
    // Said twice, it is one medicine: the same hours are not written down a second time, or it would ring for two.
    const facts = (r: Rule) => canon({ freq: r.freq, every: r.every ?? 1, on: [...r.on ?? []].sort(), monthDay: r.monthDay ?? null, at: r.at ?? null, until: r.until ?? null }); const from = rule.from > c.today ? rule.from : c.today, had = rule.until !== rule.from ? undefined : this.hours(name).find((t) => facts(t.rule!) === facts(rule) && t.rule!.from <= rule.from);
    // Set again, and some of its days had been stopped: from the day that is said they ring again, or the week that was left out would stay silent behind "every day".
    // One for tonight alone that was put to ten meanwhile, and now nine is said again: it goes back to nine, further down. "Today at 21:00" was the answer, and it rang at ten.
    const away = !!had && this.waiting(name, day).some((h) => h.thing === had.id && h.when.start !== wall(day, rule.at!));
    if (had && !away) { this.lift(had.id, from); return; }
    // One medicine at one hour is one record. It stands with another last day, or without one: that day is put right, and what was left out rings again. A second record beside it would ring for two, and a mark would close only one.
    const stands = x.repeat ? this.hours(name).find((t) => (t.rule!.until ?? '9') >= c.today && t.rule!.until !== t.rule!.from && facts({ ...t.rule!, until: undefined }) === facts({ ...rule, until: undefined }) && t.rule!.from <= rule.from) : undefined; if (stands) { const { until: _, ...on } = stands.rule!; if (stands.rule!.until !== rule.until) this.put({ ...stands, rule: { ...on, ...(rule.until ? { until: rule.until } : {}) } }); this.lift(stands.id, from); return; }
    // The same medicine at the same hour, and now on other days: the rule is changed. A second one beside it would go on ringing on the day that was just left out.
    // "Instead of 21:00": that very hour goes, and its record goes on with the new one, so that what was taken stays with it.
    const old = x.replaces ? this.hours(name).find((t) => t.id === x.replaces) : undefined; if (old) { this.atHour(old, rule); return; }
    const also = (t: Thing) => t.rule!.at === rule.at && (t.rule!.until ?? '9') >= c.today && t.rule!.until !== t.rule!.from, same = x.days ? this.hours(name).find(also) : undefined; if (same) { this.put({ ...same, rule }); return; }
    // Some days, and now every day, for good: one record. What was left out rings again, and a dose of today that nobody has marked stays. Another hour of the same sentence that takes this one's place is not touched.
    const every = x.repeat === 'daily' && !x.days && !x.but?.length && !rule.until, some = every ? this.hours(name).filter(also) : []; if (some.length === 1 && !this.goes.has(some[0].id)) { const t = some[0], due = daysOf(t.rule!, c.today, c.today).length > 0; this.put({ ...t, rule: { ...rule, from: due ? c.today : rule.from } }); this.lift(t.id, rule.from); return; }
    // One evening's, and now every evening's: that evening is one of them, and not a second dose beside it. Taken or moved already, it stays, and the others begin the day after.
    if (every) for (const t of this.hours(name).filter((t) => t.rule!.until === t.rule!.from && t.rule!.at === rule.at && t.rule!.from >= rule.from)) { if (!c.s.touching(t.id).some((h) => h.act === 'do' && !!h.slot)) this.change([{ ...t, state: 'dropped', closed: c.now }]); else if (t.rule!.from === rule.from) rule.from = addDays(rule.from, 1); }
    // Its dose of that day, at another hour: the one that is there is put there. A second one beside it would be a double dose.
    const due = x.repeat ? undefined : this.nearest(this.waiting(name, day), x.when.at); if (due) { if (due.when.start !== wall(day, x.when.at!)) this.change(moved(c, due.id, day, x.when.at)); return; }
    // The line gains this sentence as a witness, also when it was there: an Undo of the first sentence must not take it from under the second.
    // Somebody else's: the person stands on both records, and the medicine keeps the name with the owner in it.
    const own = whoseIs(name), who = this.person(x.who ?? (own ? { name: upper(own) } : undefined)), about = who && who !== c.w.me ? { about: who } : {};
    const line = there ?? this.thing('line', upper(name), { ...about, page: 'body', line: { unit: 'dose', shape: 'sum', kind: 'body' } }); this.put(line);
    this.put(this.thing('rhythm', line.name, { ...about, serves: line.id, give: 'skip', rule, does: [{ thing: line.id, kind: 'reads', n: 1, unit: 'dose' }] }));
  }
  /** What was left out of this one and is still to come, from that day on, is due again, at the hour that it has now: its record goes, and the rule shows the day as if it had never been touched. One that was put at an hour of its own keeps it. `but`: has been seen to. */
  private lift(id: Id, from: Day, but?: Id): void { const { c } = this; this.change(c.s.touching(id).filter((h) => h.id !== but && h.thing === id && h.act === 'do' && h.state === 'skipped' && !!h.slot && h.when.day >= from && (h.when.start ?? h.when.day) > c.now).map((h) => (h.moves?.length ? { ...h, state: 'planned' as const } : { id: h.id, gone: true as const }))); }
  /** Begun again, and today's at another hour, in one change: the dose of today that was left out nearest to that hour is due then. */
  private tonight(name: string, at: Clock): Id | undefined {
    const { c } = this, of = new Set(this.hours(name).map((t) => t.id)), start = wall(c.today, at), h = start > c.now ? this.nearest(c.s.between(c.today, c.today).filter((x) => x.act === 'do' && x.state === 'skipped' && !!x.slot && of.has(x.thing!)), at) : undefined; if (!h) return undefined;
    this.change([{ ...h, state: 'planned', when: { ...h.when, start }, ...(h.when.start === start ? {} : { moves: [...(h.moves ?? []), { from: h.when, at: c.now, by: c.w.me }] }) }]); return h.id;
  }
  /** Everything that repeats for a medicine of that name, on whichever device it was written down. With no name: for all of them. */
  private hours(name: string): Thing[] { return [...this.d.things()].filter((t) => t.role === 'rhythm' && t.rule && t.state !== 'dropped' && isDose(this.c.s, t) && (!name || sameDose(doseName(this.c.s, t), name) || sameDose(t.name, name))); }
  private waiting(name: string, day: Day): Happening[] {
    // The dose of half past midnight is on the calendar's next day, and at 00:40 it is the one that was taken.
    const of = new Set(this.hours(name).map((t) => t.id)), { c } = this, next = addDays(day, 1), night = day === c.today && c.now.slice(0, 10) === next ? c.s.between(next, next).filter((h) => !!h.when.start && h.when.start <= c.now) : [];
    return [...night, ...c.s.between(day, day)].filter((h) => h.act === 'do' && h.state === 'planned' && !!h.slot && of.has(h.thing!));
  }
  /** Of several that day, the one that is meant: nearest to the hour that was said, else the last one that was due, else the next. */
  private nearest(hs: Happening[], at?: string): Happening | undefined {
    const m = (h: Happening) => mins(h.when.start?.slice(11) ?? '00:00'), due = hs.filter((h) => (h.when.start ?? h.when.day) <= this.c.now).sort((a, b) => (a.when.start ?? a.when.day).localeCompare(b.when.start ?? b.when.day));
    return at ? [...hs].sort((a, b) => Math.abs(m(a) - mins(at as Clock)) - Math.abs(m(b) - mins(at as Clock)))[0] : due.at(-1) ?? hs[0];
  }
  /** Taken, or left out: a plain record of what the person says happened. True when it was one of the doses, or a medicine for when it is needed. */
  private dose(x: Deed): boolean {
    const { c } = this, w = x.when, day = this.lived(x), all = this.waiting(x.dose!, day);
    // Which one it is was decided before it came here. With no name nothing is marked, which is the safe side.
    if (!x.dose) return false; if (x.another) return this.oneMore(x, day);
    // Which hour was settled with the person's own words. If another device marked just that one meanwhile, there is nothing left to mark, and no other dose takes its place.
    if (x.turn) { const it = happening(c, x.turn.id); if (it?.state === 'done' && !x.left) return true; if (it?.state === 'done') { this.change(ticked(c, it.id, false).map((r) => (isThing(r) ? r : { ...r, state: 'skipped' }))); return true; } if (it) { this.change(x.left ? [{ ...it, state: 'skipped' }] : ticked(c, it.id, true).map((r) => (isThing(r) ? r : { ...r, ...(x.many ? { effects: r.effects.map((e) => (e.unit === 'dose' ? { ...e, n: x.many! } : e)) } : {}), ...(w.at ? { when: { ...r.when, start: this.at(day, w.at) } } : {}) }))); return true; } }
    // One that is far ahead is not marked by a word about now: the tablet of the evening would fall silent. What nobody took is over.
    const ms = (at: string) => Date.parse(`${at.slice(0, 16)}:00Z`), till = ms(w.at ? this.at(day, w.at) : c.now) + (x.left ? 0 : 240 * 60_000), h = this.nearest(day < c.today ? all : all.filter((o) => ms(o.when.start ?? wall(o.when.day, '00:00')) <= till), w.at);
    if (h) { this.change(x.left ? [{ ...h, state: 'skipped' }] : ticked(c, h.id, true).map((r) => w.at && !isThing(r) ? { ...r, when: { ...r.when, start: this.at(day, w.at) } } : r)); return true; }
    if (x.left || this.hours(x.dose!).some((t) => !t.rule!.until || t.rule!.until >= day)) return false; return this.oneMore(x, day);
  }
  /** Taken beside the hours: when it was needed, or once more, because the person said so. It is counted, and no dose of the day is marked by it. */
  private oneMore(x: Deed, day: Day): boolean {
    const { c } = this, w = x.when, line = [...this.d.things()].find((t) => t.role === 'line' && isDose(c.s, t) && t.state !== 'dropped' && sameDose(t.name, x.dose!)); if (!line) return false;
    this.put(this.hap({ text: line.name, state: 'done', effects: [{ thing: line.id, kind: 'reads', n: 1, unit: 'dose' }], when: { day, ...(w.at ? { start: this.at(day, w.at) } : day === c.today ? { start: c.now } : {}) } })); return true;
  }
  private event(x: Deed): void {
    const w = x.when, who = this.person(x.who), about = who ? { about: who } : {}, name = upper(x.what), day = w.day ?? this.c.today, minutes = this.minutes(w);
    if (x.repeat) { this.again(this.thing('rhythm', name, { ...about, ...(x.note ? { text: x.note } : {}), ...ahead(x), give: 'fixed', rule: this.rule(x) }), x); return; }
    const effects = x.money ? this.legs(x, x.money.minor, x.money.currency) : [];
    // Several days are one record a day, so that each can be moved or taken off by itself. They are still one change.
    const n = w.untilDay && w.untilDay > day ? Math.min(60, dayNo(w.untilDay) - dayNo(day)) : 0;
    for (let i = 0; i <= n; i++) { const d = addDays(day, i), start = w.at && !i ? wall(d, w.at) : undefined, over = start ? start.localeCompare(this.c.now) < 0 : d < this.c.today; this.put(this.hap({ text: name, give: 'fixed', ...about, ...(i ? {} : ahead(x)), state: over ? 'done' : 'planned', effects: i ? [] : effects, when: { day: d, ...(start ? { start, ...(minutes ? { minutes } : {}) } : {}) } })); }
  }
  /** The occurrence of a repeating thing that is meant: on that day, or the nearest one to today. */
  private turnOf(t: Thing, day: Day | undefined, back: number): Happening | undefined {
    const near = this.c.s.between(day ?? addDays(this.c.today, -back), day ?? addDays(this.c.today, back ? 0 : 60)).filter((h) => h.thing === t.id && h.state === 'planned'); return back ? near.at(-1) : near.find((h) => (h.when.start ?? `${h.when.day}T24`) > this.c.now);
  }
  private move(x: Deed): void {
    const { c } = this, w = x.when, t = c.s.find(x.id), h = x.id ? happening(c, x.id) : undefined; if (!x.id) return;
    // "Remind me an hour before", about what was said last: it stays where it is.
    if (x.ahead !== undefined && !w.day && !w.at) { const it = h ?? (t?.role === 'rhythm' ? t : t && this.planOf(t.id)); if (it && !isDose(c.s, it)) { const { ahead: _, ...rest } = it; this.put(x.ahead ? { ...it, ahead: x.ahead } : rest as typeof it); } return; }
    if (x.dose) {   // another hour for good is its rule, and another hour today is today's dose. Of two a day, the nearer one moves
      const near = (all: Thing[]) => all.sort((a, b) => Math.abs(mins(a.rule!.at ?? '00:00') - mins(w.at ?? '00:00')) - Math.abs(mins(b.rule!.at ?? '00:00') - mins(w.at ?? '00:00')))[0], r = this.hours(x.dose).find((t) => t.id === x.replaces) ?? near(this.hours(x.dose)), day = w.day ?? c.today;
      if (r && w.at && !w.day) this.atHour(r, { ...r.rule!, at: w.at }); else { const o = (x.turn && happening(c, x.turn.id)) ?? this.nearest(this.waiting(x.dose, c.today), w.at) ?? (r && this.turnOf(r, undefined, 0)); if (o && (w.day || w.at)) this.change(moved(c, o.id, day, w.at)); } return;
    }
    if (t?.role === 'rhythm' && t.rule && (x.repeat || (!w.day && w.at))) { this.put({ ...t, rule: { ...t.rule, ...(x.repeat ? this.rule(x) : {}), ...(w.at ? { at: w.at } : {}), minutes: this.minutes(w) ?? t.rule.minutes } as Rule }); return; }   // "my run to seven": the rule itself
    // To another hour on a day that it falls on: it is the turn of that day, and the next one stays where it is.
    const own = t?.role === 'rhythm' && w.day && w.at ? c.s.between(w.day, w.day).find((o) => o.act === 'do' && o.state === 'planned' && o.thing === t.id && o.when.start !== wall(w.day!, w.at!)) : undefined;
    const what = h ?? (x.turns?.length === 1 ? happening(c, x.turns[0]) : undefined) ?? own ?? (t?.role === 'rhythm' ? this.turnOf(t, undefined, 0) : undefined), id = what?.id ?? x.id, now = what ?? (t && this.planOf(t.id)), at = w.at ?? (w.part && now?.when.start ? PARTS[w.part].from : undefined), day = w.day ?? (w.at || w.part ? this.dayFor(now, at) : undefined);
    if (x.repeat && !(t?.role === 'rhythm') && (t?.role === 'task' || (now && !now.thing))) { this.often({ ...x, what: '' }, t, now); return; }
    if (day) { const by = this.byPlace(x); this.change(moved(c, id, day, at).map((r) => ('when' in r ? { ...r, ...by, ...(x.ahead === undefined || isDose(c.s, r) ? {} : { ahead: x.ahead }) } : r)) as Next[]); return; }
    // "Next week", with no day: it waits without one until then.
    const owner = t ?? c.s.find(what?.thing), wait = this.limits(w); if (!owner || owner.role !== 'task' || !Object.keys(wait).length) return;
    // "Is due on the 12th now" is a new last day, and takes nothing off the plan (the lead, 26 December). "Next week" waits without a day until then.
    this.change([...(now && wait.needs ? moved(c, owner.id, null) : []), { ...owner, ...wait, needs: { ...owner.needs, ...wait.needs } }]);
  }
  /** The day of a new hour where none was said: the one it stands on, or the next on which that hour is still to come. */
  private dayFor(now: Happening | undefined, at: Clock | undefined): Day { const { c } = this, own = now?.when.day; return own && (!at || now.state !== 'planned' || wall(own, at) > c.now) ? own : at && wall(c.today, at) <= c.now ? addDays(c.today, 1) : c.today; }
  private planOf(task: Id): Happening | undefined { return this.c.s.touching(task).find((h) => h.act === 'do' && h.thing === task && h.state === 'planned'); }
  /** The day of something that has happened. No day later than today can be meant. */
  private lived(x: Deed): Day { const { today } = this.c; return x.when.day && x.when.day < today ? x.when.day : today; }
  private done(x: Deed): void {
    const { c } = this, t = c.s.find(x.id), day = this.lived(x);
    if (!x.id) { this.put(this.hap({ text: upper(x.what), when: { day }, state: 'done' })); return; }
    if (x.dose && this.dose(x)) return;
    if (t?.role === 'rhythm') { const h = this.turnOf(t, x.when.day, 2); if (h) this.change(ticked(c, h.id, true)); else this.put(this.hap({ thing: t.id, when: { day }, state: 'done', effects: t.does ?? [] })); this.paidNow(); return; }
    this.change(ticked(c, x.id, true).map((r) => !isThing(r) && x.when.day && x.when.day < c.today ? { ...r, when: { day } } : isThing(r) && x.when.day && x.when.day < c.today ? { ...r, closed: wall(x.when.day, '12:00') } : r)); this.paidNow();
  }
  /** "Paid the rent", with no sum: what it did to an account was done by the plan. */
  private paidNow(): void { for (const r of this.d.records()) if (!('gone' in r && r.gone) && !isThing(r) && r.act === 'do' && r.state === 'done' && !!r.thing && r.effects.some((e) => e.kind === 'moves')) this.closed(r.id); }
  private drop(x: Deed): void {
    const { c } = this, h = x.id ? happening(c, x.id) : undefined, t = c.s.find(x.id);
    if (x.dose) {   // one day's dose, or the whole medicine when they said that it has ended
      const own = x.turn ? happening(c, x.turn.id) : undefined; if (own) { if (own.state === 'planned') this.change([{ ...own, state: 'skipped' }]); return; }
      if (x.replaces) { this.change(this.hours(x.dose).filter((r) => r.id === x.replaces).map((r) => ({ ...r, state: 'dropped', closed: c.now }))); return; }
      // From a day on, or some days of it, as they were said back. A last day that stands already is never put later: cancelling adds nothing.
      if (x.pause) {
        const { first, last, at } = x.pause, of = this.hours(x.dose).filter((r) => !at || r.rule!.at === at), ids = new Set(of.map((r) => r.id));
        if (last) this.change(c.s.between(first, last).filter((o) => o.act === 'do' && o.state === 'planned' && !!o.slot && ids.has(o.thing!)).map((o) => ({ ...o, state: 'skipped' as const })));
        else this.change(of.flatMap((r): Thing[] => { const until = addDays(first, -1), had = r.rule!.until; return had && had <= until ? [] : first <= c.today || (r.rule!.from && r.rule!.from > until) ? [{ ...r, state: 'dropped' as const, closed: c.now }] : [{ ...r, rule: { ...r.rule!, until } }]; })); return;
      }
      if (x.when.day) { const o = this.nearest(this.waiting(x.dose, x.when.day), x.when.at); if (o) this.change([{ ...o, state: 'skipped' }]); } else this.change(this.hours(x.dose).map((r) => ({ ...r, state: 'dropped', closed: c.now }))); return;
    }
    // These days of it, or all from a day on. A series ends whole only when no day was said.
    if (x.turns) { this.change(x.turns.flatMap((id) => { const o = happening(c, id); return o?.state === 'planned' ? [{ ...o, state: 'skipped' as const }] : []; })); return; }
    if (x.from && t?.role === 'rhythm' && t.rule) {
      // An earlier last day stays, or ending it would bring days back. Whatever stands on a day behind the end by itself, because it was moved, goes as well, and what was moved in front of it stays.
      const last = addDays(x.from, -1), late = c.s.touching(t.id).filter((o) => o.thing === t.id && o.act === 'do' && o.state === 'planned' && o.when.day >= x.from!);
      this.change([...(t.rule.until && t.rule.until <= last ? [] : [{ ...t, rule: { ...t.rule, until: last } }]), ...late.map((o) => ({ ...o, state: 'skipped' as const }))]); return;
    }
    // "No yoga until the 10th" leaves out these days, and yoga goes on after them. Is none of them its own, nothing is changed.
    if (!h && t?.role === 'rhythm' && x.when.untilDay) { this.change(c.s.between(x.when.day && x.when.day > c.today ? x.when.day : c.today, x.when.untilDay).filter((o) => o.act === 'do' && o.state === 'planned' && o.thing === t.id).map((o) => ({ ...o, state: 'skipped' as const }))); return; }
    if (h) { this.change([{ ...h, state: 'skipped' }]); return; } if (!t) return;
    if (t.role === 'rhythm' && x.when.day) { const o = this.turnOf(t, x.when.day, 0); if (o) this.change([{ ...o, state: 'skipped' }]); return; }
    // Work in pieces takes all of its hours with it, and what was done of it stays.
    // Of what comes again, a day that had been moved stands by itself, and goes with the rest.
    const alone = t.role === 'rhythm' ? c.s.touching(t.id).filter((o) => o.thing === t.id && o.act === 'do' && o.state === 'planned' && o.when.day >= c.today).map((o) => o.id) : [];
    const plan = this.planOf(t.id), off = new Set([...alone, ...(plan ? [plan.id] : []), ...piecesOf(c, t).filter((o) => o.state === 'planned').map((o) => o.id)]); this.change([{ ...t, state: 'dropped', closed: c.now }, ...[...off].map((id) => ({ id, gone: true as const }))]);
  }
  private plan(x: Deed): void {
    const { c } = this, [a, b] = planDays(c, x);
    const p = planWeek(c.w, a, b); this.change(p.does); this.placed = p.does.length; this.left = p.out.length; this.unknown = p.unknown.length;
  }

  // ---- money
  /** The account a payment leaves when nobody says which: the one used most of late. A statement puts it right later. */
  private account(unit: string): Id {
    const all = this.d.lines('account', unit); if (!all.length) { const home = unit === this.d.k.pack.unit; if (!home) return this.d.line('cash', unit); this.d.set({ id: 'account', role: 'line', name: 'Account', ...this.mine, made: this.c.now, line: { unit, shape: 'level', kind: 'account' } }); return 'account'; }
    const n = new Map(all.map((t) => [t.id, 0])); if (all.length > 1) for (const h of this.c.s.between(addDays(this.c.today, -60), this.c.today)) for (const e of h.effects) if (n.has(e.thing)) n.set(e.thing, n.get(e.thing)! + 1);
    return [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  }
  /** What it was for: the shop as it was filed last time, then an everyday word, then a line of their own by name. Else it waits unsorted, and still counts. */
  private kind(what: string, unit: string): Id {
    const known = what ? sort(this.d, what, unit, lastTime(this.d)) : undefined; if (known) return known.line;
    const own = pick(this.c.s, what, [...this.d.things()].filter((t) => t.line?.kind === 'spend' && t.line.unit === unit && t.parent)); if ('one' in own) return own.one.id;
    return this.d.line((SPOKEN.find(([r]) => r.test(what))?.[1] ?? UNSORTED) as typeof UNSORTED, unit);
  }
  /** Said to be cash: then no account moves, and no line of a bank is ever taken for it. */
  private inCash(): boolean { const h = this.c.s.get(this.from); return !!h && !isThing(h) && /(?<!\p{L})(?:(?:in|by|with|paid) cash|cash (?:for|to|payment|on)|\d cash|naka?d|naqa?d|नकद|bar (?:be)?zahlt|en efectivo|contant|en espèces)(?!\p{L}|back)/iu.test(h.text ?? ''); }
  /** A line of theirs for spending, by its own name and nothing beside it: "food", "a gift", "for the gym". */
  private spendNamed(what: string, unit: string): Id | undefined { const said = fold(what).replace(/^(?:for |on |under |it was |a |an |the |my )+/, '').trim(); return [...this.d.things('line')].find((t) => t.line!.kind === 'spend' && t.line!.unit === unit && !!t.parent && !t.with && t.state !== 'dropped' && !goesBy(t.id, UNSORTED) && fold(t.name) === said)?.id ?? (said === 'gift' ? this.d.line('gift', unit) : undefined); }
  /** Out of an account and into a kind; back from someone who owed; or into what someone owes. What leaves always equals what arrives. */
  legs(x: Deed, n: number, unit: string): Effect[] {
    const acct = this.inCash() ? this.d.line('cash', unit) : this.account(unit), who = this.person(x.who, x.do === 'lend' || x.do === 'borrow'), owed = who ? this.d.thing(owedLine(who, unit, this.d.k.pack.unit)) : undefined, open = owed ? balanceOf(this.d, owed) : 0;
    if (x.owes) {   // no money went from one to the other, so no account moves. What it was for was spent on them all the same
      const line = owedBy(this.d, who!, unit), of = x.do === 'borrow' && x.what ? this.kind(x.what, unit) : undefined; return x.do === 'lend' ? moves(this.d.line('outside', unit), line, n, unit) : moves(line, of && !goesBy(of, UNSORTED) ? of : this.d.line('outside', unit), n, unit);
    }
    if (x.do === 'lend') return moves(acct, owedBy(this.d, who!, unit), n, unit);
    if (x.do === 'borrow') return moves(owedBy(this.d, who!, unit), acct, n, unit);
    const back = !!owed && (x.do === 'receive' ? open > 0 : open < 0) && (x.back ? x.back === 'yes' || (x.back === 'unsaid' && (!x.what || n === Math.abs(open))) : !x.what || BACK.test(x.what)); if (back && x.back) this.settled = { who: this.d.thing(owed!.about!)?.name ?? '', left: Math.abs(open) - n, unit, ...(open < 0 ? { mine: true as const } : {}) };
    if (x.do === 'receive') return back ? [...moves(owed.id, acct, n, unit), { thing: owed.id, kind: 'uses' as const }] : moves(this.d.line(/\b(salary|pay ?check|tankhwah|stipend)\b/i.test(x.what) ? 'salary' : 'money-in', unit), acct, n, unit);
    if (back) return [...moves(acct, owed.id, n, unit), { thing: owed.id, kind: 'uses' }];
    const g = this.goalHere(); return [...moves(acct, this.kind(x.what, unit), n, unit), ...(g ? [{ thing: g, kind: 'serves' as const, n, unit }] : [])];
  }
  /** What was paid for a plan is an entry like any other, of its kind and out of an account, and it serves that plan beside. */
  private forPlan(x: Deed, id: Id, n: number, unit: string): Effect[] { return [...this.legs(x, n, unit), { thing: id, kind: 'serves', n, unit }]; }
  private money(given: Deed): void {
    // "Paid Kiran 1500", read on the device alone, names nobody but what it was for. A person on the list is a person.
    const of = !given.who && /^(?:spend|receive)$/.test(given.do) && given.what ? [...this.d.things()].filter((t) => t.role === 'person' && t.id !== this.c.w.me && (fold(t.name) === fold(given.what) || fold(t.name).split(' ')[0] === fold(given.what))) : [], x: Deed = of.length === 1 ? { ...given, what: '', who: { id: of[0].id, name: of[0].name } } : given;
    const { minor, currency } = x.money!, w = x.when, day = w.day ?? this.c.today, who = this.person(x.who, x.do === 'lend' || x.do === 'borrow'), name = who ? this.d.thing(who)?.name : x.who?.name;
    const text = upper(x.what || (x.do === 'spend' && !name && this.c.s.find(x.on?.id)?.name) || (x.owes && name ? x.do === 'lend' ? L.owesMe(name) : L.iOwe(name) : x.do === 'lend' ? `Lent to ${name ?? 'someone'}` : x.do === 'borrow' ? `Borrowed from ${name ?? 'someone'}` : name ? (x.do === 'spend' ? `Paid ${name}` : `From ${name}`) : x.do === 'spend' ? 'Spent' : ''));
    if ((x.do === 'lend' || x.do === 'borrow') && !who) { this.put(this.hap({ text: `${text}, ${this.c.f.money(minor, currency)}`, when: { day } })); return; }   // nobody to owe it: words and a figure, and no line that would count it
    const on = x.do === 'spend' && !x.repeat ? this.c.s.find(x.on?.id) : undefined;
    if (x.do === 'spend' && !x.repeat && !on && this.due(x, minor, currency, day)) return;
    if (!x.repeat && (x.share || (who && (x.owes || x.part))) && this.within(x, who, minor, currency)) return;
    const effects = on ? this.forPlan(x, on.id, minor, currency) : this.legs(x, minor, currency); if (x.repeat) { this.put(this.thing('rhythm', text || 'Payment', { rule: this.rule(x), does: effects, ...(who ? { about: who } : {}) })); return; }
    const h = this.hap({ ...(text ? { text } : {}), effects, ...(who ? { about: who } : {}), when: { day, ...(w.at ? { start: this.at(day, w.at) } : {}) }, from: [{ id: this.from, as: 'said', n: minor, unit: currency }] });
    // "Paid 600 for dinner", and the bank has it as 612.40: the bank says how much, the person what for, and it is one entry.
    const is = x.owes ? undefined : this.bank?.explain(h, this.d.k, this.d, x.back === 'yes' || BACK.test(x.what)); if (is?.joined) { this.told = { n: is.figure?.bank ?? minor, unit: currency }; return; }
    this.put(h);
  }

  /** Another sum, or other days, for a payment that comes again. It counts from its first day on: what was due before that stays as it was, open or paid, also where the new one begins some months from now. */
  private payInstead(x: Deed): boolean {
    const { c } = this, t = c.s.find(x.replaces); if (t?.role !== 'rhythm' || !t.rule || t.state === 'dropped') return false;
    const { minor, currency } = x.money!, had = t.rule, said = this.rule(x), from = said.from, rule: Rule = { ...said, ...(!said.at && had.at ? { at: had.at } : {}), ...(!said.minutes && had.minutes ? { minutes: had.minutes } : {}), ...(!said.until && had.until && had.until >= from ? { until: had.until } : {}) };
    const does = withAmount(t.does ?? [], minor) ?? this.legs({ ...x, do: x.do === 'receive' ? 'receive' : 'spend' }, minor, currency);
    // The one of this very month or week gives way to the new one, open or late, or it would be paid twice.
    const stays = (h: Happening) => !givesWay(had, rule, h.slot!, from), mine = (h: Happening) => h.thing === t.id && h.act === 'do' && h.state === 'planned' && !!h.slot;
    const old = c.s.between([had.from, addDays(c.today, -1500)].sort()[1], from).filter((h) => mine(h) && stays(h)), own = c.s.touching(t.id).filter((h) => mine(h) && !stays(h));
    this.change([...old, ...own.map((h): Next => (daysOf(rule, h.slot!, h.slot!).length ? { ...h, effects: h.effects.length ? does : [] } : { id: h.id, gone: true }))]); const about = x.who && this.person(x.who); this.put({ ...t, rule, does, ...(about ? { about } : {}), ...(!t.give && x.do === 'task' ? { give: 'move' as const } : {}) }); return true;
  }
  /** "Paid the rent, 22,000", two days before its day: that is the rent of this month, and it is not due once more. Only by its own name, and near its own day. */
  private due(x: Deed, n: number, unit: string, day: Day): boolean {
    const said = billName(x.what), near = 10; if (!said) return false;
    const h = this.c.s.between(addDays(day, -near), addDays(day, near)).filter((p) => {
      const t = this.c.s.find(p.thing); if (p.act !== 'do' || p.state !== 'planned' || !t || t.with || isDose(this.c.s, p) || !(p.effects.length ? p.effects : t.does ?? []).some((e) => e.kind === 'moves' && e.unit === unit && this.d.isSpend(e.thing))) return false;
      const far = Math.abs(dayNo(p.when.day) - dayNo(day)), f = t.rule?.freq; return far <= (f === 'day' ? 0 : f === 'week' ? 3 : near) && billName(nameOf(this.c.s, p)) === said;
    }).sort((a, b) => Math.abs(dayNo(a.when.day) - dayNo(day)) - Math.abs(dayNo(b.when.day) - dayNo(day)))[0]; if (!h) return false;
    const t = this.c.s.find(h.thing)!, does = withAmount(h.effects.length ? h.effects : t.does ?? [], n); if (!does) return false;
    if (t.role === 'task') this.change([{ ...t, state: 'done', closed: this.c.now }]);
    const { start: _, ...when } = h.when; this.put({ ...h, state: 'done', effects: does, slot: h.slot ?? h.when.day, when: { ...when, day, ...(x.when.at ? { start: this.at(day, x.when.at) } : {}) }, from: [...h.from ?? [], { id: this.from, as: 'said', n, unit }] }); this.closed(h.id); return true;
  }
  /** The turn with this id is paid: where the bank told of it before, under another name, it is one payment and not two. */
  private closed(id: Id): void { const h = this.d.get(id), is = h && !isThing(h) && !this.inCash() ? this.bank?.closes(h, this.d.k, this.d) : undefined; if (is?.told) this.told = is.told; }
  /** "Paid 900 for dinner, Kiran owes me 300", "10,000 came in, 4,000 of it is Kiran's": a part of the payment beside it, and no second one. True when it was. */
  private within(x: Deed, who: Id | undefined, n: number, unit: string): boolean {
    if (!x.share && (!who || (!x.part && x.do !== 'lend'))) return false;
    const beside = new Map([...this.c.s.witnessedBy(this.from), ...this.d.records()].map((r) => [r.id, this.d.get(r.id)!])), all = [...beside.values()].filter((r): r is Happening => !isThing(r) && !r.gone && r.act === 'do' && r.effects.some((e) => e.kind === 'moves' && e.unit === unit)).reverse();
    if (x.share) {   // its own bill by the name that the model gave it, or else the first that is large enough. What came back was never spent, and what is owed stands as owed
      const spent = (h: Happening) => h.effects.reduce((sum, e) => sum + (e.kind === 'moves' && e.unit === unit && this.d.isSpend(e.thing) ? e.n! : 0), 0), fits = all.filter((h) => spent(h) >= n), h = fits.find((y) => fold(y.text ?? '') === fold(x.what)) ?? fits[0];
      const next = h && (x.do === 'receive' ? gaveBack(this.d, h, n) : who && sharedOut(this.d, h, [{ who, n }])); if (next) this.d.set(next); return !!next;
    }
    if (!who) return false;
    if (x.part) {
      const came = (h: Happening) => h.effects.find((e) => e.kind === 'moves' && e.unit === unit && e.n! <= -n && this.d.thing(e.thing)?.line?.kind === 'income'), h = all.find(came), leg = h && came(h); if (!h || !leg) return false;
      this.d.set({ ...h, effects: [...h.effects.map((e) => (e === leg ? { ...e, n: e.n! + n } : e)).filter((e) => e.n !== 0), { thing: owedBy(this.d, who, unit), kind: 'moves' as const, n: -n, unit }] }); return true;
    }
    const of = x.what ? this.kind(x.what, unit) : UNSORTED, fits = all.filter((h) => goesBy(of, UNSORTED) || h.effects.some((e) => e.thing === of));   // "for the cab" is no part of a dinner
    for (const h of fits) { const next = sharedOut(this.d, h, [{ who, n }]); if (next) { this.d.set(next); return true; } } return false;
  }

  // ---- what is measured and counted
  /** Whose body or movement it is, when it is not the person's own: by the field for it, or by a name in the title. `true`: somebody whom no record knows. */
  private another(x: Deed): Id | true | undefined {
    const me = this.c.w.me; if (x.who && !x.who.self) { const id = this.person({ ...x.who, unsure: true }); return id === me ? undefined : id ?? true; }
    const words = fold(x.what).split(/[^\p{L}\p{M}\p{N}]+/u), of = whoseIs(x.what), at = (n: string) => { const i = words.indexOf(fold(n).split(' ')[0]); return i >= 0 && !/^(?:with|con|com|avec|mit|for)$/.test(words[i - 1] ?? ''); };
    return [...this.d.things()].find((t) => t.role === 'person' && t.id !== me && at(t.name))?.id ?? (of && fold(of) !== fold(this.d.thing(me)?.name ?? '') ? true : undefined);
  }
  private measure(x: Deed): Thing {
    // A cycle is drawn by its first days and never counted. The one on record, from the phone or from before, is that one.
    if (!x.measure && CYCLE.test(x.what.trim()) && !this.another(x)) { const has = this.d.thing('cycle'); return has?.line?.unit === 'cycle' && has.state !== 'dropped' ? has : this.thing('line', 'Cycle', { ...(has ? {} : { id: 'cycle' }), line: { unit: 'cycle', shape: 'level', kind: 'body' }, page: 'body' }); }
    const w = x.what.toLowerCase(), u = x.measure?.unit, line = (unit: string, shape: 'level' | 'sum' | 'mean' | 'max', page: 'body' | 'time') => ({ line: { unit, shape, kind: page }, page });
    const as = u === 'g' || /\b(weight|wazan)\b/.test(w) ? line('g', 'level', 'body') : /\b(sleep|neend)\b/.test(w) ? line('min', 'mean', 'body') : /\bsteps?\b/.test(w) ? line('count', 'mean', 'body') : u === 'm' || /\b(run|running|walk|walking|cycling|\d+ ?k)\b/.test(w) ? line('m', 'max', 'body') : u === 'min' || /\b(hours?|time|work|screen|reading|practice)\b/.test(w) ? line('min', 'mean', 'time') : line('count', 'sum', 'body');
    const of = this.another(x), id = !of && /\b(sleep|neend)\b/.test(w) && !this.d.get('sleep') ? { id: 'sleep' } : {}, about = typeof of === 'string' ? { about: of } : {}; return this.thing('line', upper(x.what.replace(/^(my|mera|meri)\s+/i, '')), { ...as, ...id, ...about });
  }
  /** The line a reading belongs to: by its name, or by what only one line can hold. A body weight never lands on a parcel's line. */
  private lineFor(x: Deed, of = this.another(x)): Thing | undefined {
    const name = fold((typeof of === 'string' ? this.d.thing(of)?.name : x.who?.name ?? whoseIs(x.what)) ?? '').split(' ')[0], w = x.what.toLowerCase(), unit = x.measure?.unit, own = (t: Thing) => t.role === 'line' && (of ? t.about === of || (!t.about && !!name && fold(t.name).includes(name)) : !t.about || t.about === this.c.w.me) && !t.with && t.state !== 'dropped' && t.line!.unit !== 'dose' && (unit ? t.line!.unit === unit : t.line!.unit === 'count' && t.line!.shape === 'sum'), all = [...this.d.things()].filter(own);
    // What is somebody else's stands on a line of theirs, where there is one, and otherwise in the words alone. Never on the person's own.
    if (of) { const p = pick(this.c.s, x.what, all); return 'one' in p ? p.one : undefined; }
    if (/\b(slept|sleep|soya|soyi|neend)\b/.test(w)) return this.d.thing('sleep') ?? (unit === 'min' || this.minutes(x.when) ? this.make('sleep', 'Sleep', 'min', 'mean') : undefined);
    if (unit === 'g' && /\b(weight|weigh(ed)?|wazan)\b/.test(w)) return all[0] ?? this.make('weight', 'Weight', 'g', 'level');
    if (unit === 'count' && /\bsteps?\b/.test(w)) return this.d.thing('steps') ?? this.make('steps', 'Steps', 'count', 'mean');
    const p = pick(this.c.s, x.what, all); if ('one' in p) return p.one;
    return unit === 'm' && /\b(ran|run|running|jog(ged)?|dauda|daudi)\b/.test(w) && all.length === 1 ? all[0] : undefined;
  }
  /** The line of a cycle, for a first day that somebody told. Undefined when that day stands on it already: said twice it is one. */
  private cycle(day: Day): Thing | undefined {
    const t = this.d.thing('cycle'); if (t?.line?.unit !== 'cycle' || t.state === 'dropped') return this.make('cycle', 'Cycle', 'cycle', 'level');
    return this.c.s.touching(t.id).some((h) => h.state === 'done' && h.when.day === day) ? undefined : t;
  }
  private make(id: Id, name: string, unit: string, shape: 'level' | 'mean'): Thing { const free = this.d.get(id) ? this.own('line') : id, t = this.thing('line', name, { id: free, page: 'body', line: { unit, shape, kind: 'body' } }); this.put(t); return t; }
  private log(x: Deed): void {
    if (this.holds(x)) return;
    const { c } = this, w = x.when, day = this.lived(x), of = this.another(x), about = typeof of === 'string' ? { about: of } : {}, line = !of && !x.measure && DAY_ONE.test((x.gloss || x.what).trim()) ? this.cycle(day) : this.lineFor(x, of), n = x.measure?.n ?? (line?.line?.unit === 'min' ? this.minutes(w) : line && !x.measure ? 1 : undefined), effects: Effect[] = line && n !== undefined ? [{ thing: line.id, kind: 'reads', n, unit: line.line!.unit }] : [];
    const long = this.minutes(w) ?? (x.measure?.unit === 'min' ? x.measure.n : undefined);
    if (goesBy(line?.id, 'sleep') && n !== undefined) {                              // a night belongs to the day it ends on, and one night has one record
      // Said with the evening on which it began, "yesterday at eleven", it is the night after that evening, and the one before keeps what it has.
      const began = !!w.day && w.day < c.today && !!w.at && !!w.untilAt && w.at >= '12:00' && w.untilAt < w.at, night = began ? addDays(day, 1) : day, start = w.at ? wall(w.at >= '12:00' ? addDays(night, -1) : night, w.at) : undefined, old = c.s.touching('sleep').find((h) => h.when.day === night && h.state === 'done');
      this.put({ ...(old ?? this.hap({ text: 'Slept', when: { day: night } })), effects, when: { day: night, ...(start ? { start } : {}), minutes: n } }); return;
    }
    if (x.dose !== undefined && this.dose(x)) return;
    // Something planned for that day that was done: it is that one, with its reading, and not a second one beside it.
    const plan = c.s.between(day, day).filter((h) => h.act === 'do' && h.state === 'planned' && !!c.s.find(h.thing) && !isDose(c.s, h) && (!of || (c.s.find(h.thing)?.about ?? h.about) === of)), near = pick(c.s, x.what, plan.map((h) => ({ ...c.s.find(h.thing)!, id: h.id })));
    const was = 'one' in near ? plan.find((h) => h.id === near.one.id) : undefined, start = w.at ? { start: this.at(day, w.at) } : {};
    if (was) { this.change([{ ...was, state: 'done', effects: [...was.effects, ...effects], ...(x.job ? { job: true as const } : {}), when: { ...was.when, ...start, ...(long ? { minutes: long } : {}), ...(!w.at && was.when.start && was.when.start > c.now ? { start: undefined } : {}) } }]); return; }
    // Told once more on a day that has one already, and without an hour: the minute it is told is its own. So one without any had heard of no other, also when two devices meet (one-dose.ts).
    const more = x.dose !== undefined && !x.left && !w.at && day === c.today && c.s.between(day, day).some((h) => h.act === 'do' && h.state === 'done' && (isDose(c.s, h) ? sameDose(doseName(c.s, h), x.dose!) : !h.thing && !h.effects.length && sameDose(h.text ?? '', x.dose!))) ? { start: c.now } : {};
    this.put(this.hap({ text: x.left ? `${upper(x.dose || x.what)}, left out` : upper(x.dose || x.what) + (x.measure && !effects.length ? `, ${x.measure.text}` : ''), state: 'done', ...about, effects, ...(x.job ? { job: true as const } : {}), when: { day, ...start, ...more, ...(long ? { minutes: long } : {}) } }));
  }
  /** What an account or a fund of theirs holds, when the words name it and nothing else: a balance, of the day it was said. */
  private holds(x: Deed): boolean {
    const said = x.what.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w && !/^(my|the|our|mera|mere|meri|in|of|for|bank|fund|savings?|account|khaa?t[ae]|balance|pot)$/.test(w)), all = [...this.d.things()].filter((t) => t.role === 'line' && ['account', 'fund', 'loan'].includes(t.line!.kind ?? '') && !t.with && !t.about && t.state !== 'dropped');
    const named = said.length ? all.filter((t) => said.every((w) => t.name.toLowerCase().split(/[^\p{L}\p{N}]+/u).includes(w))) : /\b(account|bank|balance|khaa?t[ae])\b/i.test(x.what) ? all.filter((t) => t.line!.kind === 'account') : [], one = x.id ? all.find((t) => t.id === x.id) : named.length === 1 ? named[0] : this.newAccount(x, all);
    const m = one && (x.money ?? (x.measure && parseAmount(x.measure.text, one.line!.unit))); if (!one || !m || m.currency !== one.line!.unit) return false;
    if (x.flow) { const { unit, kind } = one.line!, other = kind === 'account' ? this.d.line(x.flow === 'in' ? 'outside' : 'cash', unit) : this.account(unit), today = this.lived(x); this.put(this.hap({ text: one.name, effects: x.flow === 'in' ? moves(other, one.id, m.minor, unit) : moves(one.id, other, m.minor, unit), when: { day: today, ...(x.when.at ? { start: this.at(today, x.when.at) } : {}) } })); return true; }
    const day = this.lived(x), at = x.when.at ? this.at(day, x.when.at) : day === this.c.today ? this.c.now : wall(day, '23:59');
    this.put(this.hap({ act: 'reading', text: one.name, state: 'done', when: { day, start: at }, effects: [{ thing: one.id, kind: 'reads', n: one.line!.kind === 'loan' ? -m.minor : m.minor, unit: one.line!.unit }] })); return true;
  }
  /** The first word about an account makes it. One that a payment made, before anybody named it, takes the name of the bank. Never for "the hospital balance", which is owed. */
  private newAccount(x: Deed, all: Thing[]): Thing | undefined {
    const pack = this.d.k.pack, m = x.money ?? (x.measure && parseAmount(x.measure.text, pack.unit)), called = accountSaid(x.what); if (!m || called === undefined) return undefined;
    const name = called.replace(/ ?\bbank\b/g, '').trim(), bank = pack.issuers.find((i) => i.name.toLowerCase() === name || i.words.some((w) => w === called || w.replace(/ bank$/, '') === name)); if (name && !bank && !OWN_KIND.test(name)) return undefined;
    const mine = all.filter((t) => t.line!.kind === 'account' && t.line!.unit === m.currency), bare = mine.find((t) => t.name === 'Account' && !this.c.s.touching(t.id).some((h) => h.effects.some((e) => e.thing === t.id && e.kind === 'reads'))), title = name ? `${bank?.name ?? upper(name)} account` : 'Account';
    if (mine.length && !name) return undefined; if (bare) { const t = { ...bare, name: title }; this.change([t]); return t; }
    const t = this.thing('line', title, { ...(this.d.get('account') || m.currency !== pack.unit ? {} : { id: this.d.free('account') }), line: { unit: m.currency, shape: 'level', kind: 'account' } }); this.put(t); return t;
  }
  private goal(x: Deed): void {
    const w = x.when, each = x.repeat && x.money, by = (each ? undefined : w.day) ?? w.untilDay ?? (this.limits({ ...w, ...(each ? { day: undefined } : {}) }).due?.day), name = upper(x.what), things = [...this.d.things()];
    if (each) { this.deposit(x, name, by); return; }
    // "By March", said of one that has its sum and had no day yet: now the two are its aim.
    if (by && !x.money && !x.measure) { const g = things.find((t) => t.role === 'goal' && t.state !== 'dropped' && t.name === name), l = g && things.find((t) => t.role === 'line' && t.parent === g.id && t.state !== 'dropped' && t.wanted !== undefined); if (g && l) { const { wanted, ...rest } = l; this.put({ ...rest, target: { value: wanted!, by, since: this.c.today } }); this.put({ ...g, due: { day: by } }); return; } }
    // A monthly sum came first and made the goal and its fund. This is how much it is to hold, and by when.
    const open = x.money && this.fundOf(name, x.money.currency), of = open && !open.target ? this.d.thing(open.parent ?? '') : undefined;
    if (open && of) { const { wanted: _, ...fund } = open, till = by ?? of.due?.day; this.put({ ...fund, ...(till ? { target: { value: x.money!.minor, by: till, since: this.c.today } } : { wanted: x.money!.minor }) }); if (by && !of.due) this.put({ ...of, due: { day: by } }); return; }
    // Named a moment ago without a figure: this is the figure, and not a second goal.
    const bare = things.find((t) => t.role === 'goal' && t.state !== 'dropped' && t.name === name && !things.some((l) => l.role === 'line' && l.parent === t.id)), g = bare ?? this.thing('goal', name, by ? { due: { day: by } } : {}); if (!bare) this.put(g);
    const value = x.money?.minor ?? x.measure?.n; if (value === undefined) return;
    const m = x.money ? { line: { unit: x.money.currency, shape: 'level' as const, kind: 'fund' as const }, page: 'money' as const } : { line: this.measure(x).line, page: this.measure(x).page };
    const till = by ?? g.due?.day; this.put(this.thing('line', upper(x.what), { ...m, parent: g.id, ...(till ? { target: { value, by: till, since: this.c.today } } : { wanted: value }) }));
  }

  /** Their own fund of that name, under a goal of that name or by itself: "Goa" and "the Goa fund" are one. */
  private fundOf(name: string, unit: string): Thing | undefined {
    const bare = (n: string) => fold(n).replace(/^(my|the|our) /, '').replace(/ (fund|savings?|pot)$/, '').trim(), all = [...this.d.things()].filter((t) => t.line?.kind === 'fund' && t.line.unit === unit && !t.with && t.state !== 'dropped' && (bare(t.name) === bare(name) || bare(this.d.thing(t.parent ?? '')?.name ?? '') === bare(name))); return all.length === 1 ? all[0] : undefined;
  }
  /** What goes into a fund each month: a payment to themselves that repeats. It is drawn ahead, and it is what gives way when money is spent. Said again, it is changed and not doubled. */
  private deposit(x: Deed, name: string, by?: Day): void {
    const { minor, currency } = x.money!, things = [...this.d.things()]; let fund = this.fundOf(name, currency);
    if (!fund) {
      const g = things.find((t) => t.role === 'goal' && t.state !== 'dropped' && t.name === name) ?? this.thing('goal', name, by ? { due: { day: by } } : {});
      fund = this.thing('line', name, { page: 'money', parent: g.id, line: { unit: currency, shape: 'level', kind: 'fund' } }); this.put(g); this.put(fund);
    }
    const fed = fund.id, old = things.find((t) => t.role === 'rhythm' && t.state !== 'dropped' && t.serves === fed && t.does?.some((e) => e.kind === 'moves' && e.thing === fed));
    const rule = { ...this.rule(x), ...(by ? { until: by } : {}) }, does = moves(old?.does?.find((e) => e.kind === 'moves' && e.n! < 0)?.thing ?? this.account(currency), fed, minor, currency);
    this.put(old ? { ...old, rule, does } : this.thing('rhythm', `${fund.name} deposit`, { serves: fed, give: 'fixed', rule, does }));
  }

  // ---- putting it right
  /** "Actually every Friday": what stood once becomes one that repeats, with the hour it had. */
  private often(x: Deed, t: Thing | undefined, plan: Happening | undefined): void {
    const w = x.when, day = w.day ?? plan?.when.day, at = w.at ?? (plan?.when.start?.slice(11) as Clock | undefined), minutes = t?.minutes ?? plan?.when.minutes, who = t?.about ?? plan?.about;
    const rule = this.rule({ ...x, when: { ...w, ...(day ? { day } : {}), ...(at ? { at } : {}) } });
    this.put(this.thing('rhythm', x.what ? upper(x.what) : t?.name ?? plan?.text ?? '', { ...(t?.parent ? { parent: t.parent } : {}), ...(t?.tagWords ? { tagWords: t.tagWords } : {}), ...(who ? { about: who } : {}), ...(t?.does ? { does: t.does } : {}), give: t ? 'move' : 'fixed', rule: { ...rule, ...(at && minutes ? { minutes } : {}) } as Rule }));
    for (const r of [t, plan]) if (r) this.gone.push({ id: r.id, gone: true });
  }
  /** "No, it was Arjun": the record is about him, his name stands where the other stood, and what was owed is his line. The other person keeps nothing of it. */
  private whose(r: Rec, who: Who): Rec {
    const on = isThing(r) || !r.thing ? undefined : this.d.thing(r.thing); if (on?.about && !isThing(r) && !r.about) { const next = this.whose(on, who); if (next !== on) this.change([next]); return r; }
    const was = r.about ? this.d.thing(r.about) : undefined, now = who.self ? this.c.w.me : this.person(who, true), to = now ? this.d.thing(now) : undefined; if (!now || (!to && !who.self) || now === r.about) return r;
    if (isThing(r) && r.role === 'known') { const [next, ...up] = given(this.c, r, now, to?.name); this.change(up); return next; }
    const old = was?.role === 'person' && was.id !== this.c.w.me ? was : undefined, say = (s: string) => (!old ? s : who.self ? mine(s, old.name) : renamed(s, old.name, to!.name));
    if (isThing(r)) return { ...r, about: now, name: say(r.name), ...(r.text === undefined ? {} : { text: say(r.text) }) }; if (who.self && r.effects.some((e) => this.d.thing(e.thing)?.line?.kind === 'loan')) return r;   // nobody owes themselves
    return { ...r, about: now, ...(r.text === undefined ? {} : { text: say(r.text) }), effects: r.effects.map((e) => { const t = this.d.thing(e.thing); return old && t?.line?.kind === 'loan' && t.about === old.id ? { ...e, thing: owedBy(this.d, now, t.line.unit) } : e; }) };
  }
  /** All that one sentence said of that person is somebody else's, and not only the last of it. What it said of others stays, and the answer names it. */
  private others(r: Rec, who: Who): Rec {
    const of = r.about, next = this.whose(r, who), from = r.from?.[0]?.id, beside = from ? this.c.s.witnessedBy(from).filter((x) => x.id !== r.id && !x.gone && !!x.about && (!isThing(x) || (x.role === 'known' && x.state !== 'dropped')) && (isThing(x) || x.act === 'do')) : []; if (next === r) return r;
    for (const x of beside) if (x.about === of) this.change([this.whose(x, who)]); else this.rest.push(isThing(x) ? called(this.c, x) : x.text ?? ''); const now = !isThing(next) ? next.text ?? '' : next.role === 'known' && !who.self ? called(this.c, next, next.about, this.d.thing(next.about ?? '')?.name) : next.name; this.rest = this.rest.filter((t) => t && t !== now); if (this.rest.length) this.now = now; return next;
  }
  /** "No, Arjun is allergic to milk", after a sentence that told a fact: somebody else and other words at once. Nobody can tell which fact is his and which stays, and a warning could be lost over it, so nothing is changed and that is said. The words stand on record. */
  private mixes(x: Deed): boolean {
    const r = x.do === 'correct' && x.who && x.what && x.id ? this.c.s.get(x.id) : undefined, from = r?.from?.[0]?.id; if (!r) return false;
    return warns(x.what!) || [r, ...(from ? this.c.s.witnessedBy(from) : [])].some((y) => isThing(y) && y.role === 'known');
  }
  private same?: true;
  /** The money was to go to a plan, and there is no such plan, or it was no money. Nothing is changed, and that is said. */
  private stayed?: true;
  /** "It was for the Goa trip, not the website": the money goes over to that plan, and an entry that was called after the old one is called after this one. What was only spent hangs on it from then on. False: it was no money that went out. */
  private toPlan(r: Rec, id: Id, part = false): boolean {
    const on = this.c.s.find(id); if (!on) return false;
    // "Move it to the website project": the task or the note hangs there, and keeps its words (#160). A medicine hangs on nothing.
    if (isThing(r)) { if (!part || r.id === id || !['task', 'note', 'rhythm'].includes(r.role) || isDose(this.c.s, r)) return false; if (r.parent === id) this.same = true; else this.change([{ ...r, parent: id }]); return true; } const had = r.effects.find((e) => e.kind === 'serves' && isMoney(e.unit)); if (had?.thing === id) { this.same = true; return true; }
    const out = r.effects.filter((e) => e.kind === 'moves' && isMoney(e.unit) && this.d.isSpend(e.thing)), unit = out[0]?.unit, old = had && this.c.s.find(had.thing)?.name; if (!had && (!unit || out.some((e) => e.unit !== unit))) return false;
    this.change([{ ...r, effects: had ? r.effects.map((e) => (e === had ? { ...e, thing: id } : e)) : [...r.effects, { thing: id, kind: 'serves', n: out.reduce((n, e) => n + e.n!, 0), unit: unit! }], ...(old && fold(r.text ?? '') === fold(old) ? { text: on.name } : {}) }]); return true;
  }
  /** Whether it needs concentration goes by what it is now. Under another name the old mark is gone, unless the AI gives it again. On what is shared nothing is written: the others need not know. */
  private reads(x: Deed): void {
    const was = this.c.s.find(x.id), t = was && !x.repeat ? this.d.thing(was.id) : undefined; if (!was || t?.role !== 'task' || t.with) return;
    const other = !!x.what && fold(t.name) !== fold(was.name) && fold(t.name) === fold(x.what); if (x.concentrate ? !t.concentrate : other && t.concentrate) this.change([{ ...t, concentrate: x.concentrate }]);
  }
  private correct(x: Deed): void {
    const { c } = this, id = x.id, rec = id ? this.d.get(id) : undefined; if (!id || !rec) return; if (onlyWhose(x) && isDose(c.s, rec)) return; 
    // "That was not a note, it is a task."
    if (x.as && x.as !== 'part') { if (!isThing(rec) || !['task', 'note'].includes(rec.role)) this.stayed = true; else if (rec.role === x.as) this.same = true; else this.change([x.as === 'note' ? { ...rec, role: 'note', text: rec.text ?? rec.name } : { ...rec, role: 'task', ...(rec.parent || rec.tagWords ? {} : this.under(rec.name)) }]); return; }
    if (x.on) { if (!this.toPlan(rec, x.on.id, x.as === 'part')) { this.stayed = true; return; } if (!x.money && !x.when.day && !x.when.at) return; const { on: _, ...more } = x; this.correct({ ...more, what: '' }); return; }
    const w = x.when, r = x.who ? this.others(rec, x.who) : rec;
    if (!x.who && isThing(r) && x.what && !isDose(c.s, r) && !x.money && !w.day && !w.at && !x.repeat && [r.name, r.text ?? ''].some((s) => fold(s.trim()) === fold(x.what!.trim()))) { this.same = true; return; }
    if (x.who && !x.what && !x.money && !x.measure && !w.day && !w.at && !x.repeat) { if (r !== rec) this.change([r]); return; }
    // "It takes 10 hours": how long a thing to do takes, and the one hour that it has on the plan with it. Work in pieces keeps the pieces that it has.
    if (isThing(r) && r.role === 'task' && x.measure?.unit === 'min' && x.measure.n !== undefined && !x.money && !isDose(c.s, r)) { const { guessed, ...rest } = r, left = guessed?.filter((g) => g !== 'minutes'), n = x.measure.n, one = piecesOf(c, r).length < 2 ? this.planOf(id) : undefined; if (r.minutes === n && left?.length === guessed?.length) { this.same = true; return; } this.change([{ ...rest, minutes: n, ...(left?.length ? { guessed: left } : {}) }, ...(one?.when.start ? [{ ...one, when: { ...one.when, minutes: n } }] : [])]); if (!w.day && !w.at) return; this.change(moved(c, id, w.day ?? one?.when.day ?? c.today, w.at)); return; }
    const own = isThing(r) && x.replaces && x.when.at && !x.what ? this.hours(doseName(c.s, r)).find((t) => t.id === x.replaces && (!x.repeat || (x.repeat === 'daily' && !x.days && !w.day && !w.untilDay && t.rule!.freq === 'day' && (t.rule!.every ?? 1) === 1 && !t.rule!.until))) : undefined; if (own) { this.atHour(own, { ...own.rule!, at: x.when.at! }); return; }
    if (x.repeat && !isDose(c.s, r) && (isThing(r) ? r.role === 'task' : !r.thing && r.state === 'planned')) { this.often(x, isThing(r) ? r : undefined, isThing(r) ? this.planOf(id) : r); return; }
    if (x.repeat && isThing(r) && r.role === 'rhythm' && r.rule && !isDose(c.s, r)) { this.put({ ...r, ...(x.what ? { name: upper(x.what) } : {}), rule: this.rule({ ...x, when: { ...(r.rule.at ? { at: r.rule.at } : {}), ...w } }) }); return; }
    if (isThing(r) && r.role === 'rhythm' && r.rule && !isDose(c.s, r) && w.at && !w.day) { const does = x.money && r.does ? withAmount(r.does, x.money.minor) : undefined; this.put({ ...r, ...(x.what ? { name: upper(x.what) } : {}), ...(does ? { does } : {}), rule: { ...r.rule, at: w.at, minutes: this.minutes(w) ?? r.rule.minutes } as Rule }); return; }   // another hour of what comes again is every day's
    if (isThing(r) && isDose(c.s, r)) {   // the medicine itself: its hours, and its name wherever it stands
      const at = w.at, all = r.line ? this.hours(r.name) : [r], next = x.repeat || at ? [(x.replaces && this.hours(doseName(c.s, r)).find((t) => t.id === x.replaces)) || all[0]].filter(Boolean).map((t) => ({ ...t, rule: { ...t.rule!, ...(x.repeat ? this.rule(x) : {}), ...(at ? { at } : {}) } as Rule })) : [];
      if (next.length) this.change(next); if (x.what) this.change((edited(c, id, { name: upper(x.what) }) ?? []).map((n) => 'role' in n && next.some((t) => t.id === n.id) ? { ...n, rule: next[0].rule } : n)); return;
    }
    if (isThing(r)) {
      // A goal that was named without a figure, and here it is: how much it is to hold, by the day it has.
      if (x.money && r.role === 'line' && r.target && r.line?.unit === x.money.currency) { this.change([{ ...r, target: { ...r.target, value: x.money.minor, ...((d) => (d ? { by: d } : {}))(w.untilDay ?? w.day) } }]); return; }
      if (x.measure?.n !== undefined && !x.money && !x.what && r.role === 'line' && r.target && r.line?.unit === this.measure(x).line?.unit) { this.change([{ ...r, target: { ...r.target, value: x.measure.n, ...((d) => (d ? { by: d } : {}))(w.untilDay ?? w.day) } }]); return; }
      if (x.money && r.role === 'goal' && ![...this.d.things()].some((l) => l.role === 'line' && l.parent === r.id && l.state !== 'dropped')) { this.goal({ do: 'goal', what: r.name, money: x.money, when: { ...((d) => (d ? { untilDay: d } : {}))(w.untilDay ?? w.day ?? r.due?.day) } }); return; }
      // "It was 450, not 400", of a sum that stands in the words: the one figure there is changed, and nothing else.
      if (x.money && !r.does && ['note', 'task', 'goal'].includes(r.role) && (!x.what || inPart(r.text ?? r.name, x.what))) {
        const had = (r.text ?? r.name).match(FIGURE) ?? [], n = figure(x.money), put = (t: string) => t.replace(FIGURE, n);
        // "The tea was 350", and the cab stands there too: the figure beside the tea.
        const own = x.what && had.length > 1 ? inPart(r.text ?? r.name, x.what) : undefined; if (own) { const text = (r.text ?? r.name).replace(own, put(own)); this.change([{ ...r, name: r.text === undefined ? text : title(text), ...(r.text !== undefined ? { text } : {}) }]); return; }
        if (had.length === 1) { this.change([{ ...r, name: put(r.name), ...(r.text !== undefined ? { text: put(r.text) } : {}) }]); if (!w.day && !w.at) return; }
      }
      const does = x.money && r.does ? withAmount(r.does, x.money.minor) : undefined, words = x.what ? (r.role === 'known' ? edited(c, id, { text: x.what, name: upper(x.what) }) ?? [] : [{ ...r, name: upper(x.what), ...(r.role === 'note' ? { text: x.what } : {}) }]) : [r];
      this.change(words.map((n) => does && n.id === id && 'role' in n ? { ...n, does } : n)); if (w.day || w.at) this.change(moved(c, id, w.day ?? this.dayFor(this.planOf(id), w.at), w.at)); return;
    }
    // "That was a gift", "it was travel": the name of a kind of spending says where it belongs. The shop keeps its name, and by that the next one lands there too (#128).
    const into = x.what && !x.money && !x.who && !w.day && !w.at && r.effects.some((e) => e.kind === 'moves' && this.d.isSpend(e.thing)) ? this.spendNamed(x.what, r.effects.find((e) => e.kind === 'moves')!.unit!) : undefined;
    if (into && !r.effects.some((e) => e.thing === into)) { this.change([{ ...r, effects: r.effects.map((e) => (e.kind === 'moves' && this.d.isSpend(e.thing) ? { ...e, thing: into } : e)) }]); return; }
    const paid = r.effects.some((e) => e.kind === 'moves'); let effects = r.effects;
    const plan = r.effects.find((e) => e.kind === 'serves' && isMoney(e.unit));
    if (x.money && plan) effects = (plan.unit === x.money.currency ? withAmount(r.effects, x.money.minor) : undefined) ?? this.forPlan({ ...x, do: 'spend', what: x.what || r.text || '' }, plan.thing, x.money.minor, x.money.currency);
    else if (x.money) effects = (r.effects[0]?.unit === x.money.currency ? withAmount(r.effects, x.money.minor) : undefined) ?? this.legs({ ...x, do: 'spend', what: x.what || r.text || '' }, x.money.minor, x.money.currency);
    else if (x.measure?.n !== undefined) effects = r.effects.map((e) => e.kind === 'reads' && e.unit === x.measure!.unit ? { ...e, n: x.measure!.n } : e);
    if (x.what && paid) { const to = this.kind(x.what, r.effects.find((e) => e.kind === 'moves')!.unit!); effects = effects.map((e) => e.kind === 'moves' && this.d.isSpend(e.thing) ? { ...e, thing: to } : e); }
    const day = w.day ?? (w.at ? this.dayFor(r, w.at) : r.when.day), at = w.at ?? r.when.start?.slice(11), when = { ...r.when, day, ...(x.measure?.unit === 'min' && x.measure.n && r.when.start && !r.effects.some((e) => e.kind === 'reads') ? { minutes: x.measure.n } : {}), ...(at ? { start: !w.at && !w.day ? r.when.start! : r.state === 'done' ? this.at(day, at) : wall(day, at) } : {}) };
    if (!x.who && canon(effects) === canon(r.effects) && canon(when) === canon(r.when) && (!x.what || fold(x.what.trim()) === fold((r.text ?? '').trim())) && (x.money || x.what || w.day || w.at)) { this.same = true; return; }
    // Only a sum stands on the sentence that said it. A day or a word does not: two devices that put right one thing each would both have written there, and the one could not be taken back without the other (#118).
    const next = { ...r, effects, when, ...(x.what ? { text: upper(x.what) } : {}) }; if (!x.money) { this.change([next]); return; }
    this.put({ ...next, from: [...(r.from ?? []).filter((s) => s.id !== this.from), { id: this.from, as: 'said', n: x.money.minor, unit: x.money.currency }] });
  }
}
/** The one part of their words that names this and has one figure: "300 for tea" of "500 for cab and 300 for tea". */
const inPart = (text: string, what: string): string | undefined => { const w = terms(what), of = text.split(/(?:[,;\n]| and | aur | y | et | und | plus )+/iu).filter((p) => (p.match(FIGURE) ?? []).length === 1 && terms(p).some((x) => w.includes(x))); return of.length === 1 ? of[0] : undefined; };
/** Their own words with the figures taken out: what must be there again when a sum in them is put right. */
const wordsOf = (t: Thing): string => (t.text ?? t.name).replace(FIGURE, '#');
const FIGURE = /\d[\d,]*(?:\.\d+)?/g, figure = (m: { minor: number; currency: string }): string => String(m.minor / 10 ** digitsOf(m.currency));
/** Whose it is was put right, and nothing else. Of a medicine nothing goes over by that: which hours and which past of it would go too, nobody said (#118). */
const onlyWhose = (x: Deed): boolean => x.do === 'correct' && !!x.who && !x.what && !x.money && !x.measure && !x.when.day && !x.when.at && !x.repeat;
/** What an account is called, when the words name one and nothing else: "my HDFC account", "bank balance". Empty: just the account. */
const accountSaid = (what: string): string | undefined => /^(?:(?:my|the|our|mer[aei]) )*((?:[\p{L}\d&.-]+ ){0,3}?)(?:(?:bank )?account(?: balance)?|(?:bank )?khaa?t[ae]|bank(?: balance)?|(?:account )?balance)$/iu.exec(what.trim().replace(/\s+/g, ' '))?.[1].trim().toLowerCase();
const OWN_KIND = /^(?:salary|savings?|current|main|joint|own|home|business|personal)$/;
const owedLine = (who: Id, unit: string, home: string): Id => `owed:${who}${unit === home ? '' : `-${unit.toLowerCase()}`}`;
