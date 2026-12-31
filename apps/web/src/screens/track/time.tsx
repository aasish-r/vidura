// The page of Time (#185, docs/decisions/235): today until now, six whole weeks, and two ways further down: the week by its hours, and which apps count. Every figure and sentence is the engine's.
// All of it is fetched when somebody opens Time (begin.tsx).
import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import type { ComponentChildren } from 'preact';
import { COPY, PAGES } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { CalendarOffer } from '../../parts/calendar-line.tsx';
import { Bars } from '../../parts/drawing.tsx';
import { BackBar, Page, SubWords, TopBar } from '../../parts/frame.tsx';
import { Chevron } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { Hours, SevenDays, Strips } from '../../parts/seven-days.tsx';
import { Button, Pair, Title, Undo, useRefused, Voice } from '../../parts/words.tsx';
import { allowScreen, counts, rowState } from '../../phone.ts';
import { offer } from '../../say/say-bar.tsx';

type TimeOf = Out<'time'>;
type WeekOf = Out<'timeWeek'>;
const T = { words: { takes: 'Takes my time', useful: 'Useful', none: 'Do not count' }, week: 'Your week', gap: 'One gap, if you like', yes: 'Yes', else: 'Something else', tell: 'Tell you', leave: 'Leave it', again: 'Ask me about gaps', connect: 'Let me see it' } as const, WORDS = ['takes', 'useful', 'none'] as const;

/** The last two weeks of focus: how long, how often something pulled, why, and one thing to try. */
function Focus({ f }: { f: NonNullable<TimeOf['focus']> }) {
  const refused = useRefused(), did = useSignal<{ line?: string; change?: string } | undefined>(undefined), say = async (how: 'try' | 'notNow') => { const d = refused.told(await run({ do: 'focus', id: f.try!.id, how })); if (d.ok && d.line) did.value = { line: d.line, change: d.change }; };
  return (
    <>
      <section class="card focus-weeks"><div class="card-head"><h2>{f.title}</h2></div><dl><div><dd>{f.hours}</dd><dt>{f.focused}</dt></div>{f.times && <div><dd>{f.times}</dd><dt>{f.pulled}</dt></div>}</dl></section>
      {f.why && <section class="card time-card"><div class="card-head"><h2>{f.why.title}</h2></div>{f.why.line && <Voice>{f.why.line}</Voice>}<Bars bars={f.why.bars} /></section>}
      {f.try && <section class="card gap-card"><h2>{f.try.title}</h2><p class="second">{f.try.text}</p><Pair><Button small look="main" onClick={() => void say('try')}>{f.try.yes}</Button><Button small look="text" onClick={() => void say('notNow')}>{f.try.no}</Button></Pair>{refused.line}</section>}
      {did.value && <section class="card gap-card"><p>{did.value.line}</p>{did.value.change && <Undo change={did.value.change} />}</section>}
    </>
  );
}
/** Today until now. What nobody saw is dashed, and after now there is nothing. */
const Today = ({ d }: { d: TimeOf['today'] }) => (
  <section class="card time-card today-card">
    <div class="card-head"><h2>{d.title}</h2><span class="second">{d.until}</span></div>
    <div class={d.now ? 'today-bar with-now' : 'today-bar'}>
      <div class="today-strip" role="img" aria-label={d.said}>
        <i class="is-unknown" style={{ width: `${d.lived * 100}%` }} /><Strips parts={d.parts} />
        {d.now && <i class="today-now" style={{ left: `${d.lived * 100}%` }}><span style={{ transform: `translateX(-${Math.round(d.lived * 100)}%)` }}>{d.now}</span></i>}
      </div>
      <Hours />
    </div>
    <ul role="list" class="seven-kinds">{d.rows.map((r) => <li key={`${r.is} ${r.name}`}><i class={`is-${r.is}`} aria-hidden="true" /><span>{r.name}{r.note && <span class="second"> {r.note}</span>}</span>{r.text && <span class="right">{r.text}</span>}</li>)}</ul>
  </section>
);
/** Six whole weeks, each row by its own height. A week without data is an empty frame. */
const SixWeeks = ({ w }: { w: TimeOf['weeks'] }) => (
  <section class="card time-card weeks-card">
    <h2>{w.title}</h2><p class="second">{w.note}</p>
    {!w.rows.length && <div class="six" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((n) => <i key={n} class="missing" />)}</div>}
    {w.rows.map((r) => (
      <div key={r.id} class={`six-row of-${r.id}`}>
        <div class="card-head"><h3>{r.go ? <To place={r.go}>{r.name}</To> : r.name}</h3>{r.right && <span class="second">{r.right}</span>}</div>
        {r.note && <p class="second">{r.note}</p>}
        {r.weeks.length > 0 && <ul role="list" class="six">{r.weeks.map((x) => <li key={x.date} style={{ '--share': x.share }}><span class="hidden">{x.said}</span><span class="six-date" aria-hidden="true">{x.date}</span><span class="six-text" aria-hidden="true">{x.text}</span><i class={x.missing ? 'missing' : undefined} aria-hidden="true">{x.missing && (x.days ?? COPY.noData)}</i>{!x.missing && x.days && <span class="six-days" aria-hidden="true">{x.days}</span>}</li>)}</ul>}
      </div>
    ))}
    {w.rows.some((r) => r.weeks.length) && <div class="six six-axis" aria-hidden="true">{w.axis.map((d) => <span key={d}>{d}</span>)}</div>}
  </section>
);
const Way = ({ add, name, note }: { add: 'week' | 'apps'; name: string; note: string }) => <li><To place={{ to: 'track', page: 'time', add }}><span>{name}<span class="second">{note}</span></span><Chevron /></To></li>;
function TimeParts({ t }: { t: TimeOf }) {
  const how = rowState('screen'), shut = !how || how.is === 'ask' || how.is === 'no', refused = useRefused();
  const connect = () => allowScreen(async () => refused.told(await run({ do: 'connect', source: 'screen', on: true })));
  return (
    <>
      <Today d={t.today} />
      {t.later && <p class="second gutter time-later">{t.later}</p>}
      {t.phone && <section class="card gap-card"><p>{t.phone.line}</p>{t.phone.ask && shut && <Pair><Button small look="main" onClick={() => void connect()}>{T.connect}</Button></Pair>}{refused.line}</section>}
      <SixWeeks w={t.weeks} />
      <ul role="list" class="card time-ways"><Way add="week" {...t.ways.week} />{t.ways.apps && <Way add="apps" name={COPY.whichApps} note={t.ways.apps} />}</ul>
      {t.focus && <Focus f={t.focus} />}
    </>
  );
}
/** The page: its own view beside the one of Track, so that nobody who does not open it fetches it. `lines`: the lines somebody follows here. One that has its six weeks above is not drawn twice. */
export function TimeScreen({ v, lines }: { v: Out<'track'>; lines: (without: string[]) => ComponentChildren }) {
  const how = rowState('screen')?.is, t = useView('time', counts.value ? { sites: !how || how === 'ask' || how === 'no' ? 'ask' : 'on' } : {});
  return (
    <Page ready={!!t}>
      <TopBar />
      <SubWords now="time" to={(k) => ({ to: 'track', page: k })} items={(v.pages ?? []).map((k) => ({ key: k, name: PAGES[k] }))} />
      {t && <><div class="line"><Voice heading>{t.line}</Voice></div><div class="track track-time"><div class="cards"><TimeParts t={t} /></div>{lines(t.weeks.rows.flatMap((r) => (r.go?.to === 'line' ? [r.go.id] : [])))}</div></>}
    </Page>
  );
}
/** Each app with its three words. The one that stands is pressed. */
function Apps({ pick }: { pick: NonNullable<WeekOf['pick']> }) {
  const refused = useRefused();
  return (
    <>
      <section class="card app-pick">
        <p class="second">{pick.note}</p>
        <ul role="list">{pick.rows.map((a) => (
          <li key={a.id}>
            <div class="card-head"><h2>{a.name}</h2><span class="second">{a.time}</span></div>
            <fieldset class="app-words"><legend class="hidden">{a.name}</legend>{WORDS.map((w) => <Button key={w} small look={a.as === w ? 'main' : 'plain'} aria-pressed={a.as === w} onClick={async () => { refused.told(await run({ do: 'appWord', id: a.id, as: w })); }}>{T.words[w]}</Button>)}</fieldset>
          </li>
        ))}</ul>
      </section>
      {refused.line}
      {pick.first && <Button look="main" class="time-wide" onClick={async () => { refused.told(await run({ do: 'appsRight' })); }}>{pick.right}</Button>}
    </>
  );
}
function Took({ t }: { t: WeekOf }) {
  return (
    <>
      {t.took && <section class="card time-card">
        <div class="card-head"><h2>{t.took.title}</h2><span class="second">{t.took.value}</span></div>
        <ul role="list" class="seven-bars">{t.took.days.map((d) => <li key={d.text}><i class={d.missing ? 'missing' : undefined} style={{ height: `${d.missing ? 100 : Math.max(d.share * 100, 2)}%` }} aria-hidden="true" /><span aria-hidden="true">{d.name}</span><span class="hidden">{d.text}</span></li>)}</ul>
        <Bars bars={t.took.apps} />
      </section>}
      {t.when && <section class="card time-card when-card"><div class="card-head"><h2>{t.when.title}</h2></div><Bars bars={t.when.bars} /></section>}
      {t.useful && <section class="card time-card"><div class="card-head"><h2>{t.useful.title}</h2><span class="second">{t.useful.value}</span></div><p class="second">{t.useful.note}</p></section>}
    </>
  );
}
/** Seven days with their hours. What is empty nobody knows. */
const Week = ({ w, line }: { w: WeekOf['week']; line: boolean }) => (
  <section class="card time-card seven-card">
    <div class="card-head"><h2>{T.week}</h2></div>
    {line && <p class="second">{w.line}</p>}
    <SevenDays days={w.days} />
    <ul role="list" class="seven-kinds">{w.kinds.map((k) => <li key={k.is}><i class={`is-${k.is}`} aria-hidden="true" /><span>{k.label}</span>{k.text && <span class="right">{k.text}</span>}</li>)}</ul>
  </section>
);
/** One question about hours nobody knows. It is no notice, and what came of it stands here with its Undo. */
function Ask({ t }: { t: WeekOf }) {
  const did = useSignal<{ line?: string; change?: string } | undefined>(undefined), refused = useRefused(), g = t.gap;
  const say = async (how: 'yes' | 'leave' | 'else' | 'ask') => { const d = refused.told(await run({ do: 'gap', how, ...(g && how === 'yes' ? { day: g.day, from: g.from, to: g.to } : {}) })); if (d.ok && d.line) { did.value = { line: d.line, change: d.change }; announce(d.line); } return d.ok; };
  if (did.value) return <section class="card gap-card"><p>{did.value.line}</p>{did.value.change && <Undo change={did.value.change} />}</section>;
  return (
    <>
      {g && <section class="card gap-card">
        <p class="second">{T.gap}</p><h2>{g.text}</h2>
        <Pair>{g.usual && <Button small look="main" onClick={() => void say('yes')}>{T.yes}</Button>}<Button small onClick={() => { const words = g.start; void say('else').then((ok) => { if (ok) void offer(words); }); }}>{g.usual ? T.else : T.tell}</Button><Button small look="text" onClick={() => void say('leave')}>{T.leave}</Button></Pair>
      </section>}
      {t.quiet && <Button look="text" class="near" onClick={() => void say('ask')}>{T.again}</Button>}
      {refused.line}
    </>
  );
}
/** One tap below: the seven days up to yesterday, by their hours, with the one question about a gap. */
export function WeekHoursScreen() {
  const t = useView('timeWeek', {});
  return (
    <Page ready={!!t}>
      <BackBar />
      {t && <><Title note={t.span}>{t.title}</Title><div class="line under-title"><Voice>{t.line}</Voice></div><div class="cards">
        <Week w={t.week} line={!!t.took} />
        <Ask t={t} />
        {t.calendar && <CalendarOffer v={t.calendar} />}
        <Took t={t} />
        {t.work && <section class="card time-card"><div class="card-head"><h2>{t.work.title}</h2></div><Bars bars={t.work.bars} /></section>}
      </div></>}
    </Page>
  );
}
/** Every app that was seen, with its word. */
export function AppsScreen() {
  const t = useView('timeWeek', {});
  return <Page ready={!!t}><BackBar />{t && <><Title>{COPY.whichApps}</Title><div class="cards">{t.pick && <Apps pick={t.pick} />}</div></>}</Page>;
}
