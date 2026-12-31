// The answer to one sentence. The words are there at once; what they became, and what Vidura says, arrive under them.

import { onlyGoogle } from '../../google-on.ts';
import { type Signal, signal, useSignal } from '@preact/signals';
import type { Command, Done, FutureCard, Go, Out, Row, Turn } from '@vidura/engine';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { DifferentAnswer } from '../../parts/different.tsx';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Futures } from '../../parts/futures.tsx';
import { LockIcon } from '../../parts/icons.tsx';
import { LetRing, MakeTask, MayGo, NoRing, Older } from '../../parts/leave.tsx';
import { To } from '../../parts/link.tsx';
import { OfferCard, offering, useAsks } from '../../parts/offer.tsx';
import { DayRow, ListRow, NowRow, Rows, SleepBand } from '../../parts/rows.tsx';
import { Button, Card, FootNote, StillTested, Pair, Said, Undo, useInPlace, useRefused, Voice } from '../../parts/words.tsx';
import { back, go, place } from '../../router.ts';
import { mayBeSeen, thereNow } from '../../phone.ts';
import { answers, bar, onItsWay, putAway, show, shut } from '../../say/say.ts';
import { focusSay, offer } from '../../say/say-bar.tsx';
import { useLock } from '../keys/gate.tsx';
import { ForAdults, WentWrong } from '../you/makers.tsx';
import { opens } from '../left.ts';
import { LookAhead } from './ahead.tsx';

/** Runs a choice made on this page. If it leads somewhere, the page follows. */
async function decide(c: Command) {
  const d = await run(c);
  if (d.line) announce(d.line);
  if (d.ok && d.go) go(d.go);
  return d;
}

/** Says that it is being read, but only if reading takes a second. */
function Reading() {
  const slow = useSignal(false);
  useEffect(() => { const t = setTimeout(() => { slow.value = true; }, 1000); return () => clearTimeout(t); }, []);
  return slow.value ? <p class="reading" role="status">{COPY.reading}</p> : null;
}

function Changed({ change }: { change: string }) {
  const v = useView('changed', { change });
  if (!v) return null;
  return (
    <>
      <div class="day">
        <ol role="list" class="rows plain">{v.now && <NowRow at={v.now} />}{v.rows.map((r) => <DayRow key={r.id} row={r} when={COPY.today} />)}</ol>
        {v.sleepAfter && <SleepBand parts={[v.sleepAfter.text, v.sleepAfter.note]} />}
      </div>
      {v.moved && <section class="gutter moved"><h2 class="label">{v.moved.title}</h2><Rows>{v.moved.rows.map(({ time: _, ...r }) => <ListRow key={r.id} row={r} />)}</Rows></section>}
    </>
  );
}

function Planned({ change }: { change: string }) {
  const v = useView('planned', { change }), chosen = useSignal<{ change: string; name: string; line: string } | undefined>(undefined), refused = useRefused();
  if (!v) return null;
  const answer = async (row: Row, f: FutureCard) => { const d = refused.told(await run({ do: 'answer', id: row.id, key: f.key })); if (d.ok && d.change) chosen.value = { change: d.change, name: row.name, line: d.line ?? f.label }; };
  return (
    <>
      <section class="gutter placed"><h2 class="label">{v.title}</h2><Rows>{v.placed.map(({ note: day, ...r }) => <ListRow key={r.id} row={r} lead={day} />)}</Rows></section>
      {v.out.map(({ row, futures }) => (
        <Card key={row.id} label={row.name}>
          <div class="card-head"><h2>{row.name}</h2>{row.right && <span class="cost">{row.right}</span>}</div>
          {row.note && <p class="second">{row.note}</p>}
          <Futures futures={futures} size="small" lead onChoose={(key) => void answer(row, futures.find((f) => f.key === key)!)} />
        </Card>
      ))}
      {chosen.value && <Card label={chosen.value.name}><h2>{chosen.value.name}</h2><p class="second">{chosen.value.line}</p><Undo key={chosen.value.change} change={chosen.value.change} /></Card>}
      {refused.line && <div class="gutter">{refused.line}</div>}
      <div class="gutter"><Undo change={change} label={v.undo} look="text" /></div>
    </>
  );
}

/** The line of "What now?" is counted from the clock, so it comes with the view and not with the answer. */
function NowLine() {
  const line = useView('whatNow', {})?.line;
  useEffect(() => { if (line) announce(line); }, [line]);
  return line ? <Voice heading>{line}</Voice> : null;
}

function WhatNow() {
  const v = useView('whatNow', {});
  if (!v) return null;
  const lead = (words: string, look: string) => <span class={look}>{words}</span>;
  return (
    <>
      <Card><ul role="list" class="rows ruled in-card what-now">
        {v.can.map((r, i) => <ListRow key={r.id} row={r} lead={lead(i ? COPY.thenThis : COPY.nowThis, 'is-plan')} />)}
        {v.shut.map((r) => <ListRow key={r.id} row={{ ...r, tone: 'done' }} lead={lead(COPY.notToday, 'is-quiet')} />)}
      </ul></Card>
      {v.left && <FootNote>{v.left}</FootNote>}
    </>
  );
}

/** What stands under an answer about a group comes with the pages of groups. */
type OfGroups = typeof import('../groups/groups.tsx');
const ofGroups = signal<OfGroups | undefined>(undefined);
const useGroups = () => { useEffect(() => { if (!ofGroups.value) import('../groups/groups.tsx').then((m) => { ofGroups.value = m; }, () => { /* the answer itself stands there */ }); }, []); return ofGroups.value; };
const GroupCard = ({ id }: { id: string }) => { const G = useGroups(); return G ? <G.GroupCard key={id} id={id} /> : null; };
const FromGroups = ({ from }: { from: NonNullable<Turn['from']> }) => { const G = useGroups(); return G ? <G.FromGroups from={from} /> : null; };
const Shown = ({ shows, of, silent }: { shows: NonNullable<Turn['shows']>; of: string; silent: boolean }) =>
  shows.view === 'ahead' ? <LookAhead key={shows.in.turn} turn={shows.in.turn} own={shows.in.turn === of || silent} answers={shows.in.turn !== of && silent} /> : shows.view === 'whatNow' ? <WhatNow /> : shows.view === 'planned' ? <Planned change={shows.in.change} /> : shows.view === 'changed' ? <Changed change={shows.in.change} /> : shows.view === 'group' ? <GroupCard id={shows.in.id} /> : shows.view === 'different' ? <DifferentAnswer key={shows.in.day} day={shows.in.day} /> : null;

const Quote = ({ q }: { q: NonNullable<Turn['quote']> }) => {
  const words = <><span>{q.intro}</span><q dir="auto">{q.words}</q></>;
  return q.go ? <To place={q.go} class="card quote">{words}</To> : <div class="card quote">{words}</div>;
};

function Choosing({ t, futures }: { t: Turn; futures: NonNullable<Turn['futures']> }) {
  const choose = (key: string) => void decide({ do: 'choose', turn: t.id, key });
  return (
    <div class="gutter-card choosing">
      <Futures futures={futures} level={2} lead size={t.quote ? 'usual' : 'large'} stacked={!t.quote} onChoose={choose} between={t.quote && <Quote q={t.quote} />} />
      <div class="under">
        {t.another && <Button look="text" class="quiet" onClick={() => choose('another')}>{COPY.another}</Button>}
        {t.used && opens(t.used.go) && <To place={t.used.go}>{COPY.used}</To>}
      </div>
    </div>
  );
}

/** "I am there now". First why, and only then the phone's own questions. A no costs the place, and the hour stands. */
function ThereNow({ why, where, label, choose, lost }: { why: Signal<boolean>; where: NonNullable<Turn['where']>; label: string; choose: (key: string) => () => Promise<Done>; lost: (words: string) => void }) {
  const busy = useSignal(false), { button, box, opened, closed } = useInPlace();
  const look = async () => { if (busy.value) return; busy.value = true; try { const is = await thereNow(where.place).catch(() => 'lost' as const); if (is === 'lost') { lost(COPY.there.lost); why.value = false; closed(); } else await choose(is === 'known' ? 'here' : 'later')(); } finally { busy.value = false; } };
  const begin = async () => { if (await mayBeSeen()) await look(); else { why.value = true; opened(); } };
  if (!why.value) return <Button small ref={button} disabled={busy.value} onClick={() => void begin()}>{busy.value ? COPY.there.looking : label}</Button>;
  return <fieldset class="forget why-place" aria-label={label} tabIndex={-1} ref={box as { current: HTMLFieldSetElement | null }}><p>{where.why}</p><Pair><Button small look="firm" disabled={busy.value} onClick={() => void look()}>{busy.value ? COPY.there.looking : COPY.there.goOn}</Button><Button small disabled={busy.value} onClick={() => void choose('later')()}>{COPY.there.notNow}</Button></Pair></fieldset>;
}

/** The card of a medicine comes when there is one. Where it cannot come, its two answers stand as buttons, and what it says is the question. */
type CardOf = typeof import('../../parts/medicine-card.tsx')['MedicineCard'];
function Medicines({ t, card }: { t: Turn; card: NonNullable<Turn['medicines']> }) {
  const [Here, came] = useState<CardOf>(), [failed, fails] = useState(false); useEffect(() => { let here = true; import('../../parts/medicine-card.tsx').then((m) => { if (here) came(() => m.MedicineCard); }, () => { if (here) fails(true); }); return () => { here = false; }; }, []);
  // Nobody says "Right" to what they cannot see: without the card there is only the way back.
  return <>{t.question && t.question.text !== t.line && <div class="gutter-card"><Voice heading={!t.line}>{t.question.text}</Voice></div>}{Here ? <Here turn={t.id} card={card} /> : failed && <div class="gutter-card"><p class="second">{COPY.groups.notHere}</p><Button onClick={() => void decide({ do: 'choose', turn: t.id, key: 'leave' })}>{COPY.there.notNow}</Button></div>}</>;
}

/** The question how long a task takes comes when there is one, and stays with what was answered. */
type TakesOf = typeof import('../../parts/takes.tsx')['Takes'];
function Length({ t }: { t: Turn }) {
  const [Here, came] = useState<TakesOf>(), wanted = !!t.takes; useEffect(() => { let here = true; if (wanted && !Here) import('../../parts/takes.tsx').then((m) => { if (here) came(() => m.Takes); }, () => { /* it is only a question: the answer above is whole without it */ }); return () => { here = false; }; }, [wanted]);
  return Here ? <Here q={t.takes} waits={!!offering.value} /> : null;
}

/** A question back, or a number that was stopped before it went anywhere. */
function Asking({ t, question: q }: { t: Turn; question: NonNullable<Turn['question']> }) {
  useAsks(); const lock = useLock(false, !!t.doubt || q.options.some((o) => o.key === 'seal')), refused = useRefused(), choose = (key: string) => async () => { const d = await decide({ do: 'choose', turn: t.id, key }); if (t.state !== 'stopped' && !d.ok && d.line) refused.say(d.line); return d; };
  // While the reason is read, its own "Not now" is the only one.
  const { where } = t, why = useSignal(false), options = q.options.filter((o) => !why.value || o.key === 'here');
  const buttons = <Pair>{options.map((o, i) => o.key === 'here' && where ? <ThereNow key={o.key} why={why} where={where} label={o.label} choose={choose} lost={refused.say} /> : <Button key={o.key} small look={t.state === 'stopped' && i === 0 ? 'main' : 'plain'} disabled={lock.busy} onClick={() => void (o.key === 'seal' ? lock.open(choose(o.key)) : choose(o.key)())}>{o.label}</Button>)}</Pair>;
  // Two ways of the same weight: neither is the one we would like.
  if (t.doubt) return <div class="gutter-card stack"><p class="second">{q.text}</p><Pair>{q.options.map((o) => <Button key={o.key} small look="firm" disabled={lock.busy} onClick={() => void (o.key === 'go' ? choose(o.key)() : lock.open(choose(o.key)))}>{o.label}</Button>)}</Pair>{lock.gate}</div>;
  if (t.state !== 'stopped') return <div class="gutter-card">{t.line !== q.text && <Voice heading={!t.line}>{q.text}</Voice>}{buttons}{refused.line}</div>;
  return <><Card><div class="card-head sealed"><LockIcon /><h2>{COPY.keepSealed}</h2></div>{q.text !== t.line && <p class="second">{q.text}</p>}{buttons}</Card>{lock.gate}<FootNote>{COPY.caught}</FootNote></>;
}

/** Someone may be in danger. Fixed words, the numbers, and nothing else on the page. Vidura calls nobody.
 *  Every number is written out, because the person may be at a laptop, or reading it to someone else. */
const TOUCHED = ['pointerdown', 'keydown', 'wheel'] as const;
function Care({ care, of }: { care: NonNullable<Turn['care']>; of: Turn }) {
  // Large text or a long sentence pushes the numbers down. The page then opens just far enough on that they stand above the bar, again when the bar takes its size, and no more once a person has touched anything.
  const calls = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const bar = document.querySelector('.say'), seen = new ResizeObserver(() => calls.current?.scrollIntoView({ block: 'nearest' })), stop = () => { seen.disconnect(); for (const e of TOUCHED) removeEventListener(e, stop); };
    if (bar) seen.observe(bar, { box: 'border-box' }); for (const e of TOUCHED) addEventListener(e, stop, { passive: true }); return stop;
  }, [of.id]);
  return <div class="gutter-card care">
    <ul ref={calls} role="list">{care.calls.map((c) => <li key={c.tel}><a href={`tel:${c.tel}`}><strong>{c.say ?? COPY.call(c.tel)}</strong> <span>{c.name}</span> {c.note && <span class="more">{c.note}</span>}</a></li>)}</ul>
    {care.danger && <p>{care.danger}</p>}
    {care.foot && <p class="second">{care.foot}</p>}
    {care.stay && <Button look="text" onClick={focusSay}>{care.stay}</Button>}
    {care.can && <Button look="text" class="quiet" onClick={() => void offer('What can you do?')}>{care.can}</Button>}
    {care.put && <Button look="text" class="quiet" onClick={() => void run({ do: 'choose', turn: of.id, key: 'put' })}>{care.put}</Button>}
    {care.close && <Button look="text" class="quiet" onClick={() => { if (care.note) shut.value = of.id; else go({ to: 'today' }, { replace: true }); }}>{care.close}</Button>}
  </div>;
}

/** The page was closed. Their words can go on record, by this tap and by nothing else. */
function KeepWords({ of, note }: { of: string; note: NonNullable<NonNullable<Turn['care']>['note']> }) {
  const busy = useSignal(false), refused = useRefused();
  const keep = async () => { if (busy.value) return; busy.value = true; try { const d = await run({ do: 'choose', turn: of, key: 'note' }); if (!d.ok) refused.say(d.line ?? COPY.notFinished); } catch { refused.say(COPY.notFinished); } finally { busy.value = false; } };
  return <div class="gutter-card stack"><Pair><Button small disabled={busy.value} onClick={() => void keep()}>{note.yes}</Button><Button small onClick={() => go({ to: 'today' }, { replace: true })}>{note.no}</Button></Pair>{refused.line}</div>;
}

/** "What can you do?" A tap puts the sentence in the bar, to be changed and sent by the person. */
const Could = ({ could }: { could: NonNullable<Turn['could']> }) => (
  <div class="could">{could.map((g) => <section key={g.title} class="gutter"><h2 class="label">{g.title}</h2><Rows>{g.say.map((s) => <li key={s} class="row list-row"><button type="button" class="row-in" onClick={() => void offer(s)}><q>{s}</q></button></li>)}</Rows></section>)}</div>
);

/** The way out. What goes and what stays is the line above; here is the one place that does it. */
function Leaving() {
  const said = useSignal(''), again = useSignal(''), busy = useSignal(false), lock = useLock(true), { box, opened, closed } = useInPlace();
  const work = async (c: Command): Promise<Done> => {
    said.value = ''; let d: Done;
    try { d = await run(c); said.value = d.need ? '' : d.line ?? d.again ?? ''; } catch { d = { ok: false }; said.value = COPY.notFinished; }
    if (said.value) announce(said.value);
    return d.need ? d : { ok: true };          // what came of it is said here, once
  };
  const act = async (what: () => Promise<unknown>) => { if (busy.value) return; busy.value = true; try { await what(); } finally { busy.value = false; } };
  /** Asked once more, in a box of its own under the first button, so that a second tap on the same place does nothing. */
  const ask = () => act(async () => { const d = await run({ do: 'forgetEverything', sure: true }); if (d.again) { again.value = d.again; opened(); } else if (d.line) { said.value = d.line; announce(d.line); } });
  return (
    <div class="gutter-card stack leaving">
      <Button look="firm" onClick={() => void ask()}>{COPY.forgetAll}</Button><Button onClick={back}>{COPY.keepAll}</Button>
      {again.value && (
        <fieldset class="forget" aria-label={again.value} tabIndex={-1} ref={box as { current: HTMLFieldSetElement | null }}>
          <p>{again.value}</p>
          <Pair><Button onClick={() => { again.value = ''; closed(); }}>{COPY.keepIt}</Button><Button look="firm" onClick={() => void act(() => lock.open(() => work({ do: 'forgetEverything', sure: true, again: true })))}>{COPY.forgetYes}</Button></Pair>
        </fieldset>
      )}
      {lock.gate}
      {said.value && <p class="second">{said.value}</p>}
    </div>
  );
}

/** The first answer of all says where each thing went, with the way back beside it. */
const NowInVidura = ({ t, title }: { t: Turn; title: string }) => (
  <Card label={title}>
    <h2 class="label">{title}</h2>
    <ul role="list" class="rows ruled now-in arriving">{t.became.map((r) => <ListRow key={r.id} row={r} />)}</ul>
    {t.change && <Undo key={t.change} change={t.change} />}
  </Card>
);

export function Answer({ t }: { t: Turn }) {
  const beside = t.shows?.view === 'ahead' && t.shows.in.turn !== t.id, care = t.state === 'care', rows = !t.shows && (!care || !!t.care?.filed) && t.became.length > 0 && !t.first, said = useSignal(false);
  // Closed with its button: no number and no line of it is left, and what took its place has the focus.
  const ask = care && shut.value === t.id ? t.care?.note : undefined, was = useRef(!!ask); useLayoutEffect(() => { if (was.current === !!ask) return; was.current = !!ask; document.querySelector<HTMLElement>('main [data-lead]')?.focus(); }, [!!ask]);
  // Said yes to, and on its way: the line that asked for the yes has had its answer.
  const going = said.value && t.unread === 'unasked';
  // While the yes is asked for, nothing stands under it: at the end of a small page the question would have left the screen above its two answers.
  const asksLeave = t.unread === 'unasked' && status.value?.model === 'ask' && !!t.mayGo;
  return (
    <>
      <div class="turn">
        {t.doubt && !t.doubt.marks ? null : <Said>{t.doubt?.marks ? t.doubt.marks.map((m, i) => m.is ? <mark key={i}>{m.text}</mark> : m.text) : t.said}</Said>}
        {((t.state === 'reading' && !t.line) || going) && <Reading />}
        {ask ? <Voice heading>{ask.ask}</Voice> : t.shows?.view === 'whatNow' ? <NowLine /> : t.line && !going && !(t.shows?.view === 'ahead' && t.shows.in.turn === t.id) && <Voice heading>{t.line}</Voice>}
        {t.state === 'kept' && !t.line && <p class="reading">{COPY.kept}</p>}
      </div>
      {asksLeave && <MayGo words={t.mayGo!} onYes={() => { said.value = true; }} />}
      {said.value && !going && !t.question && <Older />}
      {t.unread === 'held' && t.state === 'kept' && !t.noTask && t.alone?.task && <div class="gutter"><MakeTask turn={t.id} words={t.alone.task} /></div>}
      {t.unread === 'held' && status.value?.ready && !status.value.model && opens({ to: 'enter' }) && t.alone && !beside && <FootNote>{t.alone.invite} {!onlyGoogle && <To place={{ to: 'enter' }}>{t.alone.have}</To>}</FootNote>}
      {ask ? <KeepWords of={t.id} note={ask} /> : t.care && <Care care={t.care} of={t} />}
      {t.gives && <div class="gutter now-gives"><p class="second">{t.gives}</p><Undo key={t.change} change={t.change!} /></div>}
      {t.futures && t.state === 'choosing' && <Choosing t={t} futures={t.futures} />}
      {t.medicines ? <Medicines t={t} card={t.medicines} /> : t.question && (t.state === 'asking' || t.state === 'stopped') && <Asking t={t} question={t.question} />}
      {t.mayRing && t.question && <NoRing />}
      {t.ringsOff && <LetRing />}
      {/* Told on the page of a look: its own way back stands under it, and the picture comes after. */}
      {beside && t.change && (t.state === 'done' || t.state === 'asking') && <div class="gutter undo-row"><Undo key={t.change} change={t.change} /></div>}
      {t.shows && <Shown shows={t.shows} of={t.id} silent={!t.line} />}
      {t.from && <FromGroups from={t.from} />}
      {t.first && !beside && <NowInVidura t={t} title={t.first.title} />}
      {rows && <Card><ul role="list" class="rows ruled in-card arriving">{t.became.map((r) => <ListRow key={r.id} row={r} />)}</ul></Card>}
      {t.leaving && <Leaving />}
      {t.could && <Could could={t.could} />}
      {t.lists?.map((l) => <section key={l.title} class="gutter moved"><h2 class="label">{l.title}</h2><Rows>{l.rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>)}
      {t.change && !t.first && (t.state === 'done' || t.state === 'asking' || t.care?.filed) && t.shows?.view !== 'planned' && t.shows?.view !== 'ahead' && <div class="gutter undo-row"><Undo key={t.change} change={t.change} /></div>}
      {t.fits && !beside && <div class="gutter see-fit"><Button small onClick={() => void decide({ do: 'choose', turn: t.id, key: 'fit' })}>{t.fits}</Button></div>}
      {t.state === 'done' && !care && !beside && <Length t={t} />}
      {(t.state === 'done' || t.became.length > 0) && !care && !t.apart && t.shows?.view !== 'ahead' && <OfferCard key={t.id} turn={t.id} />}
      {t.testing && <StillTested line={t.testing} />}
      {(t.first?.foot ?? t.foot) && <FootNote>{t.first?.foot ?? t.foot}</FootNote>}
      {t.used && opens(t.used.go) && t.state !== 'choosing' && <div class="gutter"><To place={t.used.go} class="used">{COPY.used}</To></div>}
      {!care && !t.apart && !asksLeave && t.state !== 'reading' && t.state !== 'choosing' && <><ForAdults turn={t.id} /><WentWrong /></>}
    </>
  );
}

/** Once the engine has read the sentence it owns the answer: a choice, an undo or a second reading shows here by itself. */
function Follow({ id }: { id: string }) {
  const v: Out<'turn'> | undefined = useView('turn', { id });
  // The records say "reading" until the whole answer is written, while its first figures are on the page already. So that state,
  // and a sentence the engine does not know yet, never take the place of what is shown.
  useEffect(() => { if ((v?.said || v?.doubt) && v.state !== 'reading') show(v); }, [v]);
  // Nothing is there any more, or nothing that may be opened again: the page is the day, and its address is gone from the way back. Whoever has the bar in hand by then keeps it: after a reload their words are back in it before the engine is there.
  useEffect(() => { if (v && !v.said && !v.doubt && !answers.value.has(id)) void onItsWay(id).then((yes) => { const at = place.value; if (!yes && !answers.value.has(id) && at.to === 'turn' && at.id === id) go({ to: 'today' }, { replace: true, stay: bar.held() }); }); }, [v]);
  return null;
}

export function TurnScreen({ at }: { at: Extract<Go, { to: 'turn' }> }) {
  const t = answers.value.get(at.id);
  useEffect(() => { if (t?.line && t.state !== 'reading') announce(t.line); }, [t?.line]);
  useEffect(() => () => { if (putAway(at.id)) announce(''); }, [at.id]);
  // Said in a bad moment: one touch leads to an ordinary day, wherever it was said, and while the app is put away its picture shows nothing of it.
  const apart = !!t?.apart || t?.state === 'care', away = useSignal(false);
  useEffect(() => { const look = () => { away.value = document.hidden; }; document.addEventListener('visibilitychange', look); return () => document.removeEventListener('visibilitychange', look); }, []);
  if (apart && away.value) return <Page ready><BackBar home /></Page>;
  return (
    <Page ready={!!t}>
      <BackBar right={t?.at} home={apart} />
      {t?.state !== 'reading' && <Follow key={at.id} id={at.id} />}
      {t && <Answer t={t} />}
    </Page>
  );
}
