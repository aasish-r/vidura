// One sentence, from the moment it is said to the answer that stays with it. The assistant decides what is meant; everything it needs is given here, and every write is made here.
// Few writes, each whole: the words at once, what goes to a model right before it goes, then the one change they caused, then the answer. A stop between any two loses nothing and does nothing twice.
import type { Put } from './medicine-card.ts';
import { askedAbout } from './called.ts';
import { mustNot } from './must-not.ts';
import { ruleText, inCalendar } from './answers/rows.ts';
import { dosesNow, oftenOf, ringsNow } from './doses.ts';
import { addDays, canon, isMoney, type Day, deviceOf, doseName, EVENED, fold, type Future, givesWay, type Happening, type Id, instant, isDose, isTask, isThing, mins, type Rec, sentField, spotOf, type Stamp, type Thing, timeOf, wall, type Wall, goesBy } from '@vidura/core';
import { type Deed, again, alsoAt, type Answer, askFirst, blank, BODY, fillIndia, firstHour, lacksIndia, lacksList, listHere, NoTable, type Hands, type Input, type JobName, keptNone, type Me, type Medicine, type Named, notTold, type Option, putIt, putOn, say, sealed, secretKind, type Standing, type Sent, settle, type Took, turn, type Voice, whoseIs, type Why, type Wished, without, WRITES, type Asks, asTask, type Pending, tongue, voiceFor, yesOrNo, carePage, dangerAtOnce, guard, keepable, secrets, saysMedicine, namesOne, namedIn } from '@vidura/assistant';
import type { Open } from '@vidura/sync';
import type { Doubts, Held } from './doubt.ts';
import { COMMON_PLACE, reminds } from '@vidura/assistant/remind';
import type { Done, FutureCard, Go, Turn } from './api.ts';
import { moment } from './answers/futures.ts';
import { causes, doubtOf, pickIn, turnOf } from './answers/said.ts';
import { forget, goesWith, happening, marked, ownTurn, pieceMoves, stillSaid, toSave } from './commands.ts';
import { toldByBank } from './bank.ts';
import { file, legsFor } from './deeds.ts';
import { isWork } from './work.ts';
import { idsFrom } from './made-of.ts';
import { lookOn } from './look-open.ts';
import { upper, weekday } from './format.ts';
import { L, SEALS } from './lines.ts';
import { earlier, named, notFor } from './look.ts';
import { dayEnds } from './near.ts';
import { broughtUp, openHours } from './open-hour.ts';
import { paysNow } from './pays.ts';
import { nextRing, promises } from './ringing.ts';
import { countryOf, nearby, currencyOf } from './place.ts';
import type { Relay } from './relay.ts';
import { aboutOne, causedBy, madeOf, stillOf } from './twins.ts';
import { CONSENT, covered, isHeld, type Less, type Reply, replyOf, type Waits, waits, WAITS_DAYS, type Weighing, WENT, wentMark } from './reply.ts';
import { hourBefore, type Since, sinceSaid, withSince } from './since-said.ts';
import { sealedAt, sealedLine, sealedValues } from './sealed.ts';
import type { Ctx } from './views/types.ts';
import { kept as keeps } from './clean.ts';
import { faultOf } from './fault.ts';
import { asPlanned, untold } from './untold.ts';
import { hasLabs } from './answers/lab-here.ts';
import type { Near } from './lab-said.ts';
import { NotRead } from './not-read.ts';
import type { Shelves } from './shelf.ts';
import { appsNow, wordFor } from './apps.ts';
import { hushed, listed } from './hush.ts';
import { anySent, entryOf, namesOf, sentOf, together, whole, without as less } from './went.ts';

export interface Told {
  /** What they share with others, once it is open. */
  shelves?(): Shelves | undefined; /** The same for a sentence, while there is a group that is not over. */ sharing?(ctx: () => Ctx): Hands['shelves'];
  ctx(at?: { day: Day; now: string }): Ctx;
  change<T>(work: (c: Ctx) => T): T;
  clock(): number;
  /** Refuses by itself while words may not leave: see `Host`. */
  relay?: Relay; locale: string; zone: string; zoneNow?(): string;
  /** What is to be stored for it. 'finger': the lock has to be opened first. 'none': there is no lock here. */
  seal(kind: string, value: string, anew?: boolean): Promise<{ locked?: string } | 'finger' | 'lost' | 'none' | 'offline'>;
  /** Is there a lock here at all? Only then is it offered. */
  canSeal(): boolean;
  /** Sentences that wait for the answer to "Is there a secret in this?". */
  doubts: Doubts;
  /** May words go to a model now? */
  may(): boolean;
  /** May this person ask for help with a choice? Left out: yes. */
  weighs?(): boolean;
  /** Only for tests: the old rules read the sentence, and no model alone (#192). */
  rules?: true;
  /** How the table of number words is fetched, when a test wants another way. */
  fetches?(): Promise<void>;
  /** Whether a value that is told is written down: see `Options`. */
  labs?: true;
  /** The report that was handed over in the same breath, once it is read. */
  report?(): Promise<Near | undefined>;
  /** Work on a sentence has ended. What another device wrote about it meanwhile is looked at now. */
  met(): void;
}
export interface Turns {
  say(text: string, here: Go | undefined, onStep: ((t: Turn) => void) | undefined, id: Id): Promise<Turn>;
  /** `at`: pressed on a reminder, which may be long before it is filed. `open`: what one touch opened, for the sentence that waits under the lock. */
  choose(id: Id, key: string, at?: { day: Day; now: string }, when?: { day?: Day; at: string }, open?: Open): Promise<Done>;
  medicines(id: Id, set: Put[] | null): Promise<Done>;
  /** Read again what had to wait. Stops at the first sentence that still cannot be read. */
  /** `now`: something changed, such as the connection, so do not wait for the next try. The day's limit still holds. */
  again(now?: true): Promise<void>;
  /** The question whether words may go to a model was answered. A yes reads what waited for it at the next `again`. A no is said where each of them stands. */
  answered(yes: boolean): Promise<void>;
  /** The person wants the older sentences read as well. */
  release(): void;
  /** This sentence is being read right now. */
  busy(id: Id): boolean;
}
const FRESH = 15;                                                              // minutes a question may be answered in one word
/** How long a thing takes when nobody says. Shown as a time on the card, where it can be seen and corrected. */

export function turnsOf(o: Told): Turns {
  const working = new Map<Id, Promise<Turn>>(), caught = new Map<Id, { kind: string; value: string; over: boolean; anew?: boolean }>();
  const get = (id: Id): Happening | undefined => { const r = o.ctx().s.get(id); return r && !isThing(r) ? r : undefined; };
  const draw = (id: Id): Turn => { const c = o.ctx(), h = get(id); return h ? turnOf(c, h) : doubtOf(c, id) ?? { id, said: '', at: '', state: 'kept', became: [] }; };
  /** What came back while a sentence is read, until the next write takes it along. */
  const back = new Map<Id, Sent[]>();
  /** What this device sent stands in a field of its own beside the answer. No answer can shorten it, and no other device writes there. */
  const mine = () => sentField(o.ctx().s.device), ownSent = (h: Happening | undefined): Sent[] => (h as unknown as Record<string, Sent[]> | undefined)?.[mine()] ?? [], withSent = (h: Happening, sent: Sent[]): Happening => ({ ...h, [mine()]: sent.length ? sent : undefined });
  /** What was known of a sentence when the work on it began. Something may come in from another device meanwhile, and the answer that is made here does not know of it. */
  const began = new Map<Id, { known: string[]; there: Set<string>; replaced: string[]; deeds: Deed[]; less: Less[]; /** What the answer before had made is no longer what an Undo of this one takes back. */ over?: true; since?: Since }>();
  const begin = (id: Id) => { const all = get(id) ? causedBy(o.ctx(), id).map((x) => x.at) : [], r = replyOf(get(id)); began.set(id, { known: r && r.state !== 'reading' ? r.counts ?? all : [], there: new Set(all), replaced: [], deeds: r?.deeds ?? [], less: r?.less ?? [] }); };
  /** A better answer takes the place of what this sentence had made. It does not count it any more, and that is all: so it can stand again where another device's answer does count it (twins.ts). */
  const replace = (c: Ctx, id: Id, at: string, deeds: Deed[]): boolean => {
    const b = began.get(id), name = b?.since?.name ?? aboutOne(deeds, b?.deeds ?? []), { less, took } = name ? madeOf(c, id, name, deeds[0].dose ? deeds[0].when.day : undefined) : { less: undefined, took: false }, of = (x: Stamp) => c.s.history.get(x)?.ops ?? [];
    // A change of which nothing is left is replaced as a whole. One that somebody had taken back is still known, or it would look like another device's Undo of the whole sentence.
    const out = new Set(less ? less.filter((l) => of(l.at).every((o) => l.ids.includes(o.id))).map((l) => l.at) : [at]), parts = [...b?.less ?? [], ...less?.filter((l) => !out.has(l.at)) ?? []], still = stillOf(parts);
    if ([...out, ...parts.map((l) => l.at)].some((x) => c.s.history.get(x)?.old)) throw new Error('nothing to undo');
    if (b) { b.known = b.known.filter((x) => { const y = c.s.numberOf(x) ?? x; return !out.has(y) || c.s.undone(y); }); b.replaced.push(...out); b.less = parts; b.over = true; }
    // What somebody has worked on since goes with the answer itself (`withSince`), all of that medicine, so that an Undo of the answer finds it: its other hour was silent (#86, row 65).
    const goes = new Set(b?.since ? less?.flatMap((l) => l.ids).filter((i) => c.s.get(i)) : []); if (b?.since) b.since.goes = [...goes];
    c.s.agree(id, (x, i) => goes.has(i) || (!out.has(x.at) && still(x, i)), 'vidura'); if (less && deeds[0].dose) hourBefore(c, id, less.flatMap((l) => l.ids)); return took;
  };
  /** A typed "no" is a sentence of its own, and speaks of one medicine of the sentence before it. The milk and the other tablets of that sentence stay, as they do when "No" is tapped. */
  const lent = new Set<Id>();
  const ofAnother = (c: Ctx, at: string, deeds: Deed[]): boolean => {
    const id = c.s.history.get(at as Stamp)?.from, r = replyOf(id ? get(id) : undefined); if (!id || !r?.question || !aboutOne(deeds, r.question.had ?? r.deeds ?? [])) return false;
    if (!began.has(id)) { begin(id); lent.add(id); } began.get(id)!.deeds = r.question.had ?? r.deeds ?? []; replace(c, id, at, deeds); return true;
  };
  const counted = (c: Ctx, id: Id, r: Reply): Pick<Reply, 'counts' | 'asked' | 'less'> => { const b = began.get(id), had = replyOf(get(id))?.asked, asked = [...new Set([...had ?? [], ...r.asked ?? [], ...b?.replaced ?? []])]; return { counts: r.counts && !b ? r.counts : [...new Set([...(r.counts ?? []).filter((x) => !b?.replaced.includes(c.s.numberOf(x) ?? x)), ...b?.known ?? [], ...causedBy(c, id).map((x) => x.at).filter((at) => deviceOf(at) === c.s.device && ![...b?.there ?? []].some((x) => c.s.numberOf(x) === at))])], ...(asked.length ? { asked } : {}), ...(b?.less.length ? { less: b.less } : {}) }; };
  /** A sentence that brought up the care page is one for good, also once a model has read it. With the quiet line it is one as long as the line stands, or when it was made a task under it. */
  const stays = (h: Happening): boolean => { const r = replyOf(h); return r?.state === 'care' || !!r?.hush; };
  /** Does it speak of a medicine, by a word for one, by a name people know, or by one of their own? Where the rules cannot tell yet, the records do (said.ts). */
  const ofMedicine = (c: Ctx, said: string): boolean => { try { return saysMedicine(said) || namesOne(said) || namedIn(said, medicinesOf(c)).length > 0; } catch { return false; } };
  const write = (id: Id, { cleared: _, ...reply }: Reply, text?: string) => o.change((c) => { const h = c.s.get(id) as Happening | undefined; if (h) c.s.commit(c.w.me, [{ ...withSent(h, together(ownSent(h), back.get(id))), ...(text !== undefined ? { text } : {}), reply: { ...reply, ...(ofMedicine(c, text ?? h.text ?? '') ? { medicine: true as const } : {}), ...(stays(h) ? { hush: true as const } : {}), ...counted(c, id, reply), ...(o.doubts.cleared(id, text ?? h.text) && openStill(reply) ? { cleared: true as const } : {}) } as unknown as Record<string, unknown>, effects: (reply.uses ?? []).map((thing) => ({ thing, kind: 'uses' as const })) }]); });

  /**
   * Written down where it leaves: in the sentence's record and on the disk before the first letter goes, so that an app that is closed or killed a moment later
   * still knows. With a vault a mark of its own goes along, because another device may forget the sentence before it has heard that its words went.
   */
  const note = (id: Id, one: Sent): { took(): void } => {
    let fresh = false, marked = false;
    o.change((c) => {
      const h = get(id); if (!h) throw new Error('forgotten'); const had = ownSent(h), sent = together(had, [one]); fresh = sent.length > had.length; marked = !!c.joined && !c.s.find(WENT);
      c.s.commit(c.w.me, [withSent(h, sent), ...(marked ? [wentMark()] : [])]);
    });
    /** It never left after all. */
    return { took() { if (fresh || marked) o.change((c) => {
      const h = get(id); if (h && fresh) c.s.commit(c.w.me, [withSent(h, less(ownSent(h), one))]); if (marked && !anySent(c.s)) c.s.commit(c.w.me, [{ id: WENT, gone: true }]);
    }); } };
  };
  /** One job for a sentence. Nothing goes for one that was forgotten, or that the yes does not cover, also when that happened while it waited for its turn. */
  async function send(id: Id, job: JobName, input: Input, took?: Took[]): ReturnType<Relay> {
    const may = () => { const h = get(id); return !!h && covered(o.ctx().s, h); }, one = entryOf(o.ctx().s, job, input, took); if (!may()) return { ok: false, why: 'no' }; if (!o.relay) return { ok: false, why: 'offline' };
    let noted: ReturnType<typeof note> | undefined; const r = await o.relay(job, input, () => { if (!may() || !o.may()) throw new Error('no longer'); noted ??= note(id, one); });
    // A way that does not say when the words leave is asked by its answer. Ours says it (relay.ts).
    if (r.ok || r.went || (!noted && (r.why === 'late' || r.why === 'broken' || r.why === 'refused'))) back.set(id, together(back.get(id), [{ ...one, ...(r.ok ? { got: keeps(r.out, whole(one, () => '')) } : {}), ...(r.by ? { by: r.by } : {}) }]));
    else noted?.took();
    return r;
  }
  /** Our own code failed after an answer: which mistake, and where, beside what it was given. */
  const failedAt = (id: Id, e: unknown) => { const last = back.get(id)?.at(-1) ?? ownSent(get(id)).at(-1); if (last) back.set(id, together(back.get(id), [{ ...last, fault: faultOf(e) }])); };

  /** The hands for one turn. Each asks for the records afresh, because they may change while a model is thinking. */
  function handsFor(id: Id, here: Go | undefined, at: { day: Day; now: string } | undefined, step: (r: Partial<Reply>) => void) {
    const kept: Partial<Reply> = {}, why: { last?: Why } = {}, behind: { asks?: Asks; of?: Id[] } = {}, own = get(id)?.text, me: Me = { ...meOf(o, id, here, at), ...(o.doubts.cleared(id, own) ? { cleared: own } : {}) }, of = new Set<Id>();
    /** Whatever the answer is worded, drawn or worked out from. Who somebody is and the hours of work are told to a model and never to the person. */
    const from = (ids: readonly (Id | undefined)[]) => { const all = namesOf(o.ctx().s, ids.filter((x) => x !== undefined)); if (!all.length) return; for (const x of all) of.add(x); kept.of = [...of]; };
    const hands: Hands = {
      me, f: o.ctx().f,
      async send<J extends JobName>(job: J, input: Input<J>, took?: Took[]) { if (here?.to === 'track' && here.add) { why.last = 'no'; return { ok: false, why: 'no' }; } if (job === 'weigh' || job === 'careful' || job === 'recall') from(took?.flatMap((t) => t.of) ?? []); if (namesEvent(o.ctx(at), input as object, took)) { why.last = 'no'; return { ok: false, why: 'no' }; } const r = await send(id, job, input as Input, took); if (!r.ok) why.last = r.why; return r; },
      async find(words, among) { const c = o.ctx(at); return named(listed(c), words, among).map((n) => (inCalendar(happening(c, n.id)) ? { ...n, theirs: true as const } : n)); },
      stands(id, until) { return standsNow(o.ctx(at), id, until); },
      pays(d) { return paysNow(o.ctx(at), id, d); },
      async commit(deeds, before) {
        const bank = deeds.some((d) => d.money && !d.repeat) && toldByBank(o.ctx(at), true) ? (o.ctx(at).bank ?? await import('./bank-told.ts').catch(() => { throw new NotRead('bank'); })).explain : undefined;
        return o.change((c) => {
          const instead = before && c.s.numberOf(before);
          if (!get(id)) throw new Error('forgotten');                          // while it was read: nothing is made of words that are gone
          const now = at ? o.ctx(at) : c;
          // "7 pm", said after "Remind me to call Asha", replaces what the earlier sentence had made. That is no other reading of this one, so it is taken back like anything else.
          let took = false; if (instead) { if (causedBy(c, id).some((x) => x.at === instead)) took = replace(c, id, instead, deeds); else if (!ofAnother(c, instead, deeds)) c.s.undo(instead, c.w.me); }
          const f = file(now, took ? [] : deeds, id, me.currency, here, bank), since = instead ? began.get(id)?.since : undefined; if (since && !f.cannot) f.recs = withSince(now, since, f.recs); const by = deeds.every((d) => d.do === 'plan_day' || d.do === 'plan_week') ? 'vidura' : c.w.me, was = asPlanned(c, f.recs.map((x) => x.id)), piece = deeds.length === 1 && deeds[0].do === 'move' && deeds[0].when.day && deeds[0].id && !deeds[0].dose ? pieceMoves(c, deeds[0].id) : undefined, met = deeds.length === 1 && deeds[0].do === 'move' && deeds[0].id && !deeds[0].dose ? ownTurn(c, deeds[0].turns?.length === 1 ? deeds[0].turns[0] : deeds[0].id, deeds[0].when.day) : undefined, ch = f.recs.length ? c.s.commit(by, f.recs, { from: id }) : undefined;
          const touches = deeds.some((d) => d.do === 'move' || d.do === 'drop') ? untold(now, was) : undefined;
          if (f.forget.length) {
            // What came back for the sentence that asked for it is about what is gone.
            const too = stillSaid(c, forget(c, f.forget.flatMap((x) => [x, ...goesWith(c, x)]), id)); back.delete(id);
            if (too) behind.of = too.of; if (too) behind.asks = { text: too.text, options: [{ key: 'too', label: too.label, deeds: too.ids.map((x) => ({ do: 'forget', id: x, what: '', when: {} })) }] };
          }
          const rings = ringsNow(now, deeds);
          const at_ = piece && ch ? happening(c, piece.id)?.when.day : undefined;   // read back from the records
          return { ...(rings.length ? { rings } : {}), ...(f.cannot ? { cannot: f.cannot } : {}), change: ch?.ops.length ? ch.at : '', ...(ch?.ops.length && touches !== undefined ? { untold: touches } : {}), ...(f.placed !== undefined ? { placed: f.placed, left: f.left ?? 0 } : {}), ...(f.rest ? { now: f.now ?? '', rest: f.rest } : {}), ...(f.same ? { same: true as const } : {}), ...(f.told ? { told: f.told } : {}), ...(f.settled ? { settled: f.settled } : {}), ...(met && ch?.ops.length ? { met: happening(c, met.id)!.when } : {}), ...(at_ ? { part: { to: at_, n: piece!.n, from: piece!.from, stays: piece!.stays } } : {}) };
        });
      },
      async road() { const m = await import('./on-road.ts').catch(() => { throw new NotRead('what is on record did not come'); }), c = listed(o.ctx(at)), { onRecord } = await cardsOf(); return m.onRoad(c, { currency: me.currency, ...(me.hours ? { hours: me.hours } : {}) }, saidBefore(o.ctx(at), id).slice(-3), onRecord(c)); },
      ...((x) => (x ? { shelves: x } : {}))(o.sharing?.(() => o.ctx(at))),
      async undo(yes) {
        // Said right after something that is shared: that is what they mean, and not an older thing of their own.
        const last = yes ? undefined : saidBefore(o.ctx(at), id).at(-1), shared = last && replyOf(last)?.change; if (typeof shared === 'string' && shared.startsWith('shelf:')) { if (o.shelves?.()?.undo(shared)) return { is: 'done' }; return { is: 'nothing' }; }
        const { takeBack } = await import('./take-back.ts');   // fetched before anything is changed: where it does not come, nothing is taken back, and the answer says that it did not work
        return o.change((c) => { const { of: ids, ...b } = takeBack(c, id, yes, o.doubts.all().map((x) => x.now)); if (b.is !== 'nothing') from(ids); return b; }); },
      async futures(q) {
        const { cards, factIn, futures, proposal, waysFrom, weighed } = await choices(), c = listed(o.ctx(at)), w = proposal(c, q); if (!w) return null; const [fs, i] = [futures(c, w), 0], x = weighed(c, w, fs, i), quote = earlier(c, [q.what, q.who?.name].filter(Boolean).join(' '), id, notFor(c, q.said));
        from([...waysFrom(w, fs), quote?.id]);
        Object.assign(kept, { weigh: w, at: i, cards: cards(c, w, fs, i), ...(fs.length > 2 ? { more: true as const } : {}), facts: x.facts.map((f) => ({ text: factIn(c, f), ...(f.about ? { about: f.about } : {}) })), ...(quote ? { quote: quote.id } : {}) });
        const { among } = w.spend ? givesWay(c.s, w.spend.unit, c.today) : {};
        return { ...x, ...(quote ? { earlier: quote } : {}), ...(among ? { among: among.map((t) => ({ id: t.id, name: t.name })) } : {}) };
      },
      async givesWay(fund) { return o.change((c) => { const next = marked(c, fund), ch = next.length ? c.s.commit(c.w.me, next) : undefined; return ch?.ops.length ? ch.at : ''; }); },
      askedEnd: (ids) => saidBefore(o.ctx(at), id).some((x) => ((replyOf(x)?.question?.options ?? []) as Option[]).some((y) => y.key === 'over' && y.deeds?.some((d) => !!d.id && ids.includes(d.id)))),
      async limitsAt(most) { const m = await import('./hours-record.ts').catch(() => { throw new NotRead('the hours of work did not come'); }), now = o.ctx(at), wrong = m.limitWrong(now, most); if (wrong === 'no') return { no: true }; if (wrong) { const works = m.shorter(now, most.day!); return { usual: m.usualDay(now), ...(works ? { works } : {}) }; } const recs = m.limitRecs(now, most); return { change: recs.length ? o.change((c) => c.s.commit(c.w.me, recs, { from: id }).at) : '' }; },
      apps: () => appsNow(o.ctx(at)), async appIs(x) { return o.change((c) => c.s.commit(c.w.me, x.ids.flatMap((i) => wordFor(c, i, x.as)), { from: id }).at); },
      async focus(all) { const m = await import('./focus-told.ts').catch(() => { throw new NotRead('the focus did not come'); }); return o.change((c) => { const ids = idsFrom(c, id), { recs, line, other } = m.focusTold(c, all, () => ids('do')); return { ...(recs.length ? { change: c.s.commit(c.w.me, recs, { from: id }).at } : {}), line, ...(other ? { other } : {}) }; }); },
      async worksAt(w, most) { const m = await import('./hours-record.ts').catch(() => { throw new NotRead('the hours of work did not come'); }); return m.goodWorks(w) ? o.change((c) => (m.sides(c), c).s.commit(c.w.me, [...m.workRecs(c, w), ...(most ? m.limitRecs(c, { day: most }) : [])], { from: id }).at) : ''; },
      async ahead(asks, question) { const m = await aheadOf(), l = m.begin(listed(o.ctx(at)), id, asks, own ?? '', here?.to === 'turn' ? here.id : undefined, question); if (l) kept.look = l; return !!l; },
      async due(until) { return (await choices()).dueBy(listed(o.ctx(at)), until); },
      never(q, how) { const c = listed(o.ctx(at)), n = mustNot(c, q, askedAbout(c, q), how ?? 'choice', id); if (n && !how && !n.beside && (!n.look || n.likely)) from(n.ids); return n; },
      async days(q) { const { ownDays, idsIn } = await import('./own-days.ts').catch(() => { throw new NotRead('the days could not be looked up'); }); const c = listed(o.ctx(at)), l = ownDays(c, q, id); if (l.days.some((d) => d.rows.some((r) => !c.s.get(r.id)))) l.partly = true; from(idsIn(l)); return l; },
      async differs(mondays) { const { mostDifferent, standsOut } = await import('./answers/different.ts').catch(() => { throw new NotRead('the weeks could not be looked up'); }), c = listed(o.ctx(at)), x = mostDifferent(c, mondays); return 'day' in x ? { ...x, line: standsOut(c, x.day) } : x; },
      async look(q) { const { look } = await lookUp(), c = listed(o.ctx(at)), l = look(c, q, id); if (l.ask) kept.ask = l.ask; from([...l.found.map((f) => f.id), ...l.sums.flatMap((s) => s.of ?? [])]); kept.sums = [...kept.sums ?? [], ...l.sums.map(({ value, covers }) => ({ value, covers }))]; return l; },
      async body(text) {
        // Fetched with the first sentence of that kind. Without them it goes the usual way.
        const c = o.ctx(at); if (!o.labs && !hasLabs(c) && !BODY.test(text)) return undefined;
        return (await import('./lab-said.ts').catch(() => undefined))?.ofBody(c, text, { writes: !!o.labs, report: async () => o.report?.(), id: () => idsFrom(o.ctx(), id)('do'), of: id, change: o.change, commit: hands.commit, here: () => !!get(id), sums(x) { kept.sums = x; } });
      },
      step(a) { step({ ...(a.state ? { state: a.state } : {}), ...(a.line ? { line: a.line } : {}), ...(a.show ? { show: a.show } : {}), ...(a.state === 'choosing' ? kept : kept.sums ? { sums: kept.sums } : {}) }); },
    };
    return { hands, kept, why, behind };
  }

  /** The assistant's answer as it is stored. */
  function replyFor(id: Id, a: Answer, kept: Partial<Reply>, why: Why | undefined, was?: Reply): Reply {
    // What was just forgotten leaves its name here neither in the deed nor in the question that asked for it.
    const forgot = a.deeds.some((d) => d.do === 'forget'), deeds = a.deeds.filter((d) => d.do !== 'forget'), idsOf = (ds: { id?: Id }[] | undefined) => (ds ?? []).flatMap((d) => (d.id ? [d.id] : []));
    const of = namesOf(o.ctx().s, [...forgot ? [] : [...kept.of ?? [], ...was?.of ?? []], ...idsOf(deeds), ...idsOf(was?.deeds), ...a.question?.options.flatMap((x) => [...idsOf(x.deeds), ...(x.gives ? [x.gives.id] : [])]) ?? []]);
    const choosing = a.state === 'choosing', change = a.change || undefined, page = a.opens === 'known' || a.opens === 'leaves' || a.opens === 'reads' ? { to: a.opens } as Go : undefined, leaving = a.opens === 'forgetEverything' ? 'forget' as const : undefined, held = caught.get(id);
    return {
      state: a.state, ...(a.opens === 'export' ? { line: L.noFile } : a.line ? { line: a.line } : {}), ...(change ? { change } : {}), ...(deeds.length ? { deeds } : {}),
      ...(a.question ? { question: (({ pending: _, ...q }) => q)(change ? withOwners(knowsWhat(a.question, deeds)) : broughtUp(withOwners(knowsWhat(a.question, deeds)), get(id)?.text ?? '', o.ctx().now)), ...(a.question.pending ? { pending: a.question.pending } : {}) } : {}),
      ...(a.medicines?.length ? ((rows) => (rows.length ? { medicines: rows, state: 'asking' as const, question: cards!.asksRight(rows) } : {}))(cards!.rowsFor(o.ctx(), a.medicines)) : {}),
      ...(held && a.state === 'stopped' ? { sealedKind: a.sealed?.name ?? '', question: { text: held.over ? L.sealedAlready(SEALS[held.kind]) : L.sealOffer, options: [{ key: 'seal', label: held.over ? L.takePlace : L.sealIt }, { key: 'forget', label: L.forgetNumber }] } } : a.sealed ? { sealedKind: a.sealed.name } : {}),
      ...(choosing ? { ...kept, cards: inOrder(kept.cards, a.order), ...(a.order?.quote ? {} : { quote: undefined }) } : {}), ...(!choosing && kept.ask ? { ask: kept.ask } : {}), ...(!choosing && kept.sums?.length ? { sums: kept.sums } : {}),
      ...(a.show?.length ? { show: a.show } : {}), ...(a.near ? { near: a.near, ...(a.nearSays ? { nearSays: a.nearSays } : {}) } : {}), ...(a.same ? { same: a.same } : {}), ...(a.care ? { care: { ...a.care, foot: a.care.foot ?? L.careFoot } } : {}),
      ...(a.from?.length ? { from: a.from } : {}), ...(a.on ? { shows: { view: 'group' as const, in: { id: a.on } } } : a.opens === 'whatNow' ? { shows: { view: 'whatNow' as const, in: {} } } : a.opens === 'ahead' && kept.look ? { shows: { view: 'ahead' as const, in: { turn: id } }, look: kept.look } : a.opens === 'different' && a.week ? { shows: { view: 'different' as const, in: { day: a.week } } } : a.opens === 'planned' && change ? { shows: { view: 'planned' as const, in: { change } } } : {}), ...(page ? { go: page } : {}), ...(leaving ? { leaving } : {}), ...(a.opens === 'could' ? { could: true as const } : {}),
      ...(a.fits ? { fit: true as const } : {}), ...(a.whole ? { whole: true as const } : {}), ...(a.uses.length ? { uses: a.uses } : {}), ...(of.length ? { of } : {}), ...(a.again ? { waits: waitsFor(why) } : {}), ...(a.provisional ? { provisional: true as const } : {}), ...(a.wish ? { wish: a.wish } : {}), ...(a.asksDose ? { asksDose: true as const } : {}), ...(a.beside ? { beside: true as const } : {}),
    };
  }

  /** Read, answered and closed: the "No, go on" was for this once. While a question of its own stands, or it waits for a connection, it is the same once. */
  const openStill = (r: Reply): boolean => !!r.waits || r.state === 'reading' || r.state === 'asking' || r.state === 'choosing';
  const closed = (id: Id): void => { const r = replyOf(get(id)); if (!r || !openStill(r)) o.doubts.done(id); };
  /** One fetch, however many wait for it. */
  /** The rules for a question about the records come when one is asked. Without them it is not read yet, and is read again later. */
  const road = () => import('@vidura/assistant/one-road').catch(() => { throw new NotRead('the one road did not come'); });
  const choices = () => import('./choices.ts').catch(() => { throw new NotRead('what weighs a choice did not come'); });
  const aheadOf = () => import('./ahead.ts').catch(() => { throw new NotRead('the look ahead did not come'); });
  const lookUp = () => import('./look-up.ts').catch(() => { throw new NotRead('the rules for looking up did not come'); });
  let coming: Promise<void> | undefined; const fetched = () => coming ??= (o.fetches ?? fillIndia)().catch(() => { throw new NotRead('the table did not come'); }).finally(() => { coming = undefined; });
  const lacks = (text: string, ours = false): boolean => lacksIndia(text) || lacksList(text, ours);
  /**
   * A table of number words is a file of its own (docs/decisions/135). A sentence that needs it waits for it here, before anything of it is written, sent or answered, and so does one
   * beside which such words stand on record: a name, a thing to do, what was said last. When it does not come, nothing has been read.
   */
  const table = (id: Id, at: Parameters<typeof meOf>[3], ...texts: string[]): Promise<void> | undefined => (lacks(texts.join('\n')) || lacks(JSON.stringify(meOf(o, id, undefined, at)), true) || (!listHere() && o.doubts.marks().length > 0) ? fetched() : undefined);
  /** The words beside a secret are such a file too (assistant/beside.ts). */
  /** Danger waits for no table: its words are known without one, also where a name on record would need it, and also when it never comes. */
  const tableFor = (id: Id, text: string): Promise<void> | undefined => (dangerAtOnce(text) ? undefined : table(id, undefined, text));
  /** What was found on the way can hold such a word too, a line from last year. The rules stop there by themselves (`NoTable`), and it is read once more with the table, if nothing had been made of it. */
  /** The card of a medicine is fetched with the first answer that has one. If it does not come, the answer fails as a whole and its words are kept: nothing of a medicine is left out without a word. */
  let cards: typeof import('./medicine-card.ts') | undefined; const cardsOf = async () => { cards ??= await import('./medicine-card.ts').catch(() => { throw new NotRead('the card of a medicine did not come'); }); return cards; };
  const withCards = async <T>(x: T): Promise<T> => { if ((x as Partial<Answer> | undefined)?.medicines?.length) await cardsOf(); return x; };
  async function wholly<T>(id: Id, work: () => Promise<T>): Promise<T> { try { return await withCards(await work()); } catch (e) { if (!(e instanceof NoTable) || causes(o.ctx(), id).changed.length) throw e; await fetched(); return withCards(await work()); } }

  /** `was`: it waited for the answer to "Is there a secret in this?", and this is the answer. */
  async function answer(id: Id, text: string, from: Go | undefined, onStep?: (t: Turn) => void, was?: Held): Promise<Turn> {
    // Asked before anything is written down, and before anything else is asked of anybody.
    if (!was && !get(id)) {
      if (o.doubts.get(id)) return draw(id); const marks = await wholly(id, async () => askFirst(text, meOf(o, id, from, undefined), o.doubts.marks()));
      if (marks) { const c = o.ctx(), { address: _, reads: __, ...v } = voiceFor('', text), said = text.trim(), hits = sealed(said), by = firstHour(said, c.now); o.doubts.add({ id, text: said, ...(by ? { by: by as Wall } : {}), day: c.today, now: c.now, voice: { address: '', ...v }, marks, ...(!hits.length ? { again: true as const } : hits[0].kind === 'lock' && o.canSeal() ? { seals: true as const } : {}), ...(from ? { here: from } : {}) }); const t = draw(id); onStep?.(t); return t; }
    }
    const old = get(id), here = from ?? replyOf(old)?.here; if (old && replyOf(old)?.state !== 'reading') return draw(id);                                  // the same id is one sentence: this is its answer
    const c = o.ctx(), free = o.doubts.cleared(id, text) ? text : undefined, keep = keepable(text, free), at = old?.when.start ? { day: old.when.day, now: old.when.start } : was ? { day: was.day, now: was.now } : undefined, hit = free === undefined ? secrets(text)[0] : undefined;
    if (old && causes(c, id).changed.length) { finish(c, id); return draw(id); }                       // it was filed, and the app ended before the answer was written
    if (!old) o.change((x) => { x.s.commit(x.w.me, [{ id, act: 'said', seed: x.id(), by: x.w.me, via: 'said', text: keep, state: 'done', effects: [], when: { day: was?.day ?? x.today, start: was?.now ?? x.now }, reply: { state: 'reading', ...(free === undefined ? {} : { cleared: true }), ...(isNoting(here) ? { here: here as unknown as string } : {}) } }]); });
    if (was) o.doubts.drop(id);
    // A PIN and a code that works once are "code" to the reader, and no statement code. They are offered no place, whatever the page has room for.
    if (hit && ['pan', 'card', 'lock'].includes(hit.kind) && o.canSeal()) caught.set(id, { kind: hit.kind, value: hit.kind === 'card' ? (hit.as ?? hit.text).replace(/\D/g, '').slice(-4) : hit.kind === 'lock' ? sealed(text).map((x) => x.as ?? x.text).join(', ') : hit.as ?? hit.text, over: !!sealedAt(o.ctx().s, hit.kind).thing?.sealed });
    const show = (r: Partial<Reply>) => { const h = get(id); if (h && onStep) onStep(turnOf(o.ctx(), { ...h, reply: { ...h.reply, ...r } })); }; show({});
    const { hands, kept, why } = handsFor(id, here, at, show);
    const before = askedBy(o.ctx(at), id);
    let r: Reply; try { const onRoad = !o.rules, seen = onRoad ? undefined : await onPicture(id, text, here); if (seen) { write(id, seen); closed(id); return draw(id); } const a = await wholly(id, () => onRoad ? road().then((m) => m.oneRoad(text, hands)) : turn(text, hands)); r = replyFor(id, a, kept, why.last); r = await besidePicture(id, text, r, here); if (a.answers && before) { const left = over(before.id, r.state === 'asking' && !!r.question?.options.every((x) => x.key !== 'once'), a.state === 'care'); if (left.length) r.question = { ...r.question!, next: [...r.question!.next ?? [], ...left] }; } write(id, r, a.keep); if (a.state === 'stopped') looked(id, text, r, a); }
    catch (e) { failedAt(id, e); if (causes(o.ctx(), id).changed.length) finish(o.ctx(), id); else if (e instanceof NotRead) write(id, { state: 'kept', waits: 'late', line: L.notReadYet }); else write(id, { state: 'kept', line: say('failed', {}, voice(c, text)) }); }                       // whatever went wrong, the words are kept and that is said
    for (const x of lent) began.delete(x); lent.clear();
    closed(id); if (o.rules && replyOf(get(id))?.state === 'care') void dayOnPage(id, here); return draw(id);
  }
  /** The help page stands at once. Then, at its very end, the appointment that the sentence names: read here on the device, and nothing is filed before a tap. Without it the page is whole. */
  async function dayOnPage(id: Id, here: Go | undefined): Promise<void> {
    try { const text = get(id)?.text, put = text && await putOn(text, handsFor(id, here, undefined, () => {}).hands), r = replyOf(get(id)); if (put && r?.state === 'care' && r.care && !r.change) write(id, { ...r, care: { ...r.care, put } }); } catch { /* the page needs none */ }
  }
  /** Something was told on the page of an open look: the answer has the picture under it, which has changed by it. Where that part does not come, the answer is what it was. */
  async function besidePicture(id: Id, text: string, r: Reply, here: Go | undefined): Promise<Reply> {
    const on = here?.to === 'turn' ? replyOf(get(here.id))?.shows : undefined; if (on?.view !== 'ahead' || ofMedicine(o.ctx(), text)) return r;
    const m = await aheadOf().catch(() => undefined); return m?.beside(o.ctx(), id, (here as { id: Id }).id, on.in.turn, r, write) ?? r;
  }
  /** Said on the page of a look ahead that is still open: "Keep Ravi on Friday". Danger, a secret and a medicine are looked for first, as in any sentence, and what is not about the picture is read like any other. */
  async function onPicture(id: Id, text: string, here: Go | undefined): Promise<Reply | undefined> {
    const page = here?.to === 'turn' ? replyOf(get(here.id)) : undefined, on = page?.shows; if (page?.fit && !page.look && isSaid(text, 'seeFit')) { const done = await choose((here as { id: Id }).id, 'fit'); return done.ok ? { state: 'done', shows: { view: 'ahead', in: { turn: (here as { id: Id }).id } } } : undefined; }
    if (on?.view !== 'ahead' || dangerAtOnce(text) || guard(text) || secrets(text).length || ofMedicine(o.ctx(), text)) return undefined;
    return (await aheadOf()).saidOn({ ctx: () => listed(o.ctx()), write, change: o.change, choose }, id, (here as { id: Id }).id, on.in.turn, text);
  }
  /** "I do not keep those" is said of what is on record, and not of what was meant to be. So the record is read again after it was written. */
  function looked(id: Id, text: string, r: Reply, a: Pick<Answer, 'sealed'>): void {
    const stands = () => { const s = o.ctx().s, h = s.get(id); return [h, ...s.witnessedBy(id)].flatMap((x) => !x ? [] : isThing(x) ? [x.name, x.text ?? ''] : [x.text ?? '']); }; if (keptNone(text, stands())) return;
    write(id, r, '•••'); if (!keptNone(text, stands())) write(id, { ...r, line: say('secretUnsure', { kind: a.sealed?.name ?? '' }, { ...voiceFor('', text), address: '' }) }, '•••');
  }
  /** One question of a sentence is answered, and the next one takes its place under the same words. */
  const asksNext = (r: Reply, [{ pending, ...q }, ...left]: Asks[]): Reply => { r.state = 'asking'; r.question = { ...q, ...(left.length ? { next: left } : {}) }; if (pending) r.pending = pending; else delete r.pending; return r; };
  /** Away from the words it came from, a question says of what: "Plumber: How much was it?" */
  const ofWhat = (q: Asks): Asks => { const of = q.pending && 'deed' in q.pending ? q.pending.deed.what : ''; return of && !q.text.toLowerCase().includes(of.toLowerCase()) ? { ...q, text: `${of[0].toUpperCase()}${of.slice(1)}: ${q.text}` } : q; };
  /** Its question was answered in the next sentence, so it neither rings nor stands on the day any more. */
  /** `held`: the answer asks something itself ("8": morning or evening?). Then what waits comes after that, under the answer, and never beside it: a sum would be taken for the hour of a tablet (#116). What rings is never held back, or it would be silent, and "Only today" is an offer and no question. */
  const over = (id: Id, held = false, care = false): Asks[] => { const { question: q, pending: _, ...rest } = replyOf(get(id)) ?? { state: 'done' as const }, r: Reply = { ...rest, ...(care ? { hush: true as const } : {}) }, asks = held && !q?.next?.some((x) => x.rings); if (q?.next?.length && !asks) write(id, asksNext({ ...r, hour: true }, q.next)); else if (q) write(id, { ...r, state: 'done', line: r.line ?? say('noted', {}, voice(o.ctx(), get(id)?.text ?? '')), ...(q.rings ? { hour: true as const } : {}) }); return asks ? (q?.next ?? []).map(ofWhat) : []; };
  /** The plain answer for a sentence whose change stands and whose answer was never written. */
  const finish = (c: Ctx, id: Id) => { const all = causes(c, id).changed, change = all.at(-1)!.at; write(id, { state: 'done', change, counts: all.map((x) => x.at).filter((at) => deviceOf(at) === deviceOf(change)), line: say('noted', {}, { address: '', lang: 'en' }) }); };

  /** Only a touch comes here: `choose` is a command of the page. What is said, a model's answer, a mail or a record from elsewhere has no way to it. */
  async function answerDoubt(held: Held, key: string, open?: Open): Promise<Done> {
    const { id, text, here } = held; if (key === 'show') return await o.doubts.open(id, open) ? { ok: true } : { ok: false, need: 'finger' };
    // The words were read once before the question. After a new start the number words may have to come again.
    await table(id, undefined, text);
    if (key === 'go') {
      // With their eyes on the words, or not at all.
      if (!o.doubts.seen(id)) return { ok: false, need: 'finger' }; o.doubts.clear(id, text);
      const t = await run(id, () => answer(id, text, here, undefined, held)); return { ok: true, ...(t.change ? { change: t.change } : {}), ...(t.line ? { line: t.line } : {}), ...(t.go ? { go: t.go } : {}) };
    }
    if (key !== 'seal') return { ok: false };
    if (held.again) {
      // The words alone say nothing. That they are one was just said by a touch.
      const keep = held.marks.map((m) => (m.is ? '•••' : m.text)).join(''), v = held.voice, line = [say('secretCaught', { kind: secretKind(v) }, v), say('sayAgain', {}, v)].join(' ');
      o.change((x) => { x.s.commit(x.w.me, [{ id, act: 'said', by: x.w.me, via: 'said', text: keep, state: 'done', effects: [], when: { day: held.day, start: held.now }, reply: { state: 'stopped', line } }]); }); o.doubts.drop(id); return { ok: true, line };
    }
    const t = await run(id, () => answer(id, text, here, undefined, held)); return held.seals && caught.has(id) ? choose(id, 'seal') : { ok: true, ...(t.line ? { line: t.line } : {}) };
  }
  const choose = async (id: Id, key: string, at?: { day: Day; now: string }, when?: { day?: Day; at: string }, open?: Open): Promise<Done> => { const waiting = get(id) ? undefined : o.doubts.get(id); if (waiting) return answerDoubt(waiting, key, open); if (!working.has(id)) begin(id); try { return await chosen(id, key, at, when); } finally { if (!working.has(id)) began.delete(id); o.met(); } };
  async function chosen(id: Id, key: string, at?: { day: Day; now: string }, when?: { day?: Day; at: string }): Promise<Done> {
    const h = get(id), r = replyOf(h); if (!h || !r) return { ok: false };
    if (r.sealedKind !== undefined) {
      const held = caught.get(id); if (key !== 'seal' && key !== 'forget') return { ok: false };
      if (key === 'seal' && held) {
        // One came in from another device, or on the Sealed page, after this was asked: ask again.
        if (sealedValues(o.ctx().s, held.kind).length > 1) return { ok: false, line: L.keys.twoFirst(SEALS[held.kind]) };
        if (!held.over && sealedAt(o.ctx().s, held.kind).thing?.sealed) { held.over = true; const line = L.sealedAlready(SEALS[held.kind]); write(id, { ...r, question: { text: line, options: [{ key: 'seal', label: L.takePlace }, { key: 'forget', label: L.forgetNumber }] } }); return { ok: false, taken: true, line }; }
        const got = await o.seal(held.kind, held.value, held.anew).catch(() => 'none' as const); if (got === 'finger') return { ok: false, need: 'finger' };
        // Nothing opens what was sealed before. Starting again needs a yes of its own.
        if (got === 'lost') { held.anew = true; const line = L.keys.sealAnew; write(id, { ...r, question: { text: line, options: [{ key: 'seal', label: L.takePlace }, { key: 'forget', label: L.forgetNumber }] } }); return { ok: false, taken: true, line }; }
        if (got === 'none') return { ok: false, line: L.noLock }; if (got === 'offline') return { ok: false, line: L.keys.offline };
        o.change((c) => c.s.commit(c.w.me, [sealedLine(c, held.kind, got.locked)], { from: id }));
      }
      caught.delete(id); const line = key === 'seal' ? held ? L.isSealed : L.sayAgain : L.numberGone; write(id, { state: 'done', line }); return { ok: true, line };
    }
    // The quiet way to the care page, beside "Kept", or "More than that" to the question about all of a medicine. Nothing is waited for, the words stay as they are, and nobody is told.
    if (h.text && ((key === 'care' && r.near) || (r.state === 'asking' && r.question?.options.some((x) => x.key === key && (x as Option).care)))) { const { hands, kept } = handsFor(id, undefined, at, () => {}), page = replyFor(id, carePage(h.text, hands), kept, undefined, r); write(id, page); return { ok: true, ...(page.line ? { line: page.line } : {}) }; }
    if (key === 'put' && r.state === 'care' && r.care?.put && h.text) {
      const { hands } = handsFor(id, undefined, at, () => {}), a = await putIt(h.text, hands), { put: _, ...page } = r.care; if (!a?.change) return { ok: false };
      write(id, { ...r, care: { ...page, filed: true }, change: a.change, deeds: a.deeds }); return { ok: true, change: a.change };
    }
    // "Right" comes from the card alone, with its rows. No button elsewhere confirms a medicine that is not on the screen.
    if (r.medicines) return key === 'leave' ? medicines(id, null) : { ok: false, line: L.medicineRight };
    if (r.weigh) return pickWay(id, key);
    // "See how it fits", on the answer to a task that is on the list already.
    if (key === 'fit' && r.fit && !r.look) { const m = await aheadOf(), l = m.fit(listed(o.ctx()), r); if (!l) return { ok: false }; write(id, { ...r, look: l, shows: { view: 'ahead', in: { turn: id } } }); return { ok: true }; }
    if (r.look) { const m = await aheadOf(); return m.choose({ ctx: () => listed(o.ctx()), change: o.change, write, since: L.changedSince }, id, key); }
    // Nobody will read it, and it need not stay a dead end: it becomes a task, with the day and the hour that can be read here.
    const task = key === 'task' && r.state === 'kept' && isHeld(h) && !!h.text;
    // "I am there now" is true only once the phone has said where that is. Without it nothing is claimed, and the hour stands.
    const there = key === 'here' ? (r.question?.options as Option[] | undefined)?.find((x) => x.key === 'here')?.deeds?.[0]?.byPlace?.name : undefined; if (there && ![...o.ctx().s.things('place')].some((t) => t.name === there && spotOf(t))) key = 'later';
    let option = r.question?.options.find((x) => x.key === key) as Option | undefined;
    // "Another time", with the day and the hour in the same step. An hour that is over is said, and nothing is changed.
    if (when && option?.pending?.need === 'time' && r.state === 'asking') {
      const p = option.pending, c = o.ctx(), day = when.day; if (!pickIn(c, r).pick || !/^([01]\d|2[0-3]):[0-5]\d$/.test(when.at) || (day && !/^\d{4}-\d\d-\d\d$/.test(day)) || (!day && !p.deed.repeat)) return { ok: false };
      if (day && `${day}T${when.at}` <= c.now.slice(0, 16)) return { ok: false, line: say(day === c.now.slice(0, 10) ? 'hourGone' : 'dayGone', { time: c.f.clock(`${day}T${when.at}`) }, voice(c, h.text ?? '')) };
      const { part: _, ...was } = p.deed.when; option = { key: 'at', label: '', deeds: [...alsoAt(p, when.at), { ...p.deed, when: { ...was, ...(day ? { day } : {}), at: when.at as `${number}:${number}` }, sure: true }], ...(p.filed ? { instead: true } : {}) };
    }
    if (!task && (!option || r.state !== 'asking')) return { ok: false };
    // It does something this version has never heard of. Nothing is written, so the question stays open for the one that knows (proposal 040).
    if (option && beyond(option as Option)) return { ok: false, line: L.asideNewer() };
    await table(id, at, h.text ?? '', JSON.stringify(option ?? null));
    const b = began.get(id); if (b && r.question?.had) b.deeds = r.question.had;
    const since = option?.instead && option.deeds ? sinceSaid(at ? o.ctx(at) : o.ctx(), id, option.deeds as Deed[], b?.deeds ?? []) : undefined; if (b && since) b.since = since;
    const { hands, kept, why, behind } = handsFor(id, undefined, at, () => {}), a = await wholly(id, () => task ? asTask(h.text!, hands) : option?.says ? road().then((m) => m.oneRoad(h.text ?? '', hands, { asked: r.question!.text, with: option!.says!, ...(r.change && r.deeds?.length ? { filed: r.deeds as Deed[] } : {}) })) : settle((since ? { ...option, deeds: since.deeds } : option) as Option, h.text ?? '', hands, r.change)), said = replyFor(id, a, kept, (option as Option | undefined)?.unread ?? why.last, r);
    // What the sentence had made before it asked stays part of its answer, with its Undo.
    // A question behind which nothing is filed yet keeps its place, and what waited comes after it: a Yes that opens it is not lost (#110).
    let next = said.change || !r.change || began.get(id)?.over ? said : { ...said, change: r.change, ...(r.deeds ? { deeds: r.deeds } : {}), ...((option as Option | undefined)?.stands && r.line ? { line: r.line } : {}) }; if (r.question?.rings) next.hour = true; if (r.near === true) next.hush = true; if (r.question?.next?.length) if (a.state === 'asking' && a.question && (a.question.pending?.need === 'time' || !a.change)) next.question = { ...next.question!, next: [...next.question!.next ?? [], ...r.question.next] }; else next = asksNext(a.question && !next.line ? { ...next, line: a.question.text } : next, r.question.next);
    // The sentence behind what was forgotten still stands. That is said, with one way on, after whatever else there is to ask.
    if (behind.asks) next = next.state === 'asking' && next.question ? { ...next, question: { ...next.question, next: [...next.question.next ?? [], behind.asks] } } : { ...next, state: 'asking', question: behind.asks }; if (behind.of) next = { ...next, of: [...new Set([...next.of ?? [], ...behind.of])] };
    if (next.state !== 'asking') next = { ...next, tapped: true };
    write(id, next); closed(id); back.delete(id); return { ok: true, ...(next.change ? { change: next.change } : {}), ...(next.line ? { line: next.line } : {}) };
  }
  /** The card of a medicine. Only a touch comes here. What the page sends are fields; which record a row belongs to stands on the card that was drawn. */
  async function medicines(id: Id, set: Put[] | null): Promise<Done> {
    const h = get(id), r = replyOf(h); if (!h || !r?.medicines || r.state !== 'asking') return { ok: false }; const { fileCard, redrawn, setOn, stale } = await cardsOf();
    if (!set) { const { medicines: _, question: __, ...rest } = r; write(id, { ...rest, state: 'done', line: L.nothingChanged }); return { ok: true, line: L.nothingChanged }; }
    // What stood there when the card was drawn is not what stands there now: another device, or another sentence. It is drawn again, and nothing is written.
    if (stale(o.ctx(), r.medicines)) { write(id, { ...r, medicines: redrawn(o.ctx(), r.medicines) }); return { ok: false, line: L.changedSince }; }
    const c = o.ctx(), rows = r.medicines.flatMap((row) => { const p = set.find((x) => x.key === row.key); return !p || p.off ? [] : [setOn(c, row, p)]; }); if (!rows.length) return medicines(id, null);
    if (rows.some((x) => x.lacks.length)) { write(id, { ...r, medicines: r.medicines.map((x) => rows.find((y) => y.key === x.key) ?? x) }); return { ok: false, line: L.stillMissing }; }
    let already = false; const change = o.change((x) => { const recs = fileCard(x, rows, id, currencyOf(x.s, o.locale, o.zone)); already = recs?.length === 0; const ch = recs && x.s.commit(x.w.me, recs, { from: id }); return ch?.ops.length ? ch.at : undefined; }); if (already) { const { medicines: _, question: __, ...rest } = r; write(id, { ...rest, state: 'done', line: L.standsAlready }); return { ok: true, line: L.standsAlready }; } if (!change) return { ok: false, line: L.notTwice };
    const { medicines: _, question: __, ...rest } = r, line = L.medicinesStand(rows.length); write(id, { ...rest, state: 'done', line, change: r.change ?? change, counts: [...r.counts ?? [], change] }); return { ok: true, change, line };
  }
  /** What is chosen is what was drawn. If life has moved since, the choice is drawn again and nothing is written. */
  async function pickWay(id: Id, key: string): Promise<Done> {
    // Looked up after the file has come: a second tap meanwhile finds what the first one chose.
    const { cards, face, futures } = await choices(), h = get(id), r = replyOf(h); if (!h || !r?.weigh) return { ok: false };
    const c = o.ctx(), w = r.weigh, fs = futures(c, w), now = Math.min(r.at ?? 0, fs.length - 2); if (r.chosen) return { ok: false, line: L.alreadyChosen };
    if (key === 'another') { const i = fs.length > 2 ? (now + 1) % (fs.length - 1) : now; write(h.id, { ...r, at: i, cards: cards(c, w, fs, i) }); return { ok: fs.length > 2 }; }
    const drawn = r.cards ?? [], card = drawn.find((x) => x.key === key), fresh = cards(c, w, fs, now); if (!card) return { ok: false };
    if (key === 'no') { write(h.id, { ...r, state: 'done', chosen: key, line: L.nothingChanges }); return { ok: true, line: L.nothingChanges }; }
    if (past(c, w)) return { ok: false, line: L.hourPassed };
    if (face(fresh) !== face(drawn)) { write(h.id, { ...r, at: now, cards: fresh }); return { ok: false, line: L.changedSince }; }
    // `slot`: a deposit out of its rule is on record only from now on, and it is no part of what is bought.
    const f = fs[now], line = chosenLine(c, h.text ?? '', w, f), change = o.change((x) => {
      const extra = w.spend ? legsFor(x, w.what, w.spend.n, w.spend.unit, h.id, currencyOf(x.s, o.locale, o.zone)) : undefined, ids = idsFrom(x, h.id), next = toSave({ ...x, id: () => ids('do') }, f, { from: h.id }).map((n) => extra && !x.s.get(n.id) && !n.slot && n.effects.length ? { ...n, effects: extra.effects } : n);
      const ch = x.s.commit(x.w.me, [...(extra?.recs ?? []), ...next], { from: h.id, say: card.label }); return ch.ops.length ? ch.at : undefined;
    });
    write(h.id, { ...r, state: 'done', chosen: key, line, ...(change ? { change, shows: { view: 'changed', in: { change } } } : {}) }); return { ok: true, line, ...(change ? { change } : {}) };
  }

  async function readAgain(h: Happening): Promise<boolean> {
    const r = replyOf(h)!, at = { day: h.when.day, now: h.when.start ?? wall(h.when.day, '12:00') }; try { await table(h.id, at, h.text ?? '', JSON.stringify(r)); } catch { return false; }
    const { hands, kept, why } = handsFor(h.id, undefined, at, () => {});
    // What the old rules had filed before this version stands as it is: read once more it would be there twice.
    const once = async (): Promise<Answer | null> => { if (r.change) return null; const x = await (await road()).oneRoad(h.text ?? '', hands); return x.again && !x.care ? null : x; };
    const a = await (!o.rules ? wholly(h.id, once) : again(h.text ?? '', { ...(r.change ? { change: r.change } : {}), deeds: r.deeds ?? [] }, hands)).catch((e: unknown) => { failedAt(h.id, e); why.last = 'broken'; return null; });
    if (!a && why.last && why.last !== 'refused') {                       // its line says why it waits now, and not why it waited before
      const w = waitsFor(why.last === 'broken' ? 'late' : why.last), line = r.state === 'kept' && !/^I work in English for now\./.test(r.line ?? '') ? without(why.last === 'broken' ? 'late' : why.last, hands, voice(o.ctx(), h.text ?? '')) : r.line;
      if (w !== r.waits || line !== r.line || back.has(h.id)) write(h.id, { ...r, waits: w, ...(line ? { line } : {}) }); return false;
    }
    if (!a || a.again) { const { waits: _, provisional: __, ...rest } = r; write(h.id, { ...rest, ...(a || !r.change ? { line: a?.line ?? say('couldNotFile', {}, voice(o.ctx(), h.text ?? '')) } : {}) }); return true; }   // read the same way, or not to be read at all
    write(h.id, replyFor(h.id, a, kept, undefined, r)); return true;
  }
  /** The "No, go on" was touched on another device, which reads it. */
  const readable = (h: Happening): boolean => !replyOf(h)?.cleared || o.doubts.cleared(h.id, h.text);
  const recent = (c: Ctx) => c.s.between(addDays(c.today, -WAITS_DAYS), c.today).filter((h) => h.act === 'said' && !working.has(h.id));
  /** What a no came after waits for the person, here and on every other device, and says so where it stands. */
  const hold = () => { const c = o.ctx(), hs = recent(c).filter((h) => waits(h) && !isHeld(h) && !covered(c.s, h)); if (hs.length) o.change((x) => { x.s.commit(x.w.me, hs.map((h) => ({ ...h, reply: { ...h.reply, waits: 'held', ...(h.reply?.state === 'kept' ? { line: say('notReadHere', {}, voice(x, h.text ?? '')) } : {}) } }))); }); };
  const run = (id: Id, work: () => Promise<Turn>): Promise<Turn> => { const had = working.get(id); if (had) return had; begin(id); const p = work().finally(() => { working.delete(id); back.delete(id); began.delete(id); o.met(); }); working.set(id, p); return p; };
  let rereading: Promise<void> | undefined, notBefore = 0, failed = 0, spentToday = false;
  /** After a failure the next try waits a minute, then two, up to an hour. Once the day's readings are used up, it waits for the next day of the relay. */
  const rest = (why: Waits | undefined) => { const now = o.clock(); failed++; spentToday = why === 'limit'; notBefore = why === 'limit' ? (Math.floor(now / 864e5) + 1) * 864e5 : now + Math.min(60, 2 ** (failed - 1)) * 60_000; };
  return {
    busy: (id) => working.has(id) || began.has(id),
    async answered(yes) { if (yes) { if (!spentToday) notBefore = 0; failed = 0; } hold();
      // "I did not understand it" is no answer to somebody who asked to be reminded.
      if (!yes && o.rules) for (const h of recent(o.ctx()).filter((x) => isHeld(x) && x.when.day === o.ctx().today && reminds(x.text ?? '') && replyOf(x)?.state === 'kept')) await choose(h.id, 'task'); },
    release() { if (!spentToday) notBefore = 0; const c = o.ctx(), yes = c.s.writes(CONSENT).at(-1), hs = recent(c).filter((h) => isHeld(h) && !hushed(h)); if (yes && hs.length) o.change((x) => { x.s.commit(x.w.me, hs.map((h) => ({ ...h, reply: { ...h.reply, waits: 'offline', yes } }))); }); },
    say: (text, here, onStep, id) => run(id, () => { const wait = tableFor(id, text); return wait ? wait.then(() => answer(id, text, here, onStep)) : answer(id, text, here, onStep); }), choose, medicines,
    again(now) {
      if (now && !spentToday) { notBefore = 0; failed = 0; }
      // One is under way that began when there was no reason to try. What is new gets its turn after it.
      if (now && rereading) return rereading.then(() => this.again());
      hold(); rereading ??= (async () => {
        const all = recent(o.ctx());
        for (const h of all.filter((x) => replyOf(x)?.state === 'reading')) await run(h.id, async () => { await tableFor(h.id, h.text ?? ''); return answer(h.id, h.text ?? '', undefined); });
        if (o.may() && o.clock() >= notBefore) for (const { id } of all.filter((x) => waits(x) && !isHeld(x) && readable(x))) { const h = get(id); if (!h || !waits(h) || isHeld(h)) continue; begin(id); if (await readAgain(h).finally(() => { closed(id); back.delete(id); began.delete(id); o.met(); })) { failed = 0; spentToday = false; } else { rest(replyOf(get(id))?.waits); break; } }
      })().finally(() => { rereading = undefined; }); return rereading;
    },
  };
}

const waitsFor = (why: Why | undefined): Waits => why === 'no' || why === 'alone' ? 'held' : why === 'refused' || why === 'broken' || !why ? 'offline' : why === 'fast' ? 'late' : why;

// ---- what the assistant may know

/** The words of one of our own buttons, in any of the languages that it has. */
const isSaid = (text: string, key: 'seeFit'): boolean => { const plain = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); return (['en', 'hi', 'es', 'pt', 'fr', 'de', 'it'] as const).some((l) => plain(say(key, {}, { address: '', ...(l === 'en' || l === 'hi' ? { lang: l } : { lang: 'en', other: l }) } as Voice)) === plain(text)); };
const voice = (c: Ctx, said: string): Voice => voiceFor(c.address, said);
/** For a sentence that cancels or moves something: whose it is, and its days of the coming months. */
const standsNow = (c: Ctx, id: Id, until?: Day): Standing | undefined => {
  const t = c.s.find(id), h = t ? undefined : happening(c, id); if (!t && !h) return undefined; const who = [t?.about, t?.with, t?.holder, h?.about, h?.with].flatMap((x) => { const p = x && x !== c.w.me ? c.s.find(x) : undefined; return p ? [p.name, p.text ?? ''] : []; });
  // As far as was asked about, and a season at least. What stood today and was neither done nor left out is still there to be cancelled or moved.
  const far = [addDays(c.today, 200), until ?? ''].sort().at(-1)! as Day, end = far > addDays(c.today, 800) ? addDays(c.today, 800) : far, ahead = h ? [h] : c.s.between(c.today, end).filter((x) => x.thing === id && x.act === 'do' && x.state === 'planned');
  return { names: who, repeats: t?.role === 'rhythm', now: c.now.slice(0, 10) > c.today ? '24' : c.now.slice(11), ...(t?.rule && t.rule.from > c.today ? { first: t.rule.from } : {}), ...(t?.rule?.until ? { last: t.rule.until } : {}), turns: ahead.map((x) => ({ id: x.id, day: x.when.day, ...(x.when.start ? { at: x.when.start } : {}), ...((x.when.start ?? `${x.when.day}T24`) <= c.now ? { over: true as const } : {}) })) };
};
/** The last look before anything goes: the name of an event of the calendar never goes along, whatever the rows were made from (#140). Their own sentence may say it. */
const namesEvent = (c: Ctx, input: object, took: Took[] | undefined): boolean => { const rest = Object.entries(input).filter(([k]) => k !== 'choice' && k !== 'question' && k !== 'said').map(([, x]) => String(x).toLowerCase()).join('\n');
  return (took ?? []).flatMap((t) => t.of).some((id) => { const h = happening(c, id), name = inCalendar(h) ? h!.text?.trim().toLowerCase() : ''; return !!name && name.length > 3 && rest.includes(name); }); };
const nameFor = (c: Ctx, id: Id): Named | undefined => { const r = c.s.get(id), h = r && !isThing(r) ? r : happening(c, id); const from = r?.via === 'read' || h?.via === 'read' ? { outside: true as const, ...(inCalendar(h) ? { theirs: true as const } : {}) } : {}; if (r && isThing(r)) return { id, name: r.name, ...from }; return h ? { id, ...from, name: h.text ?? c.s.find(h.thing)?.name ?? '', note: upper(moment(c, h.when)) } : undefined; };

/** Can they be reminded of it: before its hour, or only days before, or not at all? A sum that was paid and a task with no day have nothing to ring before. */
const ringsFor = (c: Ctx, r: Rec): { rings?: 'hour' | 'day' } => { if (isThing(r) ? r.state === 'done' || r.state === 'dropped' : r.state !== 'planned') return {}; const next = standsNow(c, r.id)?.turns[0], rule = isThing(r) ? r.rule : undefined; return next?.at || rule?.at ? { rings: 'hour' } : next || rule ? { rings: 'day' } : {}; };

function meOf(o: Told, id: Id, here: Go | undefined, at: { day: Day; now: string } | undefined): Me {
  const c = o.ctx(at), s = c.s, own = s.get(id), out = notFor(c, own && !isThing(own) ? own.text ?? '' : ''), things = [...s.things()], people = things.filter((t) => t.role === 'person' && t.id !== c.w.me && t.name).map((t) => ({ id: t.id, name: t.name, ...(t.text ? { is: t.text } : t.text === '' ? { left: true as const } : {}) })), name = s.find(c.w.me)?.name;
  const prev = saidBefore(c, id).at(-1), r = replyOf(prev);
  const changed = prev && r?.change && prev.when.day === c.today && !undone(c, r.change) ? causes(c, prev.id) : undefined, touched = changed && [...changed.made.map((x) => x.id), ...changed.changed.flatMap((x) => x.ops.map((q) => q.id))].map((x) => s.get(x)).filter((x): x is Rec => !!x && !(isThing(x) && ['person', 'side', 'line'].includes(x.role) && !(x.role === 'line' && x.target)));
  // A task and its day are two records and one thing to a person: the task is what "it" means.
  const reminds = remindedLast(c, id);
  // The last answer goes along with the next sentence. Of a note it says only that there is one: its words are the person's own, and were not asked to leave.
  const same = r?.same && prev!.when.day === c.today ? s.get(r.same) : undefined, stands = same && !same.gone ? same : undefined, it = touched?.find((x) => isThing(x)) ?? touched?.[0] ?? stands, last = it && nameFor(c, it.id), paid = it && !isThing(it) ? it.effects : [], onPlan = paid.some((e) => e.kind === 'serves' && isMoney(e.unit)), paidIn = paid.find((e) => e.kind === 'moves' && isMoney(e.unit))?.unit, on = here && 'id' in here ? nameFor(c, here.id) : undefined, hoursOf = things.find((t) => t.role === 'rhythm' && t.give === 'hold' && t.rule?.at && t.state !== 'dropped'), hours = hoursOf?.rule;
  // "Only today": the hour that this sentence had given a medicine was put back, and what it left is one dose. "No, 23:30" is said of that one, and of no other day (#86, row 39).
  const wrote = it && isThing(it) && it.role === 'rhythm' && isDose(s, it) ? (changed?.changed ?? []).flatMap((x) => x.ops.filter((q) => q.id === it.id && q.f === 'rule')) : [], once = wrote.length && !wrote.some((q) => canon(q.v) === canon((it as Thing).rule)) ? touched!.find((x) => !isThing(x) && x.thing === it!.id && x.slot === c.today && x.state === 'planned')?.id : undefined;
  // The last sentence set up one medicine and no other: whose it is can be put right (#147).
  const hoursNow = (name: string) => things.filter((t) => t.role === 'rhythm' && t.state !== 'dropped' && isDose(s, t) && fold(doseName(s, t)) === fold(name));
  const setUp = (changed?.made ?? []).map((x) => s.get(x.id)).filter((x): x is Thing => !!x && isThing(x) && x.role === 'rhythm' && isDose(s, x)), oneSetUp = !!it && setUp.some((x) => x.id === it.id) && new Set(setUp.map((x) => doseName(s, x))).size === 1 && hoursNow(doseName(s, setUp[0])).every((t) => setUp.some((x) => x.id === t.id)) && !(touched ?? []).some((x) => !setUp.includes(x as Thing));
  const rules = things.filter((t) => !out.has(t.id) && t.always && t.state !== 'dropped' && !t.sealed && !goesBy(t.id, 'address'));
  const open = things.filter((t) => (isTask(t) || (t.role === 'rhythm' && !goesBy(t.serves, 'sleep') && t.give !== 'hold') || t.role === 'goal') && t.state !== 'done' && t.state !== 'dropped').sort((a, b) => ((b.made ?? '') + b.id < (a.made ?? '') + a.id ? -1 : 1));
  const asked = askedBy(c, id), inCare = here?.to === 'care' || (here?.to === 'turn' && replyOf(s.get(here.id) as Happening | undefined)?.state === 'care');
  return {
    now: c.now, today: c.today, zone: o.zone, currency: currencyOf(s, o.locale, o.zone), country: countryOf(o.locale, o.zone), stands: nearby(o.locale, o.zoneNow?.() ?? o.zone), address: c.address, ...(name ? { name } : {}), people, places: things.filter((t) => t.role === 'place' && !COMMON_PLACE.test(t.name)).map((t) => t.name), where: { can: c.place.kind !== 'phone' ? 'cannot' : c.place.where === 'yes' ? 'here' : c.place.where ?? 'cannot', all: things.filter((t) => t.role === 'place' && t.state !== 'dropped').map((t) => ({ id: t.id, name: t.name, ...(spotOf(t) ? { known: true as const } : {}), ...(t.asked ? { asked: t.asked } : {}) })), ...((end) => (end ? { end } : {}))(dayEnds(c)) },
    hours: hours ? `${hours.on?.length === 5 && !hours.on.includes(0) && !hours.on.includes(6) ? 'Monday to Friday' : (hours.on ?? []).map((d) => weekday(addDays('2026-12-20', d))).join(', ')} ${hours.at} to ${clockAt(mins(hours.at!) + (hours.minutes ?? 0))}` : '',
    rules: rules.map((t) => t.name), open: open.map((t) => ({ id: t.id, name: t.name })),
    medicines: medicinesOf(c), before: formerOf(c), ...((counts) => (counts.length ? { counts } : {}))(things.filter((t) => t.line?.unit === 'count' && t.line.shape === 'sum' && !t.with && (!t.about || t.about === c.w.me) && !t.sealed && t.state !== 'dropped').map((t) => ({ id: t.id, name: t.name, ...(changed?.made.some((x) => x.id === t.id) ? { fresh: true as const } : {}) }))), ...(c.medicines ? { noMedicines: true as const } : {}),
    funds: things.filter((t) => t.line?.kind === 'fund' && !t.with && t.state !== 'dropped').map((t) => ({ id: t.id, name: t.name })),
    accounts: things.filter((t) => t.line?.kind === 'account' && !t.with && t.state !== 'dropped').map((t) => ({ id: t.id, name: t.name })),
    plans: things.filter((t) => (t.role === 'goal' || t.role === 'project' || isWork(t)) && t.state !== 'done' && t.state !== 'dropped' && !t.sealed).map((t) => ({ id: t.id, name: t.name, ...(things.some((l) => l.parent === t.id && l.line?.kind === 'fund' && l.state !== 'dropped') ? { fund: true as const } : {}) })),
    own: things.filter((t) => ['line', 'goal', 'project'].includes(t.role) && t.state !== 'dropped').map((t) => t.name),
    ...(reminds.length ? { reminds } : {}), ...(last ? { last: { ...last, ...ringsFor(c, it!), text: it && isThing(it) && it.role === 'note' ? 'Noted.' : r?.line ?? '', ...(paidIn ? { in: paidIn } : {}), ...(onPlan ? { plan: true as const } : {}), ...(once ? { once } : {}), ...(oneSetUp ? { fresh: true as const } : {}) } } : {}), from: { hours: hoursOf ? [hoursOf.id] : [], rules: rules.map((t) => t.id), last: prev && last ? [prev.id, last.id, ...r?.of ?? [], ...r?.uses ?? []] : [], asked: prev ? [prev.id] : [] }, ...(on ? { here: on } : {}), ...(asked ? { ...(asked.pending ? { asked: asked.pending } : {}), ...(asked.asks ? { asks: asked.asks } : {}), ...(asked.tap ? { tap: asked.tap } : {}), ...(asked.change ? { askedChange: asked.change } : {}) } : {}), ...(inCare ? { inCare: true as const } : {}), ...(here?.to === 'turn' && lookOn(c, here.id) ? { looks: true as const } : {}), ...(isNoting(here) ? { noting: true as const } : {}),
    ...(o.weighs?.() === false ? { unweighed: true as const } : {}),
  };
}
/** What was made to ring, or moved, a moment ago: "cancel that" is about this. Sentences that changed nothing and asked nothing are looked past, because that is how somebody tries again. A medicine comes along only to be named: it is stopped by its own rules. */
function remindedLast(c: Ctx, id: Id): NonNullable<Me['reminds']> {
  for (const h of saidBefore(c, id).slice(-3).reverse()) {
    const r = replyOf(h); if (!r || !h.when.start || instant(c.now, c.w.zone) - instant(h.when.start, c.w.zone) > FRESH) return []; if (r.state === 'kept' && !r.change) continue;
    if (r.state !== 'done' || !r.change || undone(c, r.change) || !r.deeds?.length || !r.deeds.every((d) => ['task', 'event', 'move'].includes(d.do) && d.when.at && !d.turns)) return [];
    const k = causes(c, h.id), ids = [...new Set([...k.made.map((x) => x.id), ...k.changed.flatMap((x) => x.ops.map((q) => q.id))].flatMap((x) => { const q = c.s.get(x); return q && !isThing(q) && q.thing ? [x, q.thing] : [x]; }))], recs = ids.map((x) => c.s.get(x)).filter((x): x is Rec => !!x), things = recs.filter((x) => isThing(x) && (isTask(x) || x.role === 'rhythm') && x.state !== 'done' && x.state !== 'dropped'), of = things.length ? things : recs.filter((x) => !isThing(x) && x.state === 'planned' && !x.thing);
    return of.flatMap((x) => { const from = c.s.get(x.from?.[0]?.id ?? ''), said = from && !isThing(from) ? from.text ?? '' : '', is = isDose(c.s, x) ? 'dose' as const : !isThing(x) ? 'event' as const : x.rule ? 'again' as const : undefined, at = nextRing(c, x) ?? (isThing(x) ? c.s.touching(x.id).find((q) => q.thing === x.id && q.state === 'planned' && q.when.start)?.when.start : x.when.start), name = isThing(x) ? x.name : x.text; return at && name ? [{ id: x.id, name, at, said, ...(promises(c) && nextRing(c, x) ? { rings: true as const } : {}), ...(is ? { is } : {}) }] : []; });
  }
  return [];
}
/** The question that a short answer belongs to: the one just asked, or else the one hour of a medicine that is still open. */
type AskedBy = { id: Id; pending?: Pending; change?: string; asks?: NonNullable<Me['asks']>; /** The button whose words they typed (#131). */ tap?: NonNullable<Me['tap']> };
/** What a button can do here, and what only says how. A field that is on neither list was written by a newer Vidura. */
const DOES = ['says', 'deeds', 'pending', 'undo', 'unread', 'gives', 'tablet', 'doseDay', 'care', 'todays', 'drops', 'works', 'shares'] as const satisfies (keyof Option)[], HOW = ['was', 'stands', 'key', 'label', 'sure', 'which', 'instead', 'time', 'soon', 'wished', 'most'] as const satisfies (keyof Option)[];
/** Every field of a button is on one of the two lists, or the types do not fit. */
const known: ReadonlySet<string> = new Set<Exclude<keyof Option, (typeof DOES)[number] | (typeof HOW)[number]> extends never ? string : never>([...DOES, ...HOW]);
const NEEDS: Record<Pending['need'], true> = { amount: true, day: true, who: true, time: true, what: true, many: true, wish: true };
/** A button that does nothing this version knows, and something that it does not. */
const DEEDS: ReadonlySet<string> = new Set([...WRITES, 'plan_day', 'plan_week', 'address', 'who_is'] satisfies Deed['do'][]);
/** Everything a deed can say here. A new meaning comes as a new field, so the types ask for each one, and a deed with any other is not done by halves (#97, proposal 047). */
const FIELDS: Record<keyof Deed, true> = { as: true, on: true, do: true, what: true, gloss: true, who: true, money: true, measure: true, job: true, when: true, work: true, repeat: true, days: true, id: true, dose: true, many: true, turn: true, turns: true, from: true, off: true, pause: true, but: true, note: true, another: true, replaces: true, rests: true, stays: true, everyDay: true, beside: true, was: true, anyDay: true, part: true, owes: true, back: true, share: true, flow: true, left: true, picked: true, all: true, resumes: true, goesOn: true, clause: true, byPlace: true, heard: true, sure: true, ahead: true };
const WHEN: Record<keyof Deed['when'], true> = { day: true, week: true, month: true, at: true, part: true, untilDay: true, untilAt: true }, OFTEN: Record<keyof NonNullable<Deed['days']>, true> = { on: true, every: true, weeks: true, months: true, monthDay: true };
const only = (o: object | undefined, known: object): boolean => Object.keys(o ?? {}).every((f) => Object.hasOwn(known, f));
const newerDeed = (d: Deed): boolean => !DEEDS.has(d.do) || !only(d, FIELDS) || !only(d.when, WHEN) || !only(d.days, OFTEN);
const KINDS: Record<Wished['kind'], true> = { life: true, health: true, money: true, days: true, trip: true };
const newerNeed = (p: Pending | undefined): boolean => !!p && (!Object.hasOwn(NEEDS, p.need) || (p.need === 'wish' && !Object.hasOwn(KINDS, p.kind)) || ('deed' in p && newerDeed(p.deed)));
const beyond = (o: Option): boolean => newerNeed(o.pending) || !!o.deeds?.some(newerDeed) || (!DOES.some((f) => (f === 'deeds' ? o.deeds?.length : o[f] !== undefined)) && Object.keys(o).some((f) => !known.has(f)));
/** A question that a yes or a no answers. "Which one?" is none. */
function yesNo(h: Happening, r: Reply, old: boolean): Pick<AskedBy, 'asks'> {
  const all = r.state === 'asking' ? ((r.question?.options ?? []) as Option[]).filter((x) => !beyond(x)) : [], yes = all.find((o) => /^(?:right|yes|end|undo|whose)$/.test(o.key)), no = all.find((o) => /^(?:no|none|leave)$/.test(o.key)); return yes ? { asks: { yes, ...(no ? { no } : {}), said: h.text ?? '', ...(old ? { old: true as const } : {}) } } : {};
}
/** "500" and nothing else is no day and no yes: it is for the last question that it can answer. */
const SUM = /^\D{0,3}\d[\d,]{2,}(?:\.\d+)?\s*$/;
/** What is said between a question and its answer and is neither: an "undo" of something else, a "no" to nobody, "hmm". A question that stands open is not over for it (#131). */
const BETWEEN = /^(?:undo(?: (?:that|it|this))?|take (?:that|it) back|no|nope|nah|nahi+n?|i (?:don'?t|do not) know|(?:i'?m )?not sure|pata nahi+n?|wait|hmm+|ok(?:ay)?|thanks|thank you)[.! ]*$/iu;
/** Which button they typed. Its whole words, or the words it begins with where no other one begins so ("instead", "as well"). What needs a page, a place or a finger is only tapped. */
function typedAt(text: string, h: Happening, r: Reply): Option | undefined {
  const plain = (x: string) => x.normalize('NFC').toLowerCase().replace(/[’]/g, "'").replace(/[.!, ]+/g, ' ').trim(), t = plain(text), all = r.state === 'asking' && r.sealedKind === undefined && !r.weigh ? ((r.question?.options ?? []) as Option[]) : [], one = (of: Option[]) => (of.length === 1 && !beyond(of[0]) && !of[0].care && !of[0].todays && of[0].key !== 'here' ? of[0] : undefined); if (!t || t.length > 80 || !h.text) return undefined;
  if (/^(?:leave it|never ?mind|rehne do|chhodo)$/.test(t)) return one(all.filter((x) => x.key === (all.some((y) => y.key === 'leave') ? 'leave' : 'none')));
  const whole = all.filter((x) => plain(x.label) === t); return whole.length ? one(whole) : /^(?:instead|as well|only today)$/.test(t) ? one(all.filter((x) => plain(x.label).startsWith(`${t} `))) : undefined;
}
/** "Shall I take that back?" Only a yes, a no or its own button is an answer to that. Anything else is for the question that was open before it (#150). */
const takesBack = (r: Reply): boolean => !!r.question?.options.some((x) => (x as Option).undo);
function askedBy(c: Ctx, id: Id): AskedBy | undefined {
  // What a newer Vidura waits for is no question that a sentence could answer here: it would break every one that follows.
  const mine = (x: Reply | undefined): Reply | undefined => { if (!x || !newerNeed(x.pending)) return x; const { pending: _, ...rest } = x; return rest; };
  // The quarter of an hour begins when the question is put: the second one of a sentence comes after the answer to the first.
  const fresh = (x: Happening): boolean => instant(c.now, c.w.zone) - Math.max(instant(x.when.start!, c.w.zone), replyOf(x)?.state === 'asking' ? Math.floor(timeOf(c.s.wrote(x.id, 'reply') ?? '') / 60_000_000) : 0) <= FRESH;
  // "640" was the answer, and the next question of that sentence was put after it was said: the next answer is for that one (#116).
  const text = (c.s.get(id) as Happening | undefined)?.text ?? '', before = saidBefore(c, id), all = before.filter((x) => { const r = replyOf(x); return r?.state !== 'asking' ? !BETWEEN.test(x.text ?? '') : !takesBack(r) || yesOrNo(text) || !!typedAt(text, x, r); }), latest = all.at(-1), said = (latest && c.s.wrote(latest.id, 'text')) ?? '~', sum = SUM.test(text), hears = (x: Happening, r = mine(replyOf(x))) => r?.state === 'asking' && (sum ? r.pending?.need === 'amount' : !!(r.pending || yesNo(x, r, false).asks)), put = all.filter((x) => hears(x) && (c.s.wrote(x.id, 'reply') ?? '') > said).sort((a, b) => ((c.s.wrote(a.id, 'reply') ?? '') < (c.s.wrote(b.id, 'reply') ?? '') ? 1 : -1))[0], prev = put ?? latest, r = mine(replyOf(prev));
  const button = all.filter((x) => fresh(x) && (x === latest || (c.s.wrote(x.id, 'reply') ?? '') > said)).map((x) => ({ x, r: mine(replyOf(x)) })).map(({ x, r }) => ({ x, r, o: r && typedAt(text, x, r) })).filter((y) => y.o).sort((a, b) => ((c.s.wrote(a.x.id, 'reply') ?? '') < (c.s.wrote(b.x.id, 'reply') ?? '') ? 1 : -1))[0]; if (button) return { id: button.x.id, tap: { option: button.o!, said: button.x.text ?? '' }, ...(button.r!.change ? { change: button.r!.change } : {}) };
  if (prev?.when.start && r && (r.pending || yesNo(prev, r, false).asks) && fresh(prev)) return { id: prev.id, ...(r.pending ? { pending: r.pending } : {}), ...yesNo(prev, r, false), ...(r.change ? { change: r.change } : {}) };
  // Something with an hour of its own was said after that question, a moment ago, whether it stands or was taken back: a bare "at 9" may be meant for that one. Then it is nobody's, and it is asked what for (#149).
  const later = (x: Happening): boolean => before.slice(before.findIndex((y) => y.id === x.id) + 1).some((y) => fresh(y) && !!replyOf(y)?.deeds?.some((d) => ['task', 'event', 'move'].includes(d.do) && !!d.when.at));
  const open = openHours(c).open.filter((x) => x.h.id !== id && x.r.pending && !newerNeed(x.r.pending)); if (open.length === 1 && !later(open[0].h)) return { id: open[0].h.id, pending: open[0].r.pending!, ...yesNo(open[0].h, open[0].r, true), ...(open[0].r.change ? { change: open[0].r.change } : {}) };
  // Several stand open: a yes is for the one asked last, and the answer says which that was. An hour could be for any of them.
  const last = open.map((x) => ({ x, ...yesNo(x.h, x.r, true) })).filter((x) => x.asks).sort((a, b) => ((c.s.wrote(a.x.h.id, 'act') ?? '') < (c.s.wrote(b.x.h.id, 'act') ?? '') ? 1 : -1))[0]; return last ? { id: last.x.h.id, asks: last.asks!, ...(last.x.r.change ? { change: last.x.r.change } : {}) } : undefined;
}
/** What was said before this, the newest last. An hour is kept to the minute, and in the first minute of all several things are said: those stand in the order they were written. */
const saidBefore = (c: Ctx, id: Id): Happening[] => c.s.between(addDays(c.today, -1), c.today).filter((h) => h.act === 'said' && h.id !== id && (h.when.start ?? '') <= c.now).map((h) => ({ h, at: `${h.when.start ?? ''} ${c.s.wrote(h.id, 'text') ?? ''}` })).sort((a, b) => (a.at < b.at ? -1 : 1)).map((x) => x.h);
/** What the records say is a medicine: everything that repeats for one, and the ones that are only for when they are needed. */
export function medicinesOf(c: Ctx): Medicine[] {
  const s = c.s, open = [...s.things()].filter((t) => t.state !== 'dropped' && !t.with && isDose(s, t)), hours = open.filter((t) => t.role === 'rhythm'), had = new Set(hours.map((t) => t.serves)), daily = (t: Thing) => t.rule?.freq === 'day' && (t.rule.every ?? 1) === 1 && t.rule.until !== t.rule.from ? { daily: true as const } : {}, over = (t: Thing) => t.rule?.until && t.rule.until < c.today ? { over: true as const } : {}, often = (t: Thing) => { const o = oftenOf(t.rule); return o ? { often: o } : {}; };
  const doses = dosesNow(c, hours), left = s.between(c.today, c.today).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.slot && isDose(s, h)), now = (t: Thing) => { const mine = left.filter((h) => h.thing === t.id); return { ...(mine.length ? { waits: true as const } : {}), ...(mine.some((h) => (h.when.start ?? h.when.day) <= c.now) ? { due: true as const } : {}) }; };
  return [...hours.flatMap((t) => [...new Set([doseName(s, t), t.name])].map((name) => ({ id: t.id, name, ...daily(t), ...over(t), ...now(t), ...(t.rule?.at && t.state !== 'done' && t.rule.until !== t.rule.from && !(t.rule.until && t.rule.until < c.today) ? { at: t.rule.at, ...often(t), says: `${ruleText(c, t.rule)}, ${c.f.clock(`${c.today}T${t.rule.at}`)}` } : {}), ...((d) => (d.length ? { doses: d } : {}))(doses.filter((x) => x.of === t.id).map(({ of: _, ...x }) => x)) }))), ...open.filter((t) => t.line && !had.has(t.id)).map((t) => ({ id: t.id, name: t.name }))];
}
/** How often a medicine rang that rings no more: stopped, or its last day is over. Only where it was not simply every day. A weekly one that is said again with an hour alone must not become every day's (#141). */
function formerOf(c: Ctx): NonNullable<Me['before']> {
  const last = new Map<string, { t: Thing; end: string }>(); for (const t of c.s.things()) {
    if (t.role !== 'rhythm' || t.with || !t.rule?.at || t.rule.until === t.rule.from || !isDose(c.s, t)) continue; const k = fold(doseName(c.s, t)), end = t.state === 'dropped' ? (t.closed ?? t.made ?? '').slice(0, 16) : t.rule.until && t.rule.until < c.today ? t.rule.until : '9', had = last.get(k); if (!had || end >= had.end) last.set(k, { t, end });
  }
  return [...last.values()].flatMap(({ t, end }) => { const { until: _, ...often } = oftenOf(t.rule) ?? {}; return end !== '9' && Object.keys(often).length ? [{ name: doseName(c.s, t), often }] : []; });
}
/** The two pages where words are a note, whatever they say. */
const isNoting = (here: Go | undefined): boolean => here?.to === 'notes' || here?.to === 'note';
const clockAt = (m: number): string => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const undone = (c: Ctx, at: string): boolean => c.s.undone(at);
/** A question that waits behind another keeps what had been filed when it was asked. One that was carried over from an earlier answer knows it already. */
const knowsWhat = (q: Asks, had: Deed[]): Asks => (q.next ? { ...q, next: q.next.map((x) => (x.had ? x : { ...x, had })) } : q);

// ---- a choice

/** The costs in the order the answer put them. F3 is the third cost of a yes; the costs of a no are numbered after them. */
function inOrder(cs: FutureCard[] | undefined, order: Answer['order']): FutureCard[] | undefined {
  if (!cs || !order) return cs; const n = cs[0].costs.length, by = (card: FutureCard, ids: string[], from: number): FutureCard => { const at = ids.map((x) => card.costs[+x.slice(1) - 1 - from]).filter(Boolean); return { ...card, costs: [...new Set([...at, ...card.costs])] }; };
  return [by(cs[0], order.yes, 0), by(cs[1], order.no, n)];
}
const past = (c: Ctx, w: Weighing): boolean => { const at = w.p.add?.[0]?.when; return !!at && (at.start ? at.start < c.now : at.day < c.today); };
function chosenLine(c: Ctx, said: string, w: Weighing, f: Future): string {
  // What moved stands in the list. Whom nobody told stands nowhere, so that is what is said.
  const who = untold(c, asPlanned(c, [...f.does.map((x) => x.id), ...w.p.move?.map((m) => m.id) ?? [], ...w.p.drop ?? []]), w.p.add?.some((a) => a.when?.start) ? w.what : undefined);
  if (who !== undefined) return `${say('chosenPlain', {}, voice(c, said))} ${notTold(who, voice(c, said))}`;
  const h = f.does.find((x) => !c.s.get(x.id) && !x.slot && x.when.start) ?? (w.p.move ? f.does.find((x) => x.id === w.p.move![0].id) : undefined); return h ? say('chosen', { thing: w.what, when: moment(c, h.when) }, voice(c, said)) : say('chosenPlain', {}, voice(c, said)); }

/** Whose tablet each button would file, by the rule that files it. A phone rings for a button before it is pressed, and has no rules for reading then. */
const withOwners = (q: Asks): Asks => ({ ...q, options: q.options.map((x) => (x.deeds ? { ...x, deeds: x.deeds.map((d) => { const own = d.dose && !d.who ? whoseIs(d.dose) : undefined; return own ? { ...d, who: { name: upper(own) } } : d; }) } : x)), ...(q.next ? { next: q.next.map(withOwners) } : {}) });
