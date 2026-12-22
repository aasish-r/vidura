// One turn: a sentence in, at most one change out.
// The order is the safety of it. Danger first, then numbers that must not travel, then exact commands, then the model, then our own limits on what it wrote.
import { addDays, dow, instant, wallAt } from '@vidura/core';
import { act, type Act, type Deed, isWrite, type Query, type Reading } from './acts.ts';
import { decimals, goalIn, parseAmount, parseMeasure } from './amounts.ts';
import { careScreen, danger, doubtful, joking, whoWasTold } from './care.ts';
import { heard, owed, pushed, settle as settleAmount, sold, ticked, toReading, unasked } from './check.ts';
import { cap, confirm, described, inSentence, plainVoice, whenText } from './confirm.ts';
import { resolveDay, resolveWhen } from './days.ts';
import type { Answer, Hands, Looked, Me, Named, Option, Pending, Reply, Why } from './hands.ts';
import { jobs, type Input, type JobName, written } from './jobs.ts';
import { advice, limit } from './limits.ts';
import { count, say, type Voice, voiceFor } from './lines.ts';
import { begins, blank, leaks, Mask, sealed, type SealedKind } from './mask.ts';
import { doseAt, doseIn, ended, leftOut, marked, overdose, spokenOf, timesADay, tooMany, tookIt, unnamed } from './medicine.ts';
import { gap } from './moments.ts';
import { read as readHere } from './reader.ts';
import { eitherHour } from './shapes.ts';
import { lines, recall, type Send, tender, weigh } from './speak.ts';
import { fever, lastDay, leftOver } from './told.ts';

const LONGEST = jobs.understand.fields.said.max;
/** Only a PAN opens anything, so only a PAN may be offered a place under Sealed. The others are blanked and not kept. */
const SEALED: Record<SealedKind, { en: string; hi: string; seal: boolean }> = {
  pan: { en: 'a PAN', hi: 'PAN', seal: true }, card: { en: 'a card number', hi: 'card number', seal: false }, aadhaar: { en: 'an Aadhaar number', hi: 'Aadhaar number', seal: false },
  tax: { en: 'a tax number', hi: 'tax number', seal: false }, code: { en: 'a one-time code or a PIN', hi: 'OTP ya PIN', seal: false }, password: { en: 'a password', hi: 'password', seal: false },
};
/** Danger, also by the name of a medicine that only the records know. Before a model is asked and before anything is filed. */
const alarming = (text: string, me: Me) => danger(text) || overdose(text, me.medicines);
/** What cannot be a medicine, because it is somebody, somewhere or something on the list. */
const namesOf = (me: Me): string[] => { const doses = new Set(me.medicines?.map((m) => m.id)); return [...me.people.flatMap((p) => [p.name, ...(p.also ?? [])]), ...me.places, ...me.open.filter((o) => !doses.has(o.id)).map((o) => o.name), ...(me.name ? [me.name] : [])]; };
const nearDose = (me: Me): boolean => { const near = me.here ?? me.last; return !!near && !!me.medicines?.some((m) => m.id === near.id); };
/** Our own limits, with what the records say is a medicine. */
const asked = (text: string, me: Me) => advice(text, me.medicines, namesOf(me), theirs(me)) ?? (nearDose(me) && /^(?:should|shall|can|could|may) i (?:skip|miss|move|double|stop|take|leave)\b.{0,12}\b(?:it|this|that|one)\b/i.test(text.trim()) ? 'take' as const : null);
const limited = (r: Reading, text: string, me: Me) => limit(r, text, { medicines: me.medicines, names: namesOf(me), near: nearDose(me), own: theirs(me) });
const nothing = (keep: string): Answer => ({ state: 'kept', keep, deeds: [], sent: [], uses: [] });

export async function turn(said: string, h: Hands): Promise<Answer> {
  const text = said.trim(), v = voiceFor(h.me.address, text), keep = blank(text), quiet = plainVoice(v);
  if (!text) return nothing('');
  if (alarming(text, h.me)) return care(keep, h, v);
  if (h.me.inCare) return { ...care(keep, h, v), line: joking(text) ? say('careJoke', {}, quiet) : whoWasTold(text) ? say('careNobodyTold', {}, quiet) : say('careKept', {}, quiet), ...(joking(text) ? { state: 'kept' as const, care: undefined } : {}) };

  const caught = sealed(text)[0];
  if (caught) {
    const k = SEALED[caught.kind], kind = v.lang === 'hi' ? k.hi : k.en;
    return { ...nothing(keep), state: 'stopped', line: say(k.seal ? 'sealedCaught' : 'secretCaught', { kind }, quiet), sealed: { name: kind, seal: k.seal } };
  }
  const more = h.me.asked && fillIn(text, h.me.asked, h); if (more) return commit([more], h, v, keep, []);

  const here = readHere(text, { open: h.me.open.map((o) => o.name), name: h.me.name, address: h.me.address, today: h.me.today });
  if (here?.tier === 'command' && !asked(text, h.me)) {
    if (here.address !== undefined) return { ...await commit([{ do: 'address', what: here.address, when: {} }], h, { ...v, address: here.address }, keep, []), address: here.address };
    // A page is the answer. Nothing is looked up for it, and nothing about it is asked of a model.
    if (here.opens && here.opens !== 'could') return { ...nothing(keep), state: 'done', line: say('hereItIs', {}, quiet), opens: here.opens };
    return { ...await carryOut(here, text, h, new Mask(h.me), v, keep, []), ...(here.opens ? { opens: here.opens } : {}) };
  }
  // Written on Notes. The page promises that nobody reads it before it is asked about, so it is filed here, whole, whatever it seems to say. A heavy word still brings the page with the numbers.
  if (h.me.noting && !asks(text)) { const a = await commit([{ do: 'note', what: text, when: {} }], h, quiet, keep, []); return doubtful(text) ? { ...care(keep, h, v), deeds: a.deeds, change: a.change } : { ...a, line: say('noteKept', {}, quiet) }; }
  if (text.length > LONGEST) return doubtful(text) ? care(keep, h, v) : commit([{ do: 'words', what: text.slice(0, 200), when: {} }], h, quiet, keep, []);   // a page of a journal, not a request

  const mask = new Mask(h.me), sent: Answer['sent'] = [], got = await understand(text, h, mask, sent);
  if ('reading' in got) return carryOut(got.reading, text, h, mask, v, keep, sent);
  // Nobody has read it, so nobody can say that a heavy word meant nothing. The page is shown, and the sentence is read when there is a connection.
  if (doubtful(text)) return { ...care(keep, h, v), sent, ...(got.why === 'leak' || got.why === 'doubt' || got.why === 'refused' ? {} : { again: true as const }) };
  if (got.why === 'leak') return { ...nothing(keep), line: say('notSentSafe', {}, quiet), sent };
  if (got.why === 'doubt') return { ...nothing(keep), sent, ...taskOrMoney(text, h, v) };

  // No model. Limits still hold, the shapes a phone can read are filed "as heard", and the rest waits.
  const later = got.why === 'refused' ? {} : { again: true as const };
  // Nothing may go to a model. What the phone can read alone is then the reading, and not a first guess at it: nobody will check it later.
  if (here && (got.why === 'unasked' || got.why === 'no' || got.why === 'alone') && !asked(text, h.me)) return carryOut(here, text, h, mask, v, keep, sent);
  if (asked(text, h.me)) return { ...await carryOut(limited({ acts: here?.acts ?? [], unsure: 'none' }, text, h.me), text, h, mask, v, keep, sent, true), ...later };
  if (here) return { ...await carryOut(here, text, h, mask, v, keep, sent, true), provisional: true, ...later };
  const weighing = await bare(text, h, mask, v, keep, sent); if (weighing) return { ...weighing, ...later };
  return { ...nothing(keep), line: without(got.why, h, v), sent, ...later };
}

/** One short question, by its mark or by how it opens. Anything else that is written on Notes is a note, also a page of a diary that ends in a question. */
const asks = (text: string) => text.length <= 200 && !/[.!?\n]\s*\S/.test(text) && (/\?$/.test(text) || /^(what|when|where|who|how (much|many|often|long)) (did|do) i\b/i.test(text));

/** Read again a sentence that was kept or filed without a model. The clock in `h.me` is the one from when it was said. */
export async function again(said: string, before: { change?: string; deeds: Deed[] }, h: Hands): Promise<Answer | null> {
  const text = said.trim(), v = voiceFor(h.me.address, text), keep = blank(text); if (alarming(text, h.me)) return care(keep, h, v);
  const mask = new Mask(h.me), sent: Answer['sent'] = [], got = await understand(text, h, mask, sent); if (!('reading' in got)) return null;
  const { reading } = got;
  if (!before.change) return carryOut(reading, text, h, mask, v, keep, sent);
  if (reading.acts.some((a) => a.do === 'care' || tooMany(a, text, h.me.medicines, namesOf(h.me)))) return care(keep, h, v);
  const plan = await resolve(reading, text, h, mask, v, sent);
  // Filed as heard, and read the same way now: there is nothing to say. A question is not worth raising either, because the first reading still stands.
  if (!plan.deeds.length || plan.question || same(before.deeds, plan.deeds)) return null;
  const done = await h.commit(plan.deeds, before.change), quiet = plainVoice(v), tell = (d: Deed[]) => d.map((x) => described(x, h, v)).join('; ');
  return { ...nothing(keep), state: 'done', line: say('rereadChanged', { before: tell(before.deeds), after: tell(plan.deeds) }, quiet), deeds: plan.deeds, change: done.change, sent };
}
const same = (a: Deed[], b: Deed[]) => { const key = (d: Deed) => JSON.stringify([d.do, d.money, d.measure?.text, d.when, d.id, d.who?.name, d.money ? '' : d.what.toLowerCase()]); return a.map(key).sort().join() === b.map(key).sort().join(); };

/** An option of a question was tapped. `before`: the change this sentence made already, which an option may take the place of. */
export async function settle(o: Option, said: string, h: Hands, before?: string): Promise<Answer> {
  const v = voiceFor(h.me.address, said), keep = blank(said);
  if (o.pending) return ask(o.pending, v, { ...nothing(keep), state: 'asking' });
  if (o.stands) return { ...nothing(keep), state: 'done', line: say('noted', {}, plainVoice(v)) };
  return o.deeds?.length ? commit(o.deeds, h, v, keep, [], o.instead ? before : undefined) : { ...nothing(keep), line: say('kept', {}, plainVoice(v)) };
}

// ---- Asking the model

/** What they call their own things and people. Money put into one of these is no investment to be picked. */
const theirs = (me: Me): string[] => [...(me.own ?? []), ...me.places, ...me.people.flatMap((x) => [x.name, ...(x.also ?? [])])];
const LOOSE_ID = /(?<![\p{L}\p{N}])(?:p|n|place|amount)\d{1,2}(?![\p{L}\p{N}])/gu;                             // a stand-in in small letters would be shown as it is
/** A sentence as acts, with names put back and our limits applied. The evaluation set scores exactly this. */
export async function understand(text: string, h: Hands, mask: Mask, sent: Answer['sent']): Promise<{ reading: Reading } | { why: Why | 'leak' | 'doubt' }> {
  const said = mask.hide(text.replace(/\s*[\n\r\u2028\u2029]+\s*/g, ' / ')), before = h.me.last ? mask.hide(h.me.last.text.replace(/\s+/g, ' ')).slice(0, 300) : '';
  const now = `${new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${h.me.now}:00Z`))} at ${h.me.now.slice(11, 16)}`;
  const r = await sender(h, sent)('understand', { now, hours: mask.hide(h.me.hours).slice(0, 80), currency: h.me.currency, people: mask.legend().slice(0, 600), ...(before ? { before } : {}), said: said.slice(0, LONGEST) });
  if (!r.ok) return { why: r.why };
  const raw = toReading(r.out); if (!raw) return { why: 'doubt' };
  const bad: string[] = [], acts: Act[] = [], shown = { ...raw, acts: raw.acts.map((a) => { const o = { ...a }; for (const f of ['what', 'gloss', 'who', 'amount'] as const) { const s = mask.show(o[f]); if (s.bad.length || (s.text.match(LOOSE_ID) ?? []).some((x) => !text.toLowerCase().includes(x))) bad.push('a stand-in nobody made'); o[f] = s.text; } return o; }) };
  const money = unasked(pushed(sold(owed(settleAmount(shown, text, h.me.currency), text), text, h.me.currency), text), text, h.me.currency);
  const reading = ticked(lastDay(fever(leftOver(money, text, h.me.currency), text), text, h.me.today), text, h.me.open.map((o) => o.name), h.me.currency);
  for (const a of reading.acts) {
    // An amount that was not said now is taken out: copied from the last sentence, or worked out in a model's head. A row that needs one then asks for it.
    const o = heard(a, text, h.me.currency) ? a : { ...a, amount: '' };
    // One appointment read twice, once for each half of a name, is one appointment.
    if (o.amount && reading.unsure === 'amount') reading.unsure = 'none';                                    // it was said, and code could read it
    if (!acts.some((b) => ['event', 'task'].includes(o.do) && b.do === o.do && b.what === o.what && b.day === o.day && b.time === o.time)) acts.push(o);
  }
  return bad.length ? { why: 'doubt' } : { reading: limited({ acts: acts.length ? acts : [act('words', { what: text })], unsure: acts.some((a) => a.do === 'cannot') || !acts.some((a) => isWrite(a.do)) ? 'none' : reading.unsure }, text, h.me) };
}
/** The only door out. It reads the finished request once more, and writes down what went. */
function sender(h: Hands, sent: Answer['sent']): (job: JobName, input: Input) => Promise<Reply | { ok: false; why: 'leak' }> {
  return async (job, input) => { const text = written(job, input); if (leaks(text, h.me).length) return { ok: false, why: 'leak' }; const r = await h.send(job, input); if (r.ok || r.why === 'broken' || r.why === 'refused' || r.why === 'late') sent.push({ job, text }); return r; };
}
const forWords = (h: Hands, sent: Answer['sent']): Send => async (job, input) => { const r = await sender(h, sent)(job, input); return r.ok ? r : { ok: false, why: r.why === 'leak' ? 'broken' : r.why }; };

/** Why a sentence that is kept is not read yet, in one line. */
export function without(why: Why, h: Hands, v: Voice): string {
  const quiet = plainVoice(v);
  switch (why) {
    case 'offline': return say('offline', {}, quiet);
    case 'late': return say('slow', {}, quiet);
    case 'limit': return say('readingsUsed', { time: fresh(h) }, quiet);
    case 'resting': return say('resting', {}, quiet);
    case 'old': return say('tooOld', {}, quiet);
    case 'refused': case 'broken': return say('failed', {}, quiet);
    case 'unasked': return say('unasked', {}, quiet);
    case 'no': return say('saidNo', {}, quiet);
    case 'alone': return say('alone', {}, quiet);
  }
}
/** The day's allowance is counted from midnight UTC. In India that is half past five in the morning. */
const fresh = (h: Hands) => h.f.clock(wallAt((Math.floor(instant(h.me.now, h.me.zone) / 864e5) + 1) * 864e5, h.me.zone));

// ---- From acts to deeds

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const thisOne = (v: Voice) => (v.lang === 'hi' ? 'yeh' : 'this');
interface Plan { deeds: Deed[]; queries: Query[]; cannot: Act[]; question?: NonNullable<Answer['question']>; asksMedicine?: true; line?: string; undo?: true; now?: true; help?: Act }
const IT = /^(it|that|this|this one|that one|the last one|isko|ise|usko|use|woh|wo|yeh|ye|isse|eso|isso)?$/i;

/** "I took it", "I skipped it", with nothing before it: about the medicine that is due, if one is, and about nothing else. */
const ALONE = /^(?:yes,? )?(?:i )?(?:have |just |already )*(?:took|taken|skipped|missed|didn['’]?t take|did not take|haven['’]?t taken) (?:it|them)(?: (?:now|just now|already|today|yet))?[.!]*$/i;
const WHOSE = new Set<Deed['do']>(['spend', 'receive', 'lend', 'borrow', 'remember']);
async function resolve(r: Reading, said: string, h: Hands, mask: Mask, v: Voice, sent: Answer['sent']): Promise<Plan> {
  const p: Plan = { deeds: [], queries: [], cannot: [] }, unsure = { is: r.unsure };
  // One question at a time. A second thing that cannot be filed waits in the words, which are kept.
  const wonder = (text: string, options: Option[], pending?: Pending) => { p.question ??= { text, options, ...(pending ? { pending } : {}) }; };
  for (const x of r.acts) {
    // A tablet at eight, with no day, is every day's. The line says so, and Undo takes it back.
    const drug = x.do === 'task' || x.do === 'event' ? doseIn(x, h.me.medicines, namesOf(h.me)) : undefined, a = drug && x.time && !x.day && !x.repeat && !/\b(once|now|again|next|just this|this (morning|evening)|abhi)\b/i.test(said) ? { ...x, repeat: 'daily' } : x;
    const { when, bad } = resolveWhen(a, { today: h.me.today, now: h.me.now, said }), money = a.do === 'log' || a.do === 'track' ? null : a.amount ? parseAmount(a.amount, h.me.currency) : null;
    const same = a.who && h.me.people.find((x) => [x.name, ...(x.also ?? [])].some((n) => n.toLowerCase() === a.who.toLowerCase())), named = same ? [same] : a.who ? begins(h.me, a.who) : [], person = named.length === 1 ? named[0] : undefined, who = a.who ? { who: { name: a.who, ...(person ? { id: person.id } : {}) } } : {};
    const base = { what: a.what, ...(a.gloss ? { gloss: a.gloss } : {}), ...who, ...(money ? { money } : {}), when };
    if (a.do === 'undo') { p.undo = true; continue; }
    if (a.do === 'plan_now') { p.now = true; continue; }
    if (a.do === 'help') { p.help = a; continue; }
    if (a.do === 'cannot') { p.cannot.push(a); continue; }
    if (a.do === 'choice' || a.do === 'ask_records' || a.do === 'ask_words' || a.do === 'ask_known') { p.queries.push({ do: a.do, said, ...base }); continue; }
    if (a.do === 'plan_day' || a.do === 'plan_week') { p.deeds.push({ do: a.do, ...base }); continue; }
    if (a.do === 'care' || !isWrite(a.do)) continue;
    const d: Deed = { do: a.do, ...base, ...(a.repeat ? { repeat: a.repeat as Deed['repeat'] } : {}) };
    // A medicine is filed as one at once: it rings twice, shows no name and no plan touches it. It gets an hour if none was said, or it would never ring.
    if (drug && !bad && (d.repeat || when.day)) {
      const plain = { ...d, when: { ...when } }, given = r.acts.filter((q) => (q.do === 'task' || q.do === 'event') && q.what === a.what).length > 1, times = when.at || given || !d.repeat ? undefined : timesADay(said);
      let at = doseAt(when, said); const now = h.me.now.slice(11, 16); if (!when.at && !d.repeat && when.day === h.me.today && h.me.now.slice(0, 10) === h.me.today && at <= now) at = `${now < '23:00' ? String(+now.slice(0, 2) + 1).padStart(2, '0') : '23'}:${now < '23:00' ? '00' : '59'}` as typeof at;
      for (const t of times ?? [at]) p.deeds.push({ ...d, do: 'task', dose: drug.name, when: { ...when, at: t } });
      if (!drug.sure && !p.question) { p.asksMedicine = true; wonder(say('isMedicine', { thing: cap(drug.name) }, plainVoice(v)), [{ key: 'yes', label: say('yesMedicine', {}, v), stands: true }, { key: 'no', label: say('noMedicine', {}, v), deeds: [plain], instead: true }]); }
      continue;
    }
    // The record says what is a medicine, so what is marked, moved or left out is looked for among the medicines first, and by its own name.
    const meds = h.me.medicines ?? [], it = IT.test(d.what.trim()) && !d.who ? meds.find((m) => m.id === (h.me.here ?? h.me.last)?.id) : undefined, dose = !meds.length || !['log', 'move', 'done', 'drop'].includes(d.do) ? undefined : it ? { m: it, name: it.name } : d.do === 'log' && ALONE.test(said.trim()) ? { name: '' } : (d.do === 'move' || d.do === 'drop') && !spokenOf(said, meds, nearDose(h.me)) ? undefined : marked({ ...d, ...(a.amount ? { measure: parseMeasure(a.amount) ?? { text: a.amount } } : {}) }, said, meds);
    if (dose) {
      const m = dose.m, day = d.do === 'log' || d.do === 'done' ? (when.day && when.day < h.me.today ? when.day : h.me.today) : when.day;
      if (!m && d.do !== 'log' && d.do !== 'done') { const each = meds.filter((o, i) => meds.findIndex((q) => q.name === o.name) === i).slice(0, 5); wonder(say('whichOne', {}, v), each.map((o, i) => ({ key: `o${i + 1}`, label: o.name, deeds: [{ ...d, id: o.id, dose: o.name, what: o.name, when: d.do === 'drop' && !ended(said) ? { ...when, day: day ?? h.me.today } : when }] }))); continue; }
      const named = m ? { id: m.id, dose: m.name, what: m.name } : { dose: '', what: ALONE.test(said.trim()) ? 'it' : d.what };
      if (d.do === 'move') {
        // Today's dose tomorrow is one left out and one doubled. That is nobody's to arrange but a pharmacist's.
        if (m!.daily && (when.week || when.month || (when.day && when.day !== h.me.today))) { p.cannot.push(act('cannot', { what: 'medical', gloss: 'take' })); continue; }
        if (!Object.keys(when).length) { wonder(say('whichDay', { thing: m!.name }, v), [], { deed: { ...d, ...named }, need: 'day' }); continue; }
        p.deeds.push({ ...d, ...named }); continue;
      }
      if (d.do === 'drop') { p.deeds.push({ ...d, ...named, when: ended(said, m) && !when.day ? when : { ...when, day: day ?? h.me.today } }); continue; }
      const left = leftOut(said, m); if (!left && d.do === 'done' && ended(said, m)) { p.line = say('couldNotFile', {}, plainVoice(v)); continue; }   // "finished with it" may be the tablet or the whole course, and a wrong tick would silence a ring
      if (left || d.do === 'done' || tookIt(said, m) || unnamed(d.what)) { p.deeds.push({ ...d, ...named, do: 'log', ...(left ? { left: true as const } : {}), when: { ...when, day } }); continue; }
    }
    switch (d.do) {
      case 'spend': case 'receive': case 'lend': case 'borrow':
        d.when = when.day || bad ? when : { ...when, day: h.me.today };
        if (!money) { wonder(say('howMuch', {}, v), [], { deed: d, need: 'amount' }); continue; }
        if ((d.do === 'lend' || d.do === 'borrow') && !d.who && unsure.is === 'who') { wonder(say('whoWasIt', {}, v), [], { deed: d, need: 'who' }); continue; }
        break;
      case 'log': if (!a.amount && leftOut(said) && !leftOut(d.what) && (unnamed(d.what) || doseIn({ ...a, what: `take ${d.what}`, time: '08:00' }, meds)?.sure)) d.what = said;   // a medicine that is not on record, and was not taken
        d.when = when.day || bad ? when : { ...when, day: h.me.today }; if (a.amount) { const m = parseMeasure(a.amount); if (m) d.measure = m; else { const held = parseAmount(a.amount, h.me.currency); if (held) d.money = held; } } break;   // "the trip fund has ₹20,000" is a reading too
      case 'goal': { const m = goalIn(a, said); if (m) { d.measure = m; delete d.money; } break; }
      case 'event': if (!when.day && !when.week && !when.month && !bad) d.do = 'task'; break;                 // no day to stand in: it waits with the tasks
      case 'move': case 'done': case 'drop': case 'correct': case 'forget': {
        // A search is loose, and "thyroid test" is near "Thyroid tablet". A medicine is changed only when it was named.
        const near = await target(d, h, mask, sent), found = IT.test(d.what.trim()) || d.do === 'correct' ? near : near.filter((n) => !meds.some((m) => m.id === n.id));
        if (found.length === 1 && near.length > 1) { wonder(say('whichOne', {}, v), [{ key: 'o1', label: found[0].name, deeds: [{ ...d, id: found[0].id, what: found[0].name }] }, { key: 'leave', label: say('leaveIt', {}, v) }]); continue; }
        if (found.length > 1) {
          const options = found.slice(0, 5).map((n, i) => ({ key: `o${i + 1}`, label: n.note ? `${n.name}, ${n.note}` : n.name, deeds: [{ ...d, id: n.id, what: d.do === 'correct' ? d.what : n.name }] }));
          wonder(found.length === 2 && options[0].label !== options[1].label ? say('whichOfTwo', { a: options[0].label, b: options[1].label }, plainVoice(v)) : say('whichOfMany', { n: String(found.length) }, plainVoice(v)), options); continue;
        }
        if (!found.length) { missing(d, h, v, wonder, p); continue; }
        d.id = found[0].id; if (d.do !== 'correct') d.what = found[0].name;
        if (d.do === 'move' && !Object.keys(when).length && !bad) { wonder(say('whichDay', { thing: d.what }, v), [], { deed: d, need: 'day' }); continue; }
        // The one act nothing brings back, so it asks before and not after.
        if (d.do === 'forget') { wonder(say('forgetForGood', { thing: cap(d.what) }, plainVoice(v)), [{ key: 'forget', label: say('forgetIt', {}, v), deeds: [d] }, { key: 'keep', label: say('keepIt', {}, v) }]); continue; }
      }
    }
    if (bad) { wonder(say('whichDay', { thing: d.what || thisOne(v) }, v), [], { deed: d, need: 'day' }); continue; }
    // Two people it could be, and it matters who: money, or a fact about somebody. For the rest the words are enough, and nobody is tied to them.
    if (named.length > 1 && WHOSE.has(d.do)) { wonder(named.length === 2 ? say('whoOfTwo', { a: named[0].name, b: named[1].name }, plainVoice(v)) : say('whoWasIt', {}, v), named.slice(0, 5).map((x, i) => ({ key: `o${i + 1}`, label: x.name, deeds: [{ ...d, who: { name: x.name, id: x.id } }] }))); continue; }
    // Read here, with nobody to check it: what the words leave open is asked, with both answers to tap.
    if ('tier' in r && (d.do === 'event' || d.do === 'task') && !d.repeat && when.day) {
      const at = (w: Deed['when']): Deed => ({ ...d, when: { ...w } }), today = h.me.today, now = h.me.now.slice(11, 16), weekday = a.day === WEEKDAYS[dow(today)];
      if (weekday && !/\bnext\b/i.test(said) && h.me.now.slice(0, 10) === today && (when.at ? when.at > now : now < '18:00')) {
        const days = [today, addDays(today, 7)]; wonder(say('whichDay', { thing: inSentence(d.what) }, v), days.map((day, i) => ({ key: i ? 'next' : 'today', label: i ? cap(h.f.day(day, { from: today, long: true })) : say('todayWord', {}, v), deeds: [at({ ...when, day })] })), { deed: d, need: 'day' }); continue;
      }
      const both = when.at && eitherHour(d.what, when.at, said); if (both && (when.day > today || both[0] > now)) { wonder(say('whichHour', { a: h.f.clock(both[0]), b: h.f.clock(both[1]) }, v), both.map((x, i) => ({ key: i ? 'evening' : 'morning', label: h.f.clock(x), deeds: [at({ ...when, at: x as typeof when.at })] }))); continue; }
    }
    if (!d.what && ['task', 'event', 'log', 'track', 'goal', 'remember', 'note', 'words'].includes(d.do)) d.what = said;
    p.deeds.push(d);
  }
  if (r.unsure === 'meaning' && !p.question && !p.deeds.length && !p.queries.length) p.question = taskOrMoney(said, h, v).question;
  return p;
}

/** Which record is meant. "It" is what they are looking at, or what the last sentence changed. */
async function target(d: Deed, h: Hands, mask: Mask, sent: Answer['sent']): Promise<Named[]> {
  const words = d.what.trim(), near = h.me.here ?? h.me.last;
  if (d.do === 'correct') return near ? [h.me.last ?? near] : [];                                              // what it is now, not what it is called
  if (IT.test(words) && !d.who) return near ? [near] : [];
  const among = d.do === 'forget' ? 'known' : 'open', query = [words, d.who?.name].filter(Boolean).join(' '); let found = await h.find(query, among);
  if (!found.length && d.gloss) found = await h.find(d.gloss, among);
  if (!found.length && d.do === 'forget') found = await h.find(query, 'entry');
  if (found.length || d.do === 'forget' || !h.me.open.length) return found;
  const own = new Set(h.me.medicines?.map((m) => m.id)), titles = h.me.open.filter((o) => !own.has(o.id)).slice(0, 20); if (!titles.length) return []; const r = await sender(h, sent)('match_thing', { words: mask.hide(d.gloss ? `${query} (${d.gloss})` : query).slice(0, 200), things: lines(titles.map((t, i) => `T${i + 1} ${mask.hide(t.name).slice(0, 100)}`), 1600) });
  const id = r.ok ? (r.out as { id?: unknown })?.id : ''; const t = typeof id === 'string' && /^T\d+$/.test(id) ? titles[+id.slice(1) - 1] : undefined; return t ? [t] : [];
}
function missing(d: Deed, h: Hands, v: Voice, wonder: (t: string, o: Option[]) => void, p: Plan): void {
  const words = (IT.test(d.what.trim()) ? '' : d.what) || d.who?.name || '';
  if (!words || d.do === 'correct') { const own = new Set(h.me.medicines?.map((m) => m.id)), open = h.me.open.filter((o) => !own.has(o.id)).slice(0, 5); if (d.do !== 'correct' && open.length) wonder(say('whichOne', {}, v), open.map((n, i) => ({ key: `o${i + 1}`, label: n.note ? `${n.name}, ${n.note}` : n.name, deeds: [{ ...d, id: n.id, what: n.name }] }))); else p.line = say('couldNotFile', {}, plainVoice(v)); return; }
  if (d.do === 'move' || d.do === 'done') wonder(say('noSuchThing', { words }, v), [{ key: 'add', label: say('addIt', {}, v), deeds: [{ ...d, do: d.do === 'move' ? 'task' : 'done' }] }, { key: 'leave', label: say('leaveIt', {}, v) }]);
  else p.line = say('notOnList', { words }, plainVoice(v));
}
function taskOrMoney(said: string, h: Hands, v: Voice): { state: 'asking'; question: NonNullable<Answer['question']> } {
  const what = said.slice(0, 200), spend: Deed = { do: 'spend', what, when: { day: h.me.today } };
  return { state: 'asking', question: { text: say('taskOrMoney', {}, plainVoice(v)), options: [
    { key: 'task', label: say('aTask', {}, v), deeds: [{ do: 'task', what, when: {} }] }, { key: 'money', label: say('someMoney', {}, v), pending: { deed: spend, need: 'amount' } }, { key: 'words', label: say('onlyWords', {}, v) }] } };
}
function ask(p: Pending, v: Voice, base: Answer): Answer {
  const text = p.need === 'amount' ? say('howMuch', {}, v) : p.need === 'who' ? say('whoWasIt', {}, v) : say('whichDay', { thing: p.deed.what || thisOne(v) }, v);
  return { ...base, state: 'asking', question: { text, options: [], pending: p } };
}
/** The last turn asked for one thing, and this is it: "450", "Saturday", "Kiran". Anything longer is a new sentence. */
function fillIn(text: string, p: Pending, h: Hands): Deed | undefined {
  const t = text.replace(/[.!]+$/, '').trim();
  if (p.need === 'amount') { const money = parseAmount(t, h.me.currency); return money && money.minor < 10 ** (12 + decimals(money.currency)) ? { ...p.deed, money } : undefined; }
  if (p.need === 'who') return /^[\p{L}\p{M}][\p{L}\p{M}.' -]{1,30}$/u.test(t) && t.split(' ').length <= 2 ? { ...p.deed, who: { name: t, ...((x) => (x ? { id: x.id } : {}))(h.me.people.find((x) => x.name.toLowerCase() === t.toLowerCase())) } } : undefined;
  const day = t.toLowerCase().replace(/^(on|this) /, '').replace(/^next /, 'next-').replace(/^aaj$/, 'today'), w = resolveDay(day, h.me.today); return w && Object.keys(w).length ? { ...p.deed, when: { ...p.deed.when, ...w } } : undefined;
}

// ---- Doing it

async function carryOut(r: Reading, said: string, h: Hands, mask: Mask, v: Voice, keep: string, sent: Answer['sent'], heard = false): Promise<Answer> {
  if (r.acts.some((a) => a.do === 'care' || tooMany(a, said, h.me.medicines, namesOf(h.me)))) return { ...care(keep, h, v), sent };
  const p = await resolve(r, said, h, mask, v, sent), quiet = plainVoice(v), first = p.cannot[0], base = { ...nothing(keep), sent };
  if (p.undo && !p.deeds.length) return { ...base, state: 'done', line: await h.undo() ? say('undone', {}, quiet) : say('nothingToUndo', {}, quiet) };
  if (heard) for (const d of p.deeds) d.heard = true;
  const refusal = first && refuse(first, p.deeds, h, first.what === 'medical' ? quiet : v);
  let a: Answer = p.deeds.length ? await commit(p.deeds, h, tender(said) ? quiet : v, keep, sent) : { ...base, line: p.line };
  if (refusal) a = { ...a, state: 'done', line: refusal };
  if (p.question) return { ...a, state: 'asking', question: p.question, line: refusal ?? (p.asksMedicine && p.deeds.length ? a.line : p.deeds.length ? say('alsoKept', {}, quiet) : undefined) };
  // A goal is kept at once, and asks for the one thing that makes it a line: how much.
  const aim = heard ? undefined : p.deeds.find((d) => d.do === 'goal' && !d.money && !d.measure);
  if (aim && !p.queries.length) return { ...a, state: 'asking', question: { text: say('goalNoAmount', { thing: cap(aim.what) }, quiet), options: [], pending: { deed: aim, need: 'amount' } } };
  if (p.queries.length) return answerIt(p.queries, said, h, mask, v, a, heard, first?.what === 'invest' ? refusal : undefined);
  if (p.now) return { ...a, state: 'done', line: a.change ? a.line : undefined, opens: 'whatNow' };
  if (p.help && !p.deeds.length && !refusal) return p.help.what === 'ai' || /\b(ai|bot|human|person|real|robot)\b/i.test(said) ? { ...a, state: 'done', line: say('iAmSoftware', {}, quiet) } : { ...a, state: 'done', line: say('couldSay', {}, quiet), opens: 'could' };
  if (!a.line) a.line = say(p.deeds.length ? 'noted' : 'kept', {}, quiet);
  return a;
}

async function commit(deeds: Deed[], h: Hands, v: Voice, keep: string, sent: Answer['sent'], instead?: string): Promise<Answer> {
  const done = await h.commit(deeds, instead), base: Answer = { ...nothing(keep), state: 'done', deeds, change: done.change, sent }, plans = deeds.find((d) => d.do === 'plan_day' || d.do === 'plan_week');
  if (!plans) return { ...base, line: confirm(deeds, h, v) };
  const n = done.placed ?? 0, left = done.left ?? 0;
  return { ...base, opens: 'planned', line: left ? say('placedNotAll', { n: count(n, v.lang), left: count(left, v.lang) }, v) : n ? say('placed', { n: count(n, v.lang) }, v) : say('nothingToPlace', {}, v) };
}

function care(keep: string, h: Hands, v: Voice): Answer {
  return { ...nothing(keep), state: 'care', line: say('care', {}, plainVoice(v)), care: careScreen(h.me.country, h.me.chosen) };
}

function refuse(a: Act, deeds: Deed[], h: Hands, v: Voice): string {
  const task = deeds.find((d) => d.do === 'task' || d.do === 'event'), when = task ? whenText(task.when, h, v) : '';
  switch (a.what.toLowerCase()) {
    case 'pay': return when ? say('payTask', { when }, v) : say('pay', {}, v);
    case 'book': return when ? say('bookTask', { when }, v) : say('book', {}, v);
    case 'message': return a.who ? say('message', { who: cap(a.who) }, v) : say('messageBare', {}, v);
    case 'medical': return say(a.gloss === 'take' ? 'medicine' : 'meaning', {}, v);
    case 'invest': return say('invest', {}, v);
    case 'forecast': return say('forecast', {}, v);
    case 'share': return say('cannotShare', {}, v);
    default: return say('cannotYet', {}, v);
  }
}

// ---- Weighing and looking up

async function answerIt(q: Query[], said: string, h: Hands, mask: Mask, v: Voice, a: Answer, heard: boolean, refusal?: string): Promise<Answer> {
  const choice = q.find((x) => x.do === 'choice'), quiet = plainVoice(v), send: Send = heard ? async () => ({ ok: false, why: 'offline' }) : forWords(h, a.sent);
  /** Why there is no worded answer, said once, when it is not simply slow. */
  const reason = (why: string | undefined): string | undefined => (why === 'limit' ? say('wordsUsed', { time: fresh(h) }, v) : why === 'resting' ? say('restingWords', {}, quiet) : undefined);
  if (choice) {
    const w = await h.futures(choice); if (!w) return { ...a, state: 'done', line: refusal ?? say('nothingToWeigh', {}, quiet) };
    h.step({ state: 'choosing' });
    // What an investment would cost is shown, and nobody words it as a choice of ours: the line says that Vidura picks none.
    const o = await weigh(said, w, h, mask, refusal ? async () => ({ ok: false, why: 'offline' }) : send, v);
    return { ...a, state: 'choosing', line: refusal ?? reason(o.why) ?? o.line, order: { lead: o.lead, yes: o.yes, no: o.no, ...(o.quote && w.earlier ? { quote: w.earlier.id } : {}) }, uses: w.earlier && o.why === undefined ? [w.earlier.id] : [] };
  }
  const seen: Looked = { found: [], sums: [], missing: [] }, words = q[0].what || said, any = () => seen.found.length || seen.sums.length;
  const look = async (x: Query) => { const l = await h.look(x); seen.found.push(...l.found); seen.sums.push(...l.sums); seen.missing.push(...l.missing); seen.dose ??= l.dose; };
  for (const x of q) await look(x);
  // Whether a tablet was taken is the most dangerous sentence Vidura says, so no model says it.
  if (seen.dose) return { ...a, state: 'done', line: seen.dose.is === 'taken' ? say('taken', { time: h.f.clock(seen.dose.at) }, quiet) : seen.dose.is === 'unmarked' ? say('notMarked', {}, quiet) : say('notDueYet', { time: h.f.clock(seen.dose.at) }, quiet) };
  if (!any() && !seen.missing.length) {
    const r = await send('widen_search', { question: mask.hide(said.replace(/\s+/g, ' ')).slice(0, 400) }), other = r.ok ? (r.out as { words?: unknown })?.words : [];
    const more = Array.isArray(other) ? other.filter((x): x is string => typeof x === 'string' && /^[\p{L}\p{M}'-]{2,30}$/u.test(x)).slice(0, 6) : []; if (more.length) await look({ ...q[0], what: more.join(' ') });
  }
  if (!any()) return { ...a, state: 'done', line: seen.missing.length ? say('gap', { days: [...new Set(seen.missing.map((m) => gap(m, h.me.today, { lang: v.lang, country: h.me.country }).text))].join(', ') }, quiet) : say('foundNothing', { words }, quiet) };
  h.step({ state: 'done', show: seen.found.map((f) => f.id) });
  const o = await recall(said, seen, h, mask, send, v), told = o.none && !o.show.length && !seen.sums.length;
  return { ...a, state: 'done', line: reason(o.why) ?? (told ? say('foundNothing', { words }, quiet) : o.line), show: o.show, uses: a.sent.some((s) => s.job === 'recall') ? seen.found.slice(-30).map((f) => f.id) : [] };
}

const SHOULD = /^(?:should i|shall i|can i|could i|is it (?:ok|okay|fine) if i|kya (?:main|mai) )\s*(.{3,80}?)\s*(today|tonight|tomorrow|on \w+day)?\s*\?$/i;
/** "Should I go to the film tonight?" with no connection. The phone can still work out both futures if it knows the thing. */
async function bare(said: string, h: Hands, mask: Mask, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer | null> {
  const m = said.match(SHOULD); if (!m) return null;
  const w = resolveDay((m[2] ?? '').toLowerCase().replace(/^on /, ''), h.me.today) ?? {}, q: Query = { do: 'choice', what: m[1], when: w, said }, known = await h.futures(q);
  return known ? answerIt([q], said, { ...h, futures: async () => known }, mask, v, { ...nothing(keep), sent }, true) : null;
}
