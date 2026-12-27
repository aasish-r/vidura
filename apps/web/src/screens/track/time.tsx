// The page of Time (#185): the apps that take one's time, when that was, and the week with its gaps. Every figure and sentence is the engine's.
import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import type { ComponentChildren } from 'preact';
import { COPY, PAGES } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { Bars } from '../../parts/drawing.tsx';
import { BackBar, Page, SubWords, TopBar } from '../../parts/frame.tsx';
import { CalendarOffer } from '../../parts/calendar-line.tsx';
import { Chevron, PlusIcon } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { Past } from '../../parts/past.tsx';
import { Button, Pair, Title, Undo, useRefused, Voice } from '../../parts/words.tsx';
import { askPhone, rowState } from '../../phone.ts';
import { offer } from '../../say/say-bar.tsx';

type TimeOf = Out<'time'>;
const T = {
  words: { takes: 'Takes my time', useful: 'Useful', none: 'Do not count' }, week: 'Your week', gap: 'One gap, if you like', yes: 'Yes', else: 'Something else', tell: 'Tell you', leave: 'Leave it', again: 'Ask me about gaps', connect: 'Let me see it', hours: ['00', '06', '12', '18', '24'],
} as const, WORDS = ['takes', 'useful', 'none'] as const;

/** Each app with its three words. The one that stands is pressed. */
function Apps({ pick }: { pick: NonNullable<TimeOf['pick']> }) {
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
function Took({ t }: { t: TimeOf }) {
  return (
    <>
      {t.took && <section class="card time-card">
        <div class="card-head"><h2>{t.took.title}</h2><span class="second">{t.took.value}</span></div>
        <ul role="list" class="seven-bars">{t.took.days.map((d) => <li key={d.text}><i class={d.missing ? 'missing' : undefined} style={{ height: `${d.missing ? 100 : Math.max(d.share * 100, 2)}%` }} aria-hidden="true" /><span aria-hidden="true">{d.name}</span><span class="hidden">{d.text}</span></li>)}</ul>
        <Bars bars={t.took.apps} />
        <To place={{ to: 'track', page: 'time', add: 'apps' }} class="card-way"><span>{COPY.whichApps}</span><Chevron /></To>
      </section>}
      {t.when && <section class="card time-card when-card"><div class="card-head"><h2>{t.when.title}</h2></div><Bars bars={t.when.bars} /></section>}
      {t.useful && <section class="card time-card"><div class="card-head"><h2>{t.useful.title}</h2><span class="second">{t.useful.value}</span></div><p class="second">{t.useful.note}</p></section>}
    </>
  );
}
/** Seven days with their hours. What is empty nobody knows. */
const Week = ({ w, line }: { w: TimeOf['week']; line: boolean }) => (
  <section class="card time-card seven-card">
    <div class="card-head"><h2>{T.week}</h2></div>
    {line && <p class="second">{w.line}</p>}
    <ul role="list" class="seven-days">{w.days.map((d) => (
      <li key={d.day}><span aria-hidden="true">{d.name}</span><span class="hidden">{d.said}</span><i class="seven-strip" aria-hidden="true">{d.parts.map((p) => <b key={p.from} class={`is-${p.is}`} style={{ left: `${p.from * 100}%`, width: `${(p.to - p.from) * 100}%` }} />)}</i></li>
    ))}</ul>
    <div class="seven-hours" aria-hidden="true">{T.hours.map((h) => <span key={h}>{h}</span>)}</div>
    <ul role="list" class="seven-kinds">{w.kinds.map((k) => <li key={k.is}><i class={`is-${k.is}`} aria-hidden="true" /><span>{k.label}</span><span class="right">{k.text}</span></li>)}</ul>
  </section>
);
/** One question about hours nobody knows. It is no notice, and what came of it stands here with its Undo. */
function Ask({ t }: { t: TimeOf }) {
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
function TimeParts({ t }: { t: TimeOf }) {
  const how = rowState('screen'), shut = !how || how.is === 'ask' || how.is === 'no', refused = useRefused();
  const connect = async () => { const d = refused.told(await run({ do: 'connect', source: 'screen', on: true })); if (d.ok) await askPhone('screen'); };
  return (
    <>
      {t.focus && <Focus f={t.focus} />}
      {t.phone && <section class="card gap-card"><p>{t.phone.line}</p>{t.phone.ask && shut && <Pair><Button small look="main" onClick={() => void connect()}>{T.connect}</Button></Pair>}{refused.line}</section>}
      {t.pick?.first ? <Apps pick={t.pick} /> : <Took t={t} />}
      <Week w={t.week} line={!t.phone} />
      <Ask t={t} />
      {t.calendar && <CalendarOffer v={t.calendar} />}
      <Past p={t.past} />
      {t.work && <section class="card time-card"><div class="card-head"><h2>{t.work.title}</h2></div><Bars bars={t.work.bars} /></section>}
    </>
  );
}
/** The page: its own view beside the one of Track, so that nobody who does not open it fetches it. `children`: the lines somebody follows here. */
export function TimeScreen({ v, children }: { v: Out<'track'>; children: ComponentChildren }) {
  const t = useView('time', {});
  return (
    <Page ready={!!t}>
      <TopBar />
      <SubWords now="time" to={(k) => ({ to: 'track', page: k })} items={(v.pages ?? []).map((k) => ({ key: k, name: PAGES[k] }))} />
      {t && <><div class="line"><Voice heading>{t.line}</Voice></div><div class="track track-time"><div class="cards"><TimeParts t={t} /></div>{children}<To place={{ to: 'track', page: 'time', add: 'new' }} class="track-more"><PlusIcon />{COPY.begin.more}</To></div></>}
    </Page>
  );
}
/** Every app that was seen, with its word. */
export function AppsScreen() {
  const t = useView('time', {});
  return <Page ready={!!t}><BackBar />{t && <><Title>{COPY.whichApps}</Title><div class="cards">{t.pick && <Apps pick={{ ...t.pick, first: undefined }} />}</div></>}</Page>;
}
