// One sentence, from the moment it is said to the answer that stays with it. The assistant decides what is meant; everything it needs is given here, and every write is made here.
// Few writes, each whole: the words at once, what goes to a model right before it goes, then the one change they caused, then the answer. A stop between any two loses nothing and does nothing twice.
import { onRecord, ringsNow } from './medicines.ts';
import { takenIn } from './medicine-past.ts';
import { askedAbout } from './called.ts';
import { goAlong } from './go-along.ts';
import { isQuiet } from './quiet.ts';
import { mustNot } from './must-not.ts';
import { ruleText, inCalendar, nameOf } from './answers/rows.ts';
import { dosesNow, oftenOf } from './doses.ts';
import { type Clock, addDays, canon, isMoney, type Day, deviceOf, doseName, fold, type Future, givesWay, type Happening, type Id, instant, isDose, isTask, isThing, mins, type Rec, sentField, spotOf, type Stamp, type Thing, timeOf, wall, goesBy, keptForThem, nicks } from '@vidura/core';
import { type Deed, type Answer, askFirst, blank, firstHour, type Hands, type Input, type JobName, keptNone, type Me, type Medicine, type Standing, type Named, notTold, type OnRoad, type Option, say, sealed, secretKind, type Sent, type Took, type Voice, whoseIs, type Why, without, type Asks, type OnScreen, type Pending, type Replying, needsTap, voiceFor, saysMedicine, namedIn, WRITES } from '@vidura/assistant';
import type { Open } from '@vidura/sync';
import type { Doubts, Held } from './doubt.ts';
import { COMMON_PLACE } from '@vidura/assistant/remind';
import { along } from '@vidura/assistant/jobs';
import type { Typed } from '@vidura/assistant/typed';
import type { Command, Done, FutureCard, Go, In, Out, Turn, ViewName } from './api.ts';
import { moment } from './answers/futures.ts';
import { causes, doubtOf, turnOf } from './answers/said.ts';
import { forget, goesWith, happening, marked, ownTurn, pieceMoves, stillSaid, toSave, unmarked } from './commands.ts';
import { toldByBank } from './bank.ts';
import { file, legsFor } from './deeds.ts';
import { idsFrom } from './made-of.ts';
import { deleted, payment } from './deleting.ts';
import { upper, weekday } from './format.ts';
import { L, SEALS } from './lines.ts';
import { earlier, named, notFor } from './look.ts';
import { broughtUp, openHours, ofDose } from './open-hour.ts';
import { paysNow } from './pays.ts';
import { countryOf, nearby, currencyOf } from './place.ts';
import type { Relay } from './relay.ts';
import { causedBy } from './twins.ts';
import { CONSENT, covered, isHeld, type Reply, replyOf, type Waits, waits, WAITS_DAYS, type Weighing, WENT, wentMark } from './reply.ts';
import { sealedAt, sealedLine, sealedValues } from './sealed.ts';
import { tagTold } from './answers/tags.ts';
import type { Ctx } from './views/types.ts';
import { kept as keeps } from './clean.ts';
import { faultOf } from './fault.ts';
import { hadHour, sameName } from './one-name.ts';
import { asPlanned, untold } from './untold.ts';
import { hasLabs } from './answers/lab-here.ts';
import { NotRead } from './not-read.ts';
import type { Shelves } from './shelf.ts';
import type { SaidAt } from './shelf-hands.ts';
import type { Along, Gave } from './ask-along.ts';
import { appsNow, wordFor } from './apps.ts';
import { hushed, listed } from './hush.ts';
import { anySent, entryOf, namesOf, together, whole, without as less } from './went.ts';

export interface Told {
  /** What they share with others, once it is open. */
  shelves?(): Shelves | undefined; /** The same for a sentence, while there is a group that is not over. */ sharing?(ctx: () => Ctx, from: SaidAt): Hands['shelves']; /** What is asked of somebody in a group with a plan that is kept, and back with its Undo (ask-along.ts). */ asks?: { send(along: Along[], had?: Gave[]): { gave: Gave[]; line?: string }; back(): string | undefined }; /** They could make a group and are in none. */ noGroup?(): boolean;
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
  /** Whether a value that is told is written down: see `Options`. */
  labs?: true;
  /** Whether hours that are named for some days hold for those only: see `Options`. */
  someDays?: true;
  /** A page as it is drawn, and a button on it. Left out: a sentence hears nothing of the page. */
  once?<K extends ViewName>(view: K, input: In<K>): Promise<Out<K>>; press?(c: Command): Promise<Done>;
  /** What waits is about to be read, as soon as the other devices were heard. */
  soon?(): Promise<unknown> | undefined;
  /** Work on a sentence has ended. What another device wrote about it meanwhile is looked at now. */
  met(): void;
}
export interface Turns {
  say(text: string, here: Go | undefined, onStep: ((t: Turn) => void) | undefined, id: Id, typed?: Typed): Promise<Turn>;
  /** `at`: pressed on a reminder, which may be long before it is filed. `open`: what one touch opened, for the sentence that waits under the lock. */
  choose(id: Id, key: string, at?: { day: Day; now: string }, open?: Open): Promise<Done>;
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
  const began = new Map<Id, { known: string[]; there: Set<string>; replaced: string[]; deeds: Deed[]; /** What the answer before had made is no longer what an Undo of this one takes back. */ over?: true }>();
  const begin = (id: Id) => { const all = get(id) ? causedBy(o.ctx(), id).map((x) => x.at) : [], r = replyOf(get(id)); began.set(id, { known: r && r.state !== 'reading' ? r.counts ?? all : [], there: new Set(all), replaced: [], deeds: r?.deeds ?? [] }); };
  /** A better answer takes the place of what this sentence had made. It does not count it any more, and that is all: so it can stand again where another device's answer does count it (twins.ts). */
  const replace = (c: Ctx, id: Id, at: string): void => {
    if (c.s.history.get(at as Stamp)?.old) throw new Error('nothing to undo'); const b = began.get(id);
    // One that somebody had taken back is still known, or it would look like another device's Undo of the whole sentence.
    if (b) { b.known = b.known.filter((x) => { const y = c.s.numberOf(x) ?? x; return y !== at || c.s.undone(y); }); b.replaced.push(at); b.over = true; }
    c.s.agree(id, (x) => x.at !== at, 'vidura');
  };
  const counted = (c: Ctx, id: Id, r: Reply): Pick<Reply, 'counts' | 'asked'> => { const b = began.get(id), had = replyOf(get(id))?.asked, asked = [...new Set([...had ?? [], ...r.asked ?? [], ...b?.replaced ?? []])]; return { counts: r.counts && !b ? r.counts : [...new Set([...(r.counts ?? []).filter((x) => !b?.replaced.includes(c.s.numberOf(x) ?? x)), ...b?.known ?? [], ...causedBy(c, id).map((x) => x.at).filter((at) => deviceOf(at) === c.s.device && ![...b?.there ?? []].some((x) => c.s.numberOf(x) === at))])], ...(asked.length ? { asked } : {}) }; };
  /** A sentence that brought up the care page is one for good, also once a model has read it. */
  const stays = (h: Happening): boolean => { const r = replyOf(h); return r?.state === 'care' || !!r?.hush; };
  /** Does it speak of a medicine, by a word for one, by a name people know, or by one of their own? Where the rules cannot tell yet, the records do (said.ts). */
  const ofMedicine = (c: Ctx, said: string): boolean => { try { return saysMedicine(said) || namedIn(said, medicinesOf(c)).length > 0; } catch { return false; } };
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
  /** The page on which each sentence was said. A tap on an answer goes on there, or "buy the tickets" on the page of a goal would lose the goal by it. */
  const pages = new Map<Id, Go>();
  /** Our own code failed after an answer: which mistake, and where, beside what it was given. */
  const failedAt = (id: Id, e: unknown) => { const last = back.get(id)?.at(-1) ?? ownSent(get(id)).at(-1); if (last) back.set(id, together(back.get(id), [{ ...last, fault: faultOf(e) }])); };

  /** The hands for one turn. Each asks for the records afresh, because they may change while a model is thinking. */
  function handsFor(id: Id, here: Go | undefined, at: { day: Day; now: string } | undefined, step: (r: Partial<Reply>) => void, /** Nothing of it goes to the AI. */ alone = false) {
    const kept: Partial<Reply> = {}, why: { last?: Why } = {}, behind: { asks?: Asks; of?: Id[] } = {}, own = get(id)?.text, me: Me = { ...meOf(o, id, here, at), ...(o.doubts.cleared(id, own) ? { cleared: own } : {}) }, of = new Set<Id>();
    const mute = (s: string): boolean => sealed(s).length > 0 || !!askFirst(s, { ...me, inCare: undefined } as Me);
    // What Vidura knows of the people, goals and words in the sentence, or of whoever's page it was said on. By everything there is, or nobody would see that one of them was said in danger.
    if (along.on && own) { const c = o.ctx(at), on = here && 'id' in here ? c.s.find(here.id) : undefined, g = goAlong(c, [own, on && (on.role === 'person' || on.role === 'goal' || on.role === 'project') ? on.name : ''].filter(Boolean).join('\n'), mute); me.along = g.rows; if (g.left) kept.quiet = g.left; }
    /** Whatever the answer is worded, drawn or worked out from. Who somebody is and the hours of work are told to a model and never to the person. */
    const from = (ids: readonly (Id | undefined)[]) => { const all = namesOf(o.ctx().s, ids.filter((x) => x !== undefined)); if (!all.length) return; for (const x of all) of.add(x); kept.of = [...of]; };
    const onIt = here?.to === 'turn' ? replyOf(get(here.id))?.shows : undefined, look = onIt?.view === 'ahead' ? replyOf(get(onIt.in.turn))?.look : undefined;
    // What they look at goes along with what they say, and with nothing else. Where it does not come, the sentence is read as it stands.
    let buttons: ReadonlyMap<string, Command> = new Map(); const seen = async (c: Ctx, is: OnRoad['is']) => { if (!here || !o.once || me.inCare) return undefined; const m = await import('./on-screen.ts'), x = m.onScreen(c, here, await m.pageOf(here, o.once), is, id, own ?? '', mute); buttons = x?.press ?? buttons; return x; };
    const hands: Hands = {
      tag: (of, word, on, which) => tagTold(o.ctx(at), of, word, on, which),
      replying() { const x = askedBy(o.ctx(at), id), h = x ? get(x) : undefined, r = replyOf(h); return h && r?.question && r.state === 'asking' ? { said: h.text ?? '', text: r.question.text, options: r.question.options as Option[], of: [h.id, ...r.of ?? []], ...(r.change ? { change: r.change } : {}) } : undefined; },
      async press(sign) { const b = buttons.get(sign); if (!b || !o.press) return { ok: false }; const d = await o.press(b); return { ok: d.ok, ...(d.line ? { line: d.line } : {}), ...(d.change ? { change: d.change } : {}) }; },
      ...(look && !look.left && !look.kept ? { onLook: async (acts, answers) => (await aheadOf()).onPlan(o.ctx(at), look, acts, answers) } satisfies Partial<Hands> : {}), me, f: o.ctx().f,
      async send<J extends JobName>(job: J, input: Input<J>, took?: Took[]) { if (alone) { why.last = 'no'; return { ok: false, why: 'no' }; } if (job === 'weigh' || job === 'careful' || job === 'recall') from(took?.flatMap((t) => t.of) ?? []); if (namesEvent(o.ctx(at), input as object, took)) { why.last = 'no'; return { ok: false, why: 'no' }; } const r = await send(id, job, input as Input, took); if (!r.ok) why.last = r.why; else if (job === 'act' && (r.out as { ask?: unknown } | null)?.ask) from(took?.flatMap((t) => (t.field === 'memories' ? t.of : [])) ?? []); return r; },
      /** Fetched when somebody says it. What is not there is then looked for as anything else. */
      async brought(words) { return (await import('./brought.ts').catch(() => undefined))?.whereOut(o.ctx(at), words); },
      async find(words, among) { const c = o.ctx(at); return named(listed(c), words, among).map((n) => ({ ...n, ...(inCalendar(happening(c, n.id)) ? { theirs: true as const } : {}), ...(isDose(c.s, c.s.get(n.id) ?? happening(c, n.id)) ? { dose: true as const } : {}), ...((c.s.get(n.id) ?? happening(c, n.id))?.via === 'read' ? { outside: true as const } : {}) })); },
      takenIn: (from, to, who) => takenIn(o.ctx(at), from, to, who),
      async bin(x, day) { const { spokenWays } = await import('./delete-said.ts').catch(() => { throw new NotRead('what may go did not come'); }); return spokenWays(o.ctx(at), x, day); },
      async remove(ids, also) { return o.change((c) => { if (!get(id)) throw new Error('forgotten'); return deleted(c, ids[0], also ? ids : undefined, id); }); },
      pays(d) { return paysNow(o.ctx(at), id, d); },
      async commit(deeds, before) {
        const bank = deeds.some((d) => (d.money && !d.repeat) || (d.do === 'done' && !d.dose)) && toldByBank(o.ctx(at), true) ? (o.ctx(at).bank ?? await import('./bank-told.ts').catch(() => { throw new NotRead('bank'); })) : undefined;
        return o.change((c) => {
          const instead = before && c.s.numberOf(before);
          if (!get(id)) throw new Error('forgotten');                          // while it was read: nothing is made of words that are gone
          const now = at ? o.ctx(at) : c;
          // "7 pm", said after "Remind me to call Asha", replaces what the earlier sentence had made. That is no other reading of this one, so it is taken back like anything else.
          if (instead) { if (causedBy(c, id).some((x) => x.at === instead)) replace(c, id, instead); else c.s.undo(instead, c.w.me); }
          const f = file(now, deeds, id, me.currency, here, bank), by = deeds.every((d) => d.do === 'plan_day' || d.do === 'plan_week') ? 'vidura' : c.w.me, was = asPlanned(c, f.recs.map((x) => x.id)), piece = deeds.length === 1 && deeds[0].do === 'move' && deeds[0].when.day && deeds[0].id && !deeds[0].dose ? pieceMoves(c, deeds[0].id) : undefined, met = deeds.length === 1 && deeds[0].do === 'move' && deeds[0].id && !deeds[0].dose ? ownTurn(c, deeds[0].turns?.length === 1 ? deeds[0].turns[0] : deeds[0].id, deeds[0].when.day) : undefined, had = piece || met ? undefined : hadHour(c, deeds, f.recs), stays = sameName(c, deeds), ch = f.recs.length ? c.s.commit(by, f.recs, { from: id }) : undefined;
          const touches = deeds.some((d) => d.do === 'move' || d.do === 'drop') ? untold(now, was) : undefined;
          if (f.forget.length) {
            // What came back for the sentence that asked for it is about what is gone.
            const too = stillSaid(c, forget(c, f.forget.flatMap((x) => [x, ...goesWith(c, x)]), id)); back.delete(id);
            if (too) behind.of = too.of; if (too) behind.asks = { text: too.text, options: [{ key: 'too', label: too.label, deeds: too.ids.map((x) => ({ do: 'forget', id: x, what: '', when: {} })) }] };
          }
          const stands = ch?.ops.length ? deeds.map((d) => ringsNow(now, d)) : [];
          const at_ = piece && ch ? happening(c, piece.id)?.when.day : undefined;   // read back from the records
          // A new hour without a day stays on the day that the record has, and the answer names it.
          const days = deeds.map((d) => { if (!['move', 'correct'].includes(d.do) || !d.id || !d.when.at || d.when.day) return undefined; const r = c.s.get(d.id), h = r && isThing(r) ? r.role === 'rhythm' ? undefined : c.s.touching(r.id).find((x) => x.act === 'do' && x.thing === r.id && x.state === 'planned') : r; return h?.act === 'do' && h.state === 'planned' ? h.when.day : undefined; });
          return { ...(days.some(Boolean) ? { days } : {}), ...(stands.some((x) => x !== undefined) ? { stands } : {}), ...(f.cannot ? { cannot: f.cannot } : {}), change: ch?.ops.length ? ch.at : '', ...(ch?.ops.length && touches !== undefined ? { untold: touches } : {}), ...(f.placed !== undefined ? { placed: f.placed, left: f.left ?? 0, ...(f.unknown ? { unknown: f.unknown } : {}) } : {}), ...(f.rest ? { now: f.now ?? '', rest: f.rest } : {}), ...(f.opened ? { opened: f.opened } : {}), ...(f.same || (!f.cannot && f.recs.length && !ch?.ops.length) ? { same: true as const } : {}), ...(f.told ? { told: f.told } : {}), ...(f.settled ? { settled: f.settled } : {}), ...(met && ch?.ops.length ? { met: happening(c, met.id)!.when } : {}), ...(ch?.ops.length && had ? { had } : {}), ...(ch?.ops.length && stays ? { stays } : {}), ...(at_ ? { part: { to: at_, n: piece!.n, from: piece!.from, stays: piece!.stays } } : {}) };
        });
      },
      async road() { const m = await import('./on-road.ts').catch(() => { throw new NotRead('what is on record did not come'); }), c = listed(o.ctx(at)), r = m.onRoad(c, { currency: me.currency, ...(me.hours ? { hours: me.hours } : {}) }, saidBefore(o.ctx(at), id).slice(-3), onRecord(c)), onIt = alone ? undefined : await seen(c, r.is).catch(() => undefined);
        // "No, go on" was for that one sentence, this once. What stands on record and may hold a secret goes with no other: its row keeps its place, and says nothing.
        const row = <T extends { name: string; note?: string }>(x: T): T => (mute(x.name) ? { ...x, name: PRIVATE, note: undefined } : x);
        if (onIt) for (const [k, x] of onIt.is) r.is.set(k, x);
        const screen = alone ? undefined : withAsked(onIt?.screen, hands.replying!(), r.is, mute);
        return { ...r, on: { ...r.on, ...(screen ? { screen } : {}), people: r.on.people.map((p) => (p.is && mute(p.is) ? { name: p.name } : p)), open: r.on.open.map(row), goals: r.on.goals.map(row), ...(r.on.before ? { before: r.on.before.filter((x) => !mute(x)) } : {}) } }; },
      ...((x) => (x ? { shelves: x } : {}))(o.sharing?.(() => o.ctx(at), { turn: id, ...(here?.to === 'group' ? { group: here.id } : {}) })), ...(o.noGroup?.() ? { noGroup: true as const, ...(groupOffered(o.ctx(), id) ? { madeKnown: true as const } : {}) } : {}),
      async undo(yes) {
        // Said right after something that is shared: that is what they mean, and not an older thing of their own.
        const last = yes ? undefined : saidBefore(o.ctx(at), id).at(-1), shared = last && replyOf(last)?.change; if (typeof shared === 'string' && shared.startsWith('shelf:')) { if (o.shelves?.()?.undo(shared)) return { is: 'done' }; return { is: 'nothing' }; }
        const { takeBack } = await import('./take-back.ts');   // fetched before anything is changed: where it does not come, nothing is taken back, and the answer says that it did not work
        const b = o.change((c) => { const { of: ids, ...b } = takeBack(c, id, yes, o.doubts.all().map((x) => x.now)); if (b.is !== 'nothing') from(ids); return b; }), more = b.is === 'done' ? o.asks?.back() : undefined; return b.is === 'done' && more ? { ...b, line: `${b.line ?? L.backAgain} ${more}` } : b; },
      async futures(q) {
        const { cards, factIn, futures, proposal, waysFrom, weighed } = await choices(), c = listed(o.ctx(at)), w = proposal(c, q); if (!w) return null; const [fs, i] = [futures(c, w), 0], x = weighed(c, w, fs, i), quote = earlier(c, [q.what, q.who?.name].filter(Boolean).join(' '), id, notFor(c, q.said));
        from([...waysFrom(w, fs), quote?.id]);
        Object.assign(kept, { weigh: w, at: i, cards: cards(c, w, fs, i), ...(fs.length > 2 ? { more: true as const } : {}), facts: x.facts.map((f) => ({ text: factIn(c, f), ...(f.about ? { about: f.about } : {}) })), ...(quote ? { quote: quote.id } : {}) });
        const { among } = w.spend ? givesWay(c.s, w.spend.unit, c.today) : {};
        return { ...x, ...(quote ? { earlier: quote } : {}), ...(among ? { among: among.map((t) => ({ id: t.id, name: t.name })) } : {}) };
      },
      async stated(x) {
        const m = await choices(), c = listed(o.ctx(at)), made = m.stated(c, x); if (!made) return undefined; const { noHour, ...w } = made, fs = m.futures(c, w), f = fs[0], { among } = w.spend ? givesWay(c.s, w.spend.unit, c.today) : {};
        if (among && !f.costs.some((k) => k.k === 'fund' && k.deposit)) return { among: among.map((t) => ({ id: t.id, name: t.name })) };
        if (!m.gives(f)) return undefined; from([...m.waysFrom(w, fs), x.plain.who?.id]); const when = w.p.add![0].when!;
        Object.assign(kept, { weigh: w, at: 0, cards: m.cards(c, w, fs, 0), ...(fs.length > 2 ? { more: true as const } : {}) });
        return { line: w.deed!.do === 'task' ? L.stated.buy(w.what, c.f.money(w.spend!.n, w.spend!.unit)) : noHour ? L.stated.noHour(w.what, when.day === c.today ? 'tonight' : moment(c, { day: when.day }), c.f.clock(when.start!)) : L.stated.line(w.what, moment(c, when)) };
      },
      async givesWay(fund) { return o.change((c) => { const next = marked(c, fund), ch = next.length ? c.s.commit(c.w.me, next) : undefined; return ch?.ops.length ? ch.at : ''; }); },
      apps: () => appsNow(o.ctx(at)), async appIs(x) { return o.change((c) => c.s.commit(c.w.me, x.ids.flatMap((i) => wordFor(c, i, x.as)), { from: id }).at); },
      async focus(all) { const m = await import('./focus-told.ts').catch(() => { throw new NotRead('the focus did not come'); }); return o.change((c) => { const ids = idsFrom(c, id), { recs, line, other } = m.focusTold(c, all, () => ids('do')); return { ...(recs.length ? { change: c.s.commit(c.w.me, recs, { from: id }).at } : {}), line, ...(other ? { other } : {}) }; }); },
      async worksAt(w, most) { const m = await import('./hours-record.ts').catch(() => { throw new NotRead('the hours of work did not come'); }); return m.goodWorks(w) ? o.change((c) => c.s.commit(c.w.me, [...m.workRecs(c, w), ...(most ? m.limitRecs(c, { day: most }) : [])], { from: id }).at) : ''; },
      ...(o.someDays ? { async hoursFor(all, usual, most) {
        const m = await import('./hours-record.ts').catch(() => { throw new NotRead('the hours of work did not come'); }); if (usual && !m.goodWorks(usual)) return undefined;
        return o.change((c) => { const s = m.stretchRecs(c, all, id, usual), gone = usual && m.noMore(c, usual); if (!s) return undefined; const change = c.s.commit(c.w.me, [...(usual ? m.workRecs(c, usual) : []), ...s.recs, ...(most ? m.limitRecs(c, { day: most }) : [])], { from: id }).at, last = all.map((x) => x.until).sort().at(-1), back = last && m.backOn(c, last), stays = last ? undefined : m.lastOnly(c); return { change, told: s.told, ...(back ? { back } : {}), ...(stays ? { stays } : {}), ...(gone ? { gone } : {}) }; });
      } } satisfies Pick<Hands, 'hoursFor'> : {}),
      async atMost(minutes) { const m = await import('./hours-record.ts').catch(() => { throw new NotRead('the hours of work did not come'); }), wrong = m.limitWrong(o.ctx(), { day: minutes }); if (wrong) return { line: wrong === 'no' ? L.dayHas24 : L.usualIsLonger(m.usualDay(o.ctx())) }; const recs = m.limitRecs(o.ctx(), { day: minutes }), change = recs.length ? o.change((c) => c.s.commit(c.w.me, recs, { from: id }).at) : undefined; return { ...(change ? { change } : {}), line: `${m.limitName('day', minutes)}.` }; },
      async ahead(asks, question) { const m = await aheadOf(), l = m.begin(listed(o.ctx(at)), id, asks, own ?? '', here?.to === 'turn' ? here.id : undefined, question); if (l) kept.look = l; return !!l; },
      async due(until) { return (await choices()).dueBy(listed(o.ctx(at)), until); },
      never(q, how) { const c = listed(o.ctx(at)), n = mustNot(c, q, askedAbout(c, q), how ?? 'choice', id); if (n && !how && !n.beside && (!n.look || n.likely)) from(n.ids); return n; },
      async days(q) { const { ownDays, idsIn } = await import('./own-days.ts').catch(() => { throw new NotRead('the days could not be looked up'); }); const c = listed(o.ctx(at)), l = ownDays(c, q, id); if (l.days.some((d) => d.rows.some((r) => !c.s.get(r.id)))) l.partly = true; from(idsIn(l)); return l; },
      async differs(mondays) { const { mostDifferent, standsOut } = await import('./answers/different.ts').catch(() => { throw new NotRead('the weeks could not be looked up'); }), c = listed(o.ctx(at)), x = mostDifferent(c, mondays); return 'day' in x ? { ...x, line: standsOut(c, x.day) } : x; },
      async look(q) { const { look } = await lookUp(), c = listed(o.ctx(at)), l = look(c, q, id); if (l.ask) kept.ask = l.ask; from([...l.found.map((f) => f.id), ...l.sums.flatMap((s) => s.of ?? [])]); kept.sums = [...kept.sums ?? [], ...l.sums.map(({ value, covers }) => ({ value, covers }))]; return l; },
      ...(o.labs || hasLabs(o.ctx(at)) ? { async lab(values) { const m = await import('./lab-said.ts').catch(() => { throw new NotRead('the values of a lab did not come'); }), x = await m.told(o.ctx(at), values, () => idsFrom(o.ctx(), id)('do')); return x && { change: o.change((c) => c.s.commit(c.w.me, x.recs, { from: id }).at), line: x.line }; } } satisfies Partial<Hands> : {}),
      step(a) { step({ ...(a.state ? { state: a.state } : {}), ...(a.line ? { line: a.line } : {}), ...(a.show ? { show: a.show } : {}), ...(a.state === 'choosing' ? kept : kept.sums ? { sums: kept.sums } : {}) }); },
    };
    return { hands, kept, why, behind };
  }

  /** The assistant's answer as it is stored. */
  function replyFor(id: Id, a: Answer, kept: Partial<Reply>, why: Why | undefined, was?: Reply): Reply {
    // What was just forgotten leaves its name here neither in the deed nor in the question that asked for it.
    const forgot = a.deeds.some((d) => d.do === 'forget'), deeds = a.deeds.filter((d) => d.do !== 'forget'), idsOf = (ds: { id?: Id }[] | undefined) => (ds ?? []).flatMap((d) => (d.id ? [d.id] : []));
    const of = namesOf(o.ctx().s, [...forgot ? [] : [...kept.of ?? [], ...was?.of ?? []], ...idsOf(deeds), ...idsOf(was?.deeds), ...a.question?.options.flatMap((x) => [...idsOf(x.deeds), ...(x.gives ? [x.gives.id] : []), ...(x.goes?.of.flatMap(([, y]) => y.ids) ?? [])]) ?? []]);
    const choosing = a.state === 'choosing', change = a.change || undefined, page: Go | undefined = a.opens === 'known' ? { to: 'notes', filter: 'tag:memory' } : a.opens === 'leaves' || a.opens === 'reads' ? { to: a.opens } : undefined, leaving = a.opens === 'forgetEverything' ? 'forget' as const : undefined, held = caught.get(id);
    return {
      state: a.state, ...(a.opens === 'export' ? { line: L.noFile } : a.line ? { line: a.line } : {}), ...(change ? { change } : {}), ...(deeds.length ? { deeds } : {}),
      ...(a.question ? { question: (({ pending: _, ...q }) => q)(change ? withOwners(knowsWhat(a.question, deeds)) : broughtUp(withOwners(knowsWhat(a.question, deeds)), get(id)?.text ?? '', o.ctx().now)), ...(a.question.pending ? { pending: a.question.pending } : {}) } : {}),
      ...(held && a.state === 'stopped' ? { sealedKind: a.sealed?.name ?? '', question: { text: held.over ? L.sealedAlready(SEALS[held.kind]) : L.sealOffer, options: [{ key: 'seal', label: held.over ? L.takePlace : L.sealIt }, { key: 'forget', label: L.forgetNumber }] } } : a.sealed ? { sealedKind: a.sealed.name } : {}),
      ...(choosing ? { ...kept, cards: inOrder(kept.cards, a.order), ...(a.order?.quote ? {} : { quote: undefined }) } : {}), ...(!choosing && kept.ask ? { ask: kept.ask } : {}), ...(!choosing && kept.sums?.length ? { sums: kept.sums } : {}),
      ...(a.show?.length ? { show: a.show } : {}), ...(a.same ? { same: a.same } : {}), ...(a.care ? { care: { ...a.care, foot: a.care.foot ?? L.careFoot } } : {}),
      ...(a.from?.length ? { from: a.from } : {}), ...(a.leads ? { leads: a.leads } : {}), ...(a.ofGroup ? { ofGroup: true as const } : {}), ...(a.on ? { shows: { view: 'group' as const, in: { id: a.on } } } : a.opens === 'whatNow' ? { shows: { view: 'whatNow' as const, in: {} } } : a.opens === 'ahead' && kept.look ? { shows: { view: 'ahead' as const, in: { turn: id } }, look: kept.look } : a.opens === 'different' && a.week ? { shows: { view: 'different' as const, in: { day: a.week } } } : a.opens === 'planned' && change ? { shows: { view: 'planned' as const, in: { change } } } : {}), ...(page ? { go: page } : {}), ...(leaving ? { leaving } : {}), ...(a.opens === 'could' ? { could: a.about ?? true as const } : {}), ...(a.opens === 'wrong' ? { wrong: a.of ? { of: a.of } : {} } : {}),
      ...(a.fits ? { fit: true as const } : {}), ...(a.whole ? { whole: true as const } : {}), ...(a.uses.length ? { uses: a.uses } : {}), ...(kept.quiet ? { quiet: kept.quiet } : {}), ...(of.length ? { of } : {}), ...(a.again ? { waits: waitsFor(why) } : {}), ...(a.wish ? { wish: a.wish } : {}), ...(a.asksDose ? { asksDose: true as const } : {}), ...(a.beside ? { beside: true as const } : {}), ...(a.asIs && change ? { asIs: true as const } : {}),
    };
  }

  /** Read, answered and closed: the "No, go on" was for this once. While a question of its own stands, or it waits for a connection, it is the same once. */
  const openStill = (r: Reply): boolean => !!r.waits || r.state === 'reading' || r.state === 'asking' || r.state === 'choosing';
  const closed = (id: Id): void => { const r = replyOf(get(id)); if (!r || !openStill(r)) o.doubts.done(id); };
  /** The rules for a question about the records come when one is asked. Without them it is not read yet, and is read again later. */
  const road = () => import('@vidura/assistant/one-road').catch(() => { throw new NotRead('the one road did not come'); });
  const choices = () => import('./choices.ts').catch(() => { throw new NotRead('what weighs a choice did not come'); });
  const aheadOf = () => import('./ahead.ts').catch(() => { throw new NotRead('the look ahead did not come'); });
  const lookUp = () => import('./look-up.ts').catch(() => { throw new NotRead('the rules for looking up did not come'); });

  /** `was`: it waited for the answer to "Is there a secret in this?", and this is the answer. `typed`: a form says what it is, so nobody reads it and nothing of it goes to the AI. */
  /** The note that held the words until the question about them was answered goes: what the answer made stands in its place, and nothing stands twice. */
  function heldNoMore(id: Id, r: Reply | undefined): void { const at = r?.asIs && r.change; if (at && !undone(o.ctx(), at)) o.change((c) => { if (began.has(id)) replace(c, id, at); else c.s.undo(at, c.w.me); }); }
  async function answer(id: Id, text: string, from: Go | undefined, onStep?: (t: Turn) => void, was?: Held, typed?: Typed, ahead?: Promise<unknown>): Promise<Turn> {
    // Asked before anything is written down, and before anything else is asked of anybody.
    if (!was && !get(id)) {
      if (o.doubts.get(id)) return draw(id); const marks = askFirst(text, meOf(o, id, from, undefined), o.doubts.marks());
      if (marks) { const c = o.ctx(), said = text.trim(), hits = sealed(said), by = firstHour(said, c.now); o.doubts.add({ id, text: said, ...(by ? { by } : {}), day: c.today, now: c.now, voice: { address: '' }, marks, ...(!hits.length ? { again: true as const } : hits[0].kind === 'lock' && o.canSeal() ? { seals: true as const } : {}), ...(from ? { here: from } : {}) }); const t = draw(id); onStep?.(t); return t; }
    }
    const old = get(id), here = from ?? replyOf(old)?.here; if (old && replyOf(old)?.state !== 'reading') return draw(id);                                  // the same id is one sentence: this is its answer
    const c = o.ctx(), free = o.doubts.cleared(id, text) ? text : undefined, keep = blank(text, free), at = old?.when.start ? { day: old.when.day, now: old.when.start } : was ? { day: was.day, now: was.now } : undefined, hit = free === undefined ? sealed(text)[0] : undefined;
    if (old && causes(c, id).changed.length) { finish(c, id); return draw(id); }                       // it was filed, and the app ended before the answer was written
    if (!old) o.change((x) => { x.s.commit(x.w.me, [{ id, act: 'said', seed: x.id(), by: x.w.me, via: 'said', text: keep, state: 'done', effects: [], when: { day: was?.day ?? x.today, start: was?.now ?? x.now }, reply: { state: 'reading', ...(free === undefined ? {} : { cleared: true }), ...(isNoting(x, here) ? { here: here as unknown as string } : {}) } }]); });
    if (was) o.doubts.drop(id);
    // A PIN and a code that works once are "code" to the reader, and no statement code. They are offered no place, whatever the page has room for.
    if (hit && ['pan', 'card', 'lock'].includes(hit.kind) && o.canSeal()) caught.set(id, { kind: hit.kind, value: hit.kind === 'card' ? (hit.as ?? hit.text).replace(/\D/g, '').slice(-4) : hit.kind === 'lock' ? sealed(text).map((x) => x.as ?? x.text).join(', ') : hit.as ?? hit.text, over: !!sealedAt(o.ctx().s, hit.kind).thing?.sealed });
    const show = (r: Partial<Reply>) => { const h = get(id); if (h && onStep) onStep(turnOf(o.ctx(), { ...h, reply: { ...h.reply, ...r } })); }; show({});
    await ahead;
    if (here) pages.set(id, here); const { hands, kept, why } = handsFor(id, here, at, show, !!typed);
    const before = askedBy(o.ctx(at), id);
    // What is said while the care page is open stands in no list either, whatever it is read as (hush.ts).
    let r: Reply; try { const a = await road().then((m) => m.oneRoad(text, hands, undefined, typed)); r = replyFor(id, a, kept, why.last); if (hands.me.inCare && r.state !== 'care') r.hush = true; r = await besidePicture(id, text, r, here, a.onPlan); if (a.answers && before) { if (doubts(a)) unmark(before); if (a.change) heldNoMore(before, replyOf(get(before))); const left = over(before, r.state === 'asking' && !!r.question?.options.every((x) => x.key !== 'once'), a.state === 'care'); if (left.length) r.question = { ...r.question!, next: [...r.question!.next ?? [], ...left] }; } write(id, r, a.keep); if (a.state === 'stopped') looked(id, text, r, a); }
    catch (e) { failedAt(id, e); if (!causes(o.ctx(), id).changed.length && hands.me.noting && !sealed(text).length) await hands.commit([{ do: 'note', what: text.trim(), when: {} }]).catch(() => {});   // on Notes it is a note, whatever did not come or went wrong
      if (causes(o.ctx(), id).changed.length) finish(o.ctx(), id); else if (e instanceof NotRead) write(id, { state: 'kept', waits: 'late', line: L.notReadYet, ...(isNoting(c, here) ? { here: here! } : {}) }); else write(id, { state: 'kept', line: say('failed', {}, voice(c)) }); }                       // whatever went wrong, the words are kept and that is said
    closed(id); return draw(id);
  }
  /** Something was told on the page of an open look: the answer has the picture under it, which has changed by it. Where that part does not come, the answer is what it was. */
  async function besidePicture(id: Id, text: string, r: Reply, here: Go | undefined, plan?: Answer['onPlan']): Promise<Reply> {
    const on = here?.to === 'turn' ? replyOf(get(here.id))?.shows : undefined; if (on?.view !== 'ahead' || ofMedicine(o.ctx(), text)) return r;
    // What it writes on the look is counted there like a tap on it, or a plan that was kept would be evened out again.
    const m = await aheadOf().catch(() => undefined), of = on.in.turn, own = !working.has(of); if (own) begin(of); try { return m?.toldOfIt({ ctx: () => listed(o.ctx()), change: o.change, write, since: L.changedSince, ...(o.asks ? { asks: o.asks.send } : {}) }, on.in.turn, text, plan, r) ?? m?.beside(o.ctx(), id, (here as { id: Id }).id, on.in.turn, r, write) ?? r; } finally { if (own) began.delete(of); }
  }
  /** "I do not keep those" is said of what is on record, and not of what was meant to be. So the record is read again after it was written. */
  function looked(id: Id, text: string, r: Reply, a: Pick<Answer, 'sealed'>): void {
    const stands = () => { const s = o.ctx().s, h = s.get(id); return [h, ...s.witnessedBy(id)].flatMap((x) => !x ? [] : isThing(x) ? [x.name, x.text ?? ''] : [x.text ?? '']); }; if (keptNone(text, stands())) return;
    write(id, r, '•••'); if (!keptNone(text, stands())) write(id, { ...r, line: say('secretUnsure', { kind: a.sealed?.name ?? '' }, { address: '' }) }, '•••');
  }
  /** One question of a sentence is answered, and the next one takes its place under the same words. */
  const asksNext = (r: Reply, [{ pending, ...q }, ...left]: Asks[]): Reply => { r.state = 'asking'; r.question = { ...q, ...(left.length ? { next: left } : {}) }; if (pending) r.pending = pending; else delete r.pending; return r; };
  /** Its question was answered in the next sentence, so it neither rings nor stands on the day any more. */
  /** `held`: the answer asks something itself ("8": morning or evening?). Then what waits comes after that, under the answer, and never beside it: a sum would be taken for the hour of a tablet (#116). What rings is never held back, or it would be silent, and "Only today" is an offer and no question. */
  const over = (id: Id, held = false, care = false): Asks[] => { const { question: q, pending: _, ...rest } = replyOf(get(id)) ?? { state: 'done' as const }, r: Reply = { ...rest, ...(care ? { hush: true as const } : {}) }, asks = held && !q?.next?.some((x) => x.rings); if (q?.next?.length && !asks) write(id, asksNext({ ...r, hour: true }, q.next)); else if (q) write(id, { ...r, state: 'done', line: r.line ?? say('noted', {}, voice(o.ctx())), ...(q.rings ? { hour: true as const } : {}) }); return asks ? q?.next ?? [] : []; };
  /** The plain answer for a sentence whose change stands and whose answer was never written. */
  const finish = (c: Ctx, id: Id) => { const all = causes(c, id).changed, change = all.at(-1)!.at; write(id, { state: 'done', change, counts: all.map((x) => x.at).filter((at) => deviceOf(at) === deviceOf(change)), line: say('noted', {}, { address: '', lang: 'en' }) }); };

  /** Only a touch comes here: `choose` is a command of the page. What is said, a model's answer, a mail or a record from elsewhere has no way to it. */
  async function answerDoubt(held: Held, key: string, open?: Open): Promise<Done> {
    const { id, text, here } = held; if (key === 'show') return await o.doubts.open(id, open) ? { ok: true } : { ok: false, need: 'finger' };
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
  const choose = async (id: Id, key: string, at?: { day: Day; now: string }, open?: Open): Promise<Done> => { const waiting = get(id) ? undefined : o.doubts.get(id); if (waiting) return answerDoubt(waiting, key, open); if (!working.has(id)) begin(id); try { return await chosen(id, key, at); } finally { if (!working.has(id)) began.delete(id); o.met(); } };
  /** Words that are being written down as a note: a second tap meanwhile makes no second one. */
  /** "Today's, or more than that?" was asked beside a dose, and it was more, or nobody can tell: that dose is no longer marked as taken. The AI is believed about it, and nothing reads the words. */
  const doubts = (a: Pick<Answer, 'state' | 'beside'>): boolean => a.state === 'care' || !!a.beside, unmark = (id: Id): boolean => { const recs = unmarked(o.ctx(), id, (replyOf(get(id))?.deeds as Deed[] | undefined)?.flatMap((d) => d.dose ?? [])); if (recs.length) o.change((c) => c.s.commit(c.w.me, recs)); return !!recs.length; };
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
    // "Right" comes from the card alone, with its rows. No button elsewhere confirms a medicine that is not on the screen.
    if (r.weigh) return pickWay(id, key);
    // "See how it fits", on the answer to a task that is on the list already.
    if (key === 'fit' && r.fit && !r.look) { const m = await aheadOf(), l = m.fit(listed(o.ctx()), r); if (!l) return { ok: false }; write(id, { ...r, look: l, shows: { view: 'ahead', in: { turn: id } } }); return { ok: true }; }
    if (r.look) { const m = await aheadOf(); return m.choose({ ctx: () => listed(o.ctx()), change: o.change, write, since: L.changedSince, ...(o.asks ? { asks: o.asks.send } : {}) }, id, key); }
    // Nobody will read it, and it need not stay a dead end: it becomes a task, in their own words. No day is read out of them (#192).
    const task = key === 'task' && r.state === 'kept' && isHeld(h) && !!h.text;
    // "I am there now" is true only once the phone has said where that is. Without it nothing is claimed, and the hour stands.
    const there = key === 'here' ? (r.question?.options as Option[] | undefined)?.find((x) => x.key === 'here')?.deeds?.[0]?.byPlace?.name : undefined; if (there && ![...o.ctx().s.things('place')].some((t) => t.name === there && spotOf(t))) key = 'later';
    let option = r.question?.options.find((x) => x.key === key) as Option | undefined;
    if (!task && (!option || r.state !== 'asking')) return { ok: false };
    // It does something this version has never heard of. Nothing is written, so the question stays open for the one that knows (proposal 040).
    if (option && beyond(option as Option)) return { ok: false, line: L.asideNewer() };
    const b = began.get(id); if (b && r.question?.had) b.deeds = r.question.had;
    const { hands, kept, why, behind } = handsFor(id, pages.get(id), at, () => {}), a = await road().then((m) => task ? m.asItStands(h.text!, hands) : option?.says ? m.oneRoad(h.text ?? '', hands, { asked: r.question!.text, with: option.says, ...(r.change && r.deeds?.length && !r.asIs ? { filed: r.deeds as Deed[] } : {}) }) : m.tapped(option as Option, h.text ?? '', hands, r.change)), was = r.change && doubts(a) && unmark(id) ? (({ change: _, deeds, ...x }) => { const left = (deeds as Deed[] | undefined)?.filter((d) => d.dose === undefined) ?? []; return left.length ? { ...x, change: r.change, deeds: left } : x; })(r) as Reply : r, said = replyFor(id, a, kept, why.last, was);
    if (said.change) heldNoMore(id, r);
    // What the sentence had made before it asked stays part of its answer, with its Undo.
    // A question behind which nothing is filed yet keeps its place, and what waited comes after it: a Yes that opens it is not lost (#110).
    let next = said.change || !was.change || began.get(id)?.over ? said : { ...said, change: was.change, ...(was.deeds ? { deeds: was.deeds } : {}), ...((option as Option | undefined)?.stands && r.line ? { line: r.line } : {}) }; if (r.question?.rings) next.hour = true; if (r.question?.next?.length) if (a.state === 'asking' && a.question && !a.change) next.question = { ...next.question!, next: [...next.question!.next ?? [], ...r.question.next] }; else next = asksNext(a.question && !next.line ? { ...next, line: a.question.text } : next, r.question.next);
    // The sentence behind what was forgotten still stands. That is said, with one way on, after whatever else there is to ask.
    if (behind.asks) next = next.state === 'asking' && next.question ? { ...next, question: { ...next.question, next: [...next.question.next ?? [], behind.asks] } } : { ...next, state: 'asking', question: behind.asks }; if (behind.of) next = { ...next, of: [...new Set([...next.of ?? [], ...behind.of])] };
    if (next.state !== 'asking') next = { ...next, tapped: true };
    write(id, next); closed(id); back.delete(id); return { ok: true, ...(next.change ? { change: next.change } : {}), ...(next.line ? { line: next.line } : {}) };
  }
  /** What is chosen is what was drawn. If life has moved since, the choice is drawn again and nothing is written. */
  async function pickWay(id: Id, key: string): Promise<Done> {
    // Looked up after the file has come: a second tap meanwhile finds what the first one chose.
    const { cards, face, futures } = await choices(), h = get(id), r = replyOf(h); if (!h || !r?.weigh) return { ok: false };
    const c = o.ctx(), w = r.weigh, fs = futures(c, w), now = Math.min(r.at ?? 0, fs.length - 2); if (r.chosen) return { ok: false, line: L.alreadyChosen };
    if (key === 'another') { const i = fs.length > 2 ? (now + 1) % (fs.length - 1) : now; write(h.id, { ...r, at: i, cards: cards(c, w, fs, i) }); return { ok: fs.length > 2 }; }
    const drawn = r.cards ?? [], card = drawn.find((x) => x.key === key), fresh = cards(c, w, fs, now); if (!card) return { ok: false };
    if (key === 'no') { const line = w.deed ? L.stated.left(w.what) : L.nothingChanges; write(h.id, { ...r, state: 'done', chosen: key, line }); return { ok: true, line }; }
    if (past(c, w)) return { ok: false, line: L.hourPassed };
    if (face(fresh) !== face(drawn)) { write(h.id, { ...r, at: now, cards: fresh }); return { ok: false, line: L.changedSince }; }
    // `slot`: a deposit out of its rule is on record only from now on, and it is no part of what is bought.
    const f = fs[now], line = w.deed?.do === 'task' ? L.stated.onList(w.what) : chosenLine(c, h.text ?? '', w, f), change = o.change((x) => {
      // Decided and not asked: it is written down as it was said, at the hour that was drawn, and what gives way for it in the same change.
      if (w.deed) { const isNew = (y: Happening): boolean => !x.s.get(y.id) && !y.slot, { day, start } = f.does.find(isNew)!.when, deed = w.deed.do === 'task' && !now ? w.deed : { ...w.deed, when: { ...w.deed.when, day, ...(start ? { at: start.slice(11, 16) as Clock } : {}) } }; const ch = x.s.commit(x.w.me, [...file(x, [deed], h.id, currencyOf(x.s, o.locale, o.zone)).recs, ...f.does.filter((y) => !isNew(y))], { from: h.id, say: card.label }); return ch.ops.length ? ch.at : undefined; }
      const extra = w.spend ? legsFor(x, w.what, w.spend.n, w.spend.unit, h.id, currencyOf(x.s, o.locale, o.zone)) : undefined, ids = idsFrom(x, h.id), next = toSave({ ...x, id: () => ids('do') }, f, { from: h.id }).map((n) => extra && !x.s.get(n.id) && !n.slot && n.effects.length ? { ...n, effects: extra.effects } : n);
      const ch = x.s.commit(x.w.me, [...(extra?.recs ?? []), ...next], { from: h.id, say: card.label }); return ch.ops.length ? ch.at : undefined;
    });
    write(h.id, { ...r, state: 'done', chosen: key, line, ...(change ? { change, ...(w.deed?.do === 'task' ? {} : { shows: { view: 'changed' as const, in: { change } } }) } : {}) }); return { ok: true, line, ...(change ? { change } : {}) };
  }

  async function readAgain(h: Happening): Promise<boolean> {
    const r = replyOf(h)!, at = { day: h.when.day, now: h.when.start ?? wall(h.when.day, '12:00') };
    const { hands, kept, why } = handsFor(h.id, r.here, at, () => {});   // said on Notes, it is still a note there
    // What the old rules had filed before this version stands as it is: read once more it would be there twice.
    const once = async (): Promise<Answer | null> => { if (r.change) return null; const x = await (await road()).oneRoad(h.text ?? '', hands); return x.again ? null : x; };
    const a = await once().catch((e: unknown) => { failedAt(h.id, e); why.last = 'broken'; return null; });
    if (!a && why.last && why.last !== 'refused') {                       // its line says why it waits now, and not why it waited before
      const w = waitsFor(why.last === 'broken' ? 'late' : why.last), line = r.state === 'kept' && !/^I work in English for now\./.test(r.line ?? '') ? without(why.last === 'broken' ? 'late' : why.last, hands, voice(o.ctx())) : r.line;
      if (w !== r.waits || line !== r.line || back.has(h.id)) write(h.id, { ...r, waits: w, ...(line ? { line } : {}) }); return false;
    }
    if (!a || a.again) { const { waits: _, ...rest } = r; write(h.id, { ...rest, ...(a || !r.change ? { line: a?.line ?? say('couldNotFile', {}, voice(o.ctx())) } : {}) }); return true; }   // read the same way, or not to be read at all
    write(h.id, replyFor(h.id, a, kept, undefined, r)); return true;
  }
  /** The "No, go on" was touched on another device, which reads it. */
  const readable = (h: Happening): boolean => !replyOf(h)?.cleared || o.doubts.cleared(h.id, h.text);
  /** In the order in which they were said, also within one minute: the second of two may speak of the first. */
  const recent = (c: Ctx) => { const said = (h: Happening) => `${h.when.start ?? h.when.day} ${c.s.wrote(h.id, 'act') ?? ''}`; return c.s.between(addDays(c.today, -WAITS_DAYS), c.today).filter((h) => h.act === 'said' && !working.has(h.id)).sort((x, y) => (said(x) < said(y) ? -1 : 1)); };
  /** What a no came after waits for the person, here and on every other device, and says so where it stands. */
  const hold = () => { const c = o.ctx(), hs = recent(c).filter((h) => waits(h) && !isHeld(h) && !covered(c.s, h)); if (hs.length) o.change((x) => { x.s.commit(x.w.me, hs.map((h) => ({ ...h, reply: { ...h.reply, waits: 'held', ...(h.reply?.state === 'kept' ? { line: say('notReadHere', {}, voice(x)) } : {}) } }))); }); };
  const run = (id: Id, work: () => Promise<Turn>): Promise<Turn> => { const had = working.get(id); if (had) return had; begin(id); const p = work().finally(() => { working.delete(id); back.delete(id); began.delete(id); o.met(); }); working.set(id, p); return p; };
  /** What was said before and is still being read. The next sentence may speak of it ("assign it to Kiran"), so it is read after that, and six seconds later at the latest: an answer that does not come holds up nobody. */
  const ahead = (): Promise<unknown> | undefined => { const all = [...working.values(), ...[rereading, o.soon?.()].filter((x) => x !== undefined)]; if (!all.length) return undefined; let late: ReturnType<typeof setTimeout>; return Promise.race([Promise.allSettled(all), new Promise((r) => { late = setTimeout(r, 6000); })]).finally(() => { clearTimeout(late); }); };
  let rereading: Promise<void> | undefined, notBefore = 0, failed = 0, spentToday = false;
  /** After a failure the next try waits a minute, then two, up to an hour. Once the day's readings are used up, it waits for the next day of the relay. */
  const rest = (why: Waits | undefined) => { const now = o.clock(); failed++; spentToday = why === 'limit'; notBefore = why === 'limit' ? (Math.floor(now / 864e5) + 1) * 864e5 : now + Math.min(60, 2 ** (failed - 1)) * 60_000; };
  return {
    busy: (id) => working.has(id) || began.has(id),
    async answered(yes) { if (yes) { if (!spentToday) notBefore = 0; failed = 0; } hold(); },
    release() { if (!spentToday) notBefore = 0; const c = o.ctx(), yes = c.s.writes(CONSENT).at(-1), hs = recent(c).filter((h) => isHeld(h) && !hushed(h)); if (yes && hs.length) o.change((x) => { x.s.commit(x.w.me, hs.map((h) => ({ ...h, reply: { ...h.reply, waits: 'offline', yes } }))); }); },
    say: (text, here, onStep, id, typed) => run(id, () => answer(id, text, here, onStep, undefined, typed, typed ? undefined : ahead())), choose,
    again(now) {
      if (now && !spentToday) { notBefore = 0; failed = 0; }
      // One is under way that began when there was no reason to try. What is new gets its turn after it.
      if (now && rereading) return rereading.then(() => this.again());
      hold(); rereading ??= (async () => {
        const all = recent(o.ctx());
        for (const h of all.filter((x) => replyOf(x)?.state === 'reading')) await run(h.id, () => answer(h.id, h.text ?? '', undefined));
        // One that cannot be read must not hold up what was said after it. Two in a row are no accident of one sentence: then all of them wait.
        let stuck: Waits | undefined, row = 0; if (o.may() && o.clock() >= notBefore) for (const { id } of all.filter((x) => waits(x) && !isHeld(x) && readable(x))) { const h = get(id); if (!h || !waits(h) || isHeld(h)) continue; begin(id); if (await readAgain(h).finally(() => { closed(id); back.delete(id); began.delete(id); o.met(); })) { failed = row = 0; spentToday = false; } else { stuck = replyOf(get(id))?.waits; if (stuck !== 'late' || ++row > 1) break; } }
        if (stuck) rest(stuck);
      })().finally(() => { rereading = undefined; }); return rereading;
    },
  };
}

/** What a model is told of a record that may hold a secret. */
const PRIVATE = 'something that stays on the phone';
const waitsFor = (why: Why | undefined): Waits => why === 'no' || why === 'alone' ? 'held' : why === 'refused' || why === 'broken' || !why ? 'offline' : why === 'fast' ? 'late' : why;

// ---- what the assistant may know

const voice = (c: Ctx): Voice => voiceFor(c.address);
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
  const c = o.ctx(at), s = c.s, own = s.get(id), out = notFor(c, own && !isThing(own) ? own.text ?? '' : ''), things = [...s.things()], people = things.filter((t) => t.role === 'person' && t.id !== c.w.me && t.name).map((t) => ({ id: t.id, name: t.name, ...((also) => (also.length ? { also } : {}))(nicks(t)), ...(t.text ? { is: t.text } : t.text === '' ? { left: true as const } : {}) })), name = s.find(c.w.me)?.name;
  const prev = saidBefore(c, id).at(-1), r = replyOf(prev);
  const changed = prev && r?.change && prev.when.day === c.today && !undone(c, r.change) ? causes(c, prev.id) : undefined, touched = changed && [...changed.made.map((x) => x.id), ...changed.changed.flatMap((x) => x.ops.map((q) => q.id))].map((x) => s.get(x)).filter((x): x is Rec => !!x && !(isThing(x) && ['person', 'line'].includes(x.role) && !(x.role === 'line' && x.target)));
  // A task and its day are two records and one thing to a person: the task is what "it" means.
  // The last answer goes along with the next sentence. Of a note it says only that there is one: its words are the person's own, and were not asked to leave.
  const same = r?.same && prev!.when.day === c.today ? s.get(r.same) : undefined, stands = same && !same.gone ? same : undefined, it = touched?.find((x) => isThing(x)) ?? touched?.[0] ?? stands, last = it && nameFor(c, it.id), paid = it && !isThing(it) ? it.effects : [], onPlan = paid.some((e) => e.kind === 'serves' && isMoney(e.unit)), paidIn = paid.find((e) => e.kind === 'moves' && isMoney(e.unit))?.unit, on = here && 'id' in here ? nameFor(c, here.id) : undefined, works = things.filter((t) => t.role === 'rhythm' && t.give === 'hold' && !t.forDays && t.rule?.at && t.state !== 'dropped' && (t.rule.until ?? '9') >= c.today), hoursOf = works.find((t) => t.rule!.from <= c.today) ?? works[0], hours = hoursOf?.rule;
  const open1 = here?.to === 'line' ? happening(c, here.id) : undefined, page = payment(c, open1) ? { page: { id: open1!.id, name: nameOf(s, open1!), in: open1!.effects.find((e) => e.kind === 'moves' && isMoney(e.unit))!.unit! } } : {};
  // "Only today": the hour that this sentence had given a medicine was put back, and what it left is one dose. "No, 23:30" is said of that one, and of no other day (#86, row 39).
  const wrote = it && isThing(it) && it.role === 'rhythm' && isDose(s, it) ? (changed?.changed ?? []).flatMap((x) => x.ops.filter((q) => q.id === it.id && q.f === 'rule')) : [], once = wrote.length && !wrote.some((q) => canon(q.v) === canon((it as Thing).rule)) ? touched!.find((x) => !isThing(x) && x.thing === it!.id && x.slot === c.today && x.state === 'planned')?.id : undefined;
  // The last sentence set up one medicine and no other: whose it is can be put right (#147).
  const hoursNow = (name: string) => things.filter((t) => t.role === 'rhythm' && t.state !== 'dropped' && isDose(s, t) && fold(doseName(s, t)) === fold(name));
  const setUp = (changed?.made ?? []).map((x) => s.get(x.id)).filter((x): x is Thing => !!x && isThing(x) && x.role === 'rhythm' && isDose(s, x)), oneSetUp = !!it && setUp.some((x) => x.id === it.id) && new Set(setUp.map((x) => doseName(s, x))).size === 1 && hoursNow(doseName(s, setUp[0])).every((t) => setUp.some((x) => x.id === t.id)) && !(touched ?? []).some((x) => !setUp.includes(x as Thing));
  const rules = things.filter((t) => !out.has(t.id) && t.always && !isQuiet(c, t) && t.state !== 'dropped' && !t.sealed && !goesBy(t.id, 'address'));
  const open = things.filter((t) => (isTask(t) || (t.role === 'rhythm' && !goesBy(t.serves, 'sleep') && t.give !== 'hold') || t.role === 'goal') && t.state !== 'done' && t.state !== 'dropped').sort((a, b) => ((b.made ?? '') + b.id < (a.made ?? '') + a.id ? -1 : 1));
  const asked = replyOf(s.get(askedBy(c, id) ?? '') as Happening | undefined)?.question, waits = [asked, ...asked?.next ?? []].flatMap((q) => q?.waits ?? []);
  const inCare = here?.to === 'care' || (here?.to === 'turn' && replyOf(s.get(here.id) as Happening | undefined)?.state === 'care');
  return {
    now: c.now, today: c.today, zone: o.zone, currency: currencyOf(s, o.locale, o.zone), country: countryOf(o.locale, o.zone), stands: nearby(o.locale, o.zoneNow?.() ?? o.zone), address: c.address, ...(name ? { name } : {}), people, places: things.filter((t) => t.role === 'place' && !COMMON_PLACE.test(t.name)).map((t) => t.name),
    hours: hours ? `${hours.on?.length === 5 && !hours.on.includes(0) && !hours.on.includes(6) ? 'Monday to Friday' : (hours.on ?? []).map((d) => weekday(addDays('2026-12-20', d))).join(', ')} ${hours.at} to ${clockAt(mins(hours.at!) + (hours.minutes ?? 0))}` : '',
    rules: rules.map((t) => t.name), open: open.map((t) => ({ id: t.id, name: t.name })),
    medicines: medicinesOf(c), ...page,
    ...(last ? { last: { ...last, ...ringsFor(c, it!), text: it && isThing(it) && it.role === 'note' && !keptForThem(it) ? 'Noted.' : r?.line ?? '', ...(paidIn ? { in: paidIn } : {}), ...(onPlan ? { plan: true as const } : {}), ...(once ? { once } : {}), ...(oneSetUp ? { fresh: true as const } : {}), ...(it && isThing(it) && isDose(s, it) ? { medicine: true as const } : {}) } } : {}), from: { hours: hoursOf ? [hoursOf.id] : [], rules: rules.map((t) => t.id), last: prev && last ? [prev.id, last.id, ...r?.of ?? [], ...r?.uses ?? []] : [], asked: prev ? [prev.id] : [] }, ...(on ? { here: on } : {}), ...(inCare ? { inCare: true as const } : {}), ...(isNoting(c, here) ? { noting: true as const } : {}),
    ...(waits.length ? { waits } : {}), ...(o.weighs?.() === false ? { unweighed: true as const } : {}),
  };
}
/** That a group could be made was said within the last thirty days. */
const groupOffered = (c: Ctx, now: Id): boolean => c.s.between(addDays(c.today, -30), c.today).some((h) => h.act === 'said' && h.id !== now && replyOf(h)?.leads?.to === 'make');
/** What a button can do here, and what only says how. A field that is on neither list was written by a newer Vidura. */
const DOES = ['says', 'goes', 'deeds', 'undo', 'gives', 'shares', 'leads'] as const satisfies (keyof Option)[], HOW = ['stands', 'key', 'label', 'instead', 'nobody'] as const satisfies (keyof Option)[];
/** The question that stands open and its answers, so that "the first one" means something. What a button calls a thing goes along only where that thing is on the lists already, and else there is only its place. */
function withAsked(screen: OnScreen | undefined, r: Replying | undefined, is: OnRoad['is'], mute: (s: string) => boolean): OnScreen | undefined {
  if (!r || r.options.every((o) => o.stands)) return screen; const listed = new Set([...is.values()].flatMap((x) => x.ids));
  const rows = r.options.slice(0, 20).map((o, i) => {
    const sign = `Q0${String.fromCharCode(97 + i)}`, of = [...o.deeds ?? []].flatMap((d) => [d.id, d.who?.id, d.replaces, d.on?.id, d.turn?.id, d.tag?.of].filter((x): x is Id => !!x)).concat(o.goes?.of.map(([, x]) => x.ids[0]) ?? [], o.gives?.id ?? []), from = [...new Set([...of, ...r.of])], known = (o.says !== undefined || !!o.stands || !!o.goes || (!!o.deeds && !o.instead) || !!o.gives) && of.every((x) => listed.has(x)) && !mute(o.label), name = known ? o.label : `answer ${i + 1}`;
    // What only the AI can go on with has no sign: it says the whole act. What does not come back is never pressed by a sentence.
    if (o.says !== undefined || needsTap(o)) return { name, of: from }; is.set(sign, { ids: [], name: o.label }); return { sign, name, of: from };
  });
  return { page: screen?.page ?? 'an answer', hide: screen?.hide ?? [], rows: [{ head: 'Q0 asks, just now', name: r.options.every((o, i) => (o.says !== undefined || o.goes || o.stands) && rows[i].name === o.label) && !mute(r.text) ? r.text : 'which one is meant', of: r.of }, ...rows, ...screen?.rows ?? []] };
}
/** Every field of a button is on one of the two lists, or the types do not fit. */
const known: ReadonlySet<string> = new Set<Exclude<keyof Option, (typeof DOES)[number] | (typeof HOW)[number]> extends never ? string : never>([...DOES, ...HOW]);
/** A button that does nothing this version knows, and something that it does not. */
const DEEDS: ReadonlySet<string> = new Set([...WRITES, 'plan_day', 'plan_week', 'delete', 'tag'] satisfies Deed['do'][]);
/** Everything a deed can say here. A new meaning comes as a new field, so the types ask for each one, and a deed with any other is not done by halves (#97, proposal 047). */
const FIELDS: Record<keyof Deed, true> = { off: true, as: true, is: true, on: true, do: true, what: true, gloss: true, who: true, money: true, measure: true, job: true, when: true, concentrate: true, work: true, repeat: true, days: true, id: true, dose: true, many: true, turn: true, turns: true, from: true, times: true, now: true, needed: true, amount: true, but: true, note: true, another: true, replaces: true, beside: true, was: true, anyDay: true, part: true, owes: true, back: true, share: true, flow: true, left: true, byPlace: true, sure: true, ahead: true, past: true, diary: true, tag: true };
const WHEN: Record<keyof Deed['when'], true> = { day: true, week: true, month: true, at: true, part: true, untilDay: true, untilAt: true }, OFTEN: Record<keyof NonNullable<Deed['days']>, true> = { on: true, every: true, weeks: true, months: true, monthDay: true };
const only = (o: object | undefined, known: object): boolean => Object.keys(o ?? {}).every((f) => Object.hasOwn(known, f));
const newerDeed = (d: Deed): boolean => !DEEDS.has(d.do) || !only(d, FIELDS) || !only(d.when, WHEN) || !only(d.days, OFTEN);
const newerNeed = (p: Pending | undefined): boolean => !!p && p.need !== 'what';
const beyond = (o: Option): boolean => !!o.deeds?.some(newerDeed) || (!DOES.some((f) => (f === 'deeds' ? o.deeds?.length : o[f] !== undefined)) && Object.keys(o).some((f) => !known.has(f)));
/** The question that stands open and that a sentence may answer: the one that was put last, a moment ago, or else the one hour of something that rings. What a newer Vidura asked is no question that could be answered here. */
function askedBy(c: Ctx, id: Id): Id | undefined {
  const put = (x: Happening): string => c.s.wrote(x.id, 'reply') ?? '', fresh = (x: Happening): boolean => instant(c.now, c.w.zone) - Math.floor(timeOf(put(x)) / 60_000_000) <= FRESH, last = saidBefore(c, id).filter((x) => { const r = replyOf(x); return r?.state === 'asking' && !newerNeed(r.pending) && !r.question?.options.some((o) => beyond(o as Option)) && fresh(x); }).sort((a, b) => (put(a) < put(b) ? -1 : 1)).at(-1);
  const open = last ? [] : openHours(c).open.filter((x) => x.h.id !== id && (x.r.pending ? !newerNeed(x.r.pending) : ofDose(x.r.question!))); return last?.id ?? (open.length === 1 ? open[0].h.id : undefined);
}
/** What was said before this, the newest last. An hour is kept to the minute, and in the first minute of all several things are said: those stand in the order they were written. */
const saidBefore = (c: Ctx, id: Id): Happening[] => { const own = c.s.wrote(id, 'act'); return c.s.between(addDays(c.today, -1), c.today).filter((h) => h.act === 'said' && h.id !== id && (h.when.start ?? '') <= c.now && !(own && h.when.start === c.now && (c.s.wrote(h.id, 'act') ?? '') > own)).map((h) => ({ h, at: `${h.when.start ?? ''} ${c.s.wrote(h.id, 'text') ?? ''}` })).sort((a, b) => (a.at < b.at ? -1 : 1)).map((x) => x.h); }; // one that was said later, in the same minute, is not before it
/** What the records say is a medicine: everything that repeats for one, and the ones that are only for when they are needed. */
export function medicinesOf(c: Ctx): Medicine[] {
  const s = c.s, open = [...s.things()].filter((t) => t.state !== 'dropped' && !t.with && isDose(s, t)), hours = open.filter((t) => t.role === 'rhythm'), had = new Set(hours.map((t) => t.serves)), daily = (t: Thing) => t.rule?.freq === 'day' && (t.rule.every ?? 1) === 1 && t.rule.until !== t.rule.from ? { daily: true as const } : {}, over = (t: Thing) => t.rule?.until && t.rule.until < c.today ? { over: true as const } : {}, often = (t: Thing) => { const o = oftenOf(t.rule); return o ? { often: o } : {}; };
  const doses = dosesNow(c, hours), left = s.between(c.today, c.today).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.slot && isDose(s, h)), now = (t: Thing) => { const mine = left.filter((h) => h.thing === t.id); return { ...(mine.length ? { waits: true as const } : {}), ...(mine.some((h) => (h.when.start ?? h.when.day) <= c.now) ? { due: true as const } : {}) }; };
  return [...hours.flatMap((t) => [...new Set([doseName(s, t), t.name])].map((name) => ({ id: t.id, name, ...daily(t), ...over(t), ...now(t), ...(t.rule?.at && t.state !== 'done' && t.rule.until !== t.rule.from && !(t.rule.until && t.rule.until < c.today) ? { at: t.rule.at, ...often(t), says: `${ruleText(c, t.rule)}, ${c.f.clock(`${c.today}T${t.rule.at}`)}` } : {}), ...((d) => (d.length ? { doses: d } : {}))(doses.filter((x) => x.of === t.id).map(({ of: _, ...x }) => x)) }))), ...open.filter((t) => t.line && !had.has(t.id)).map((t) => ({ id: t.id, name: t.name }))];
}
/** The two pages where words are a note, unless they are plainly an order or a question. On the page of something Vidura knows they say what is right, and are read. */
const isNoting = (c: Ctx, here: Go | undefined): boolean => here?.to === 'notes' || (here?.to === 'note' && !keptForThem(c.s.find(here.id)));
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
  if (who !== undefined) return `${say('chosenPlain', {}, voice(c))} ${notTold(who, voice(c))}`;
  const h = f.does.find((x) => !c.s.get(x.id) && !x.slot && x.when.start) ?? (w.p.move ? f.does.find((x) => x.id === w.p.move![0].id) : undefined); return h ? say('chosen', { thing: w.what, when: moment(c, h.when) }, voice(c)) : say('chosenPlain', {}, voice(c)); }

/** Whose tablet each button would file, by the rule that files it. A phone rings for a button before it is pressed, and has no rules for reading then. */
const withOwners = (q: Asks): Asks => ({ ...q, options: q.options.map((x) => (x.deeds ? { ...x, deeds: x.deeds.map((d) => { const own = d.dose && !d.who ? whoseIs(d.dose) : undefined; return own ? { ...d, who: { name: upper(own) } } : d; }) } : x)), ...(q.next ? { next: q.next.map(withOwners) } : {}) });
