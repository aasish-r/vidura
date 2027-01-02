// You: what is known, what is read, what leaves, and the way out. And what one answer used.
import { useSignal } from '@preact/signals';
import type { Asks, Go, Out } from '@vidura/engine';
import { useEffect } from 'preact/hooks';
import { COPY, NAMES } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { byPhone, client, elsewhere, mailClient, onlyGoogle } from '../../google-on.ts';
import { groupsOn } from '../../groups-on.ts';
import { MADE } from '../../mistakes.ts';
import { AppLine } from '../../parts/app-line.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Chevron } from '../../parts/icons.tsx';
import { Older } from '../../parts/leave.tsx';
import { To } from '../../parts/link.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { forgetGone, type Source, TakeOut, useBrought } from '../../parts/take-out.tsx';
import { Button, FootNote, Pair, Title, Undo, useRefused, Voice } from '../../parts/words.tsx';
import { askPhone, counts, lookAgain, rowState } from '../../phone.ts';
import { ON as FIRST_PAGE } from '../../first-page.ts';
import { EARLY, PRIVACY } from '../../privacy.ts';
import { send } from '../../say/say.ts';
import { KeptInvite } from '../first/invite.tsx';
import { GoogleButton } from '../keys/google.tsx';
import { Group } from '../notes/memory.tsx';
import { Speaks } from './speaks.tsx';
import { Counted, TellMakers, WentWrong } from './makers.tsx';
import { ShareRow } from './share.tsx';

/** Records from before Google was the way in (issue 171). It goes once they open with the account. */
function NotYet() {
  const v = useView('devices', {}); return v && !v.google && !status.value?.stopped ? <section class="gutter group not-yet"><p class="second">{COPY.keys.google.still}</p><GoogleButton small /></section> : null;
}
function YourGroups() { const v = useView('groups', {}); return v && !v.off ? <section class="gutter group"><Rows><ListRow row={{ id: 'groups', name: COPY.groups.title, right: v.rows.length ? String(v.rows.length) : COPY.groups.none, go: { to: 'groups' } }} /></Rows></section> : null; }
export function YouScreen() {
  const v = useView('you', {});
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={v.address}>{v.name}</Title>}
      {v && <KeptInvite />}{v && onlyGoogle && <NotYet />}
      {v?.groups.map((g) => <Group key={g.title} title={g.title} rows={g.rows} />)}
      {v && groupsOn && <YourGroups />}
      {v && (
        <section class="gutter group">
          <h2 class="label">{COPY.records}</h2>
          <Rows>{v.exits.map((x) => <li key={x.id} class="row list-row"><button type="button" class="row-in" onClick={() => send(x.say)}><span class="name">{x.name}<span class="note">{x.note}</span></span><Chevron /></button></li>)}</Rows>
        </section>
      )}
      {v && <ShareRow />}
      <AppLine on="you" />
      <WentWrong />
      {FIRST_PAGE && <><p class="gutter second">{COPY.story.is}</p><p class="gutter"><a class="used" href={EARLY}>{COPY.early.page}</a></p></>}
      <p class="gutter"><a class="used" href={PRIVACY}>{COPY.privacy}</a></p>
    </Page>
  );
}

type Used = Out<'used'>['groups'][number]['rows'][number];
/** A tap on a line offers the two things that can be said about it. */
function UsedRow({ answer, row }: { answer: string; row: Used }) {
  const open = useSignal(false), refused = useRefused();
  if (!row.ways) return <ListRow row={row} />;
  const say = async (how: NonNullable<Used['ways']>[number]['how']) => { if (refused.told(await run({ do: 'wrong', answer, id: row.id, how })).ok) open.value = false; };
  return (
    <li class="row list-row used-row">
      <button type="button" class="row-in" aria-expanded={open.value} onClick={() => { open.value = !open.value; }}>
        <span class="name" dir="auto">{row.name}{row.note && <span class="note">{row.note}</span>}</span><Chevron to={open.value ? 'down' : 'right'} />
      </button>
      {open.value && <div class="ways">{row.ways.map((w) => <Button key={w.how} small onClick={() => void say(w.how)}>{w.label}</Button>)}{row.go && <To place={row.go} class="used">{COPY.openIt}</To>}{refused.line}</div>}
    </li>
  );
}

export function UsedScreen({ at }: { at: Extract<Go, { to: 'used' }> }) {
  const v = useView('used', { answer: at.answer });
  return (
    <Page ready={!!v}>
      <BackBar right={v?.when} />
      {v && <Title note={v.title}>What I used</Title>}
      {v?.groups.map((g) => <section key={g.title} class="gutter group"><h2 class="label">{g.title}</h2><Rows>{g.rows.map((r) => <UsedRow key={r.id} answer={at.answer} row={r} />)}</Rows></section>)}
      {v?.always && <section class="gutter group"><Rows><ListRow row={v.always} /></Rows></section>}
      {v?.out && <Group title={v.out.title} rows={v.out.rows} />}
      {v && <FootNote>{v.left}</FootNote>}
      {v?.request && <details class="gutter sent"><summary>{COPY.wordForWordSent}</summary><pre dir="auto">{v.request}</pre></details>}
    </Page>
  );
}

const list = new Intl.ListFormat('en', { type: 'conjunction' }), upper = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
/** What the phone found wins over what the records know, because it is about now. "On" is said only of what was really read. */
type Row = typeof import('./google-row.tsx')['GoogleRow'];
const theirs = { calendar: () => import('./google-row.tsx').then((m) => m.GoogleRow), mail: () => import('./mail-row.tsx').then((m) => m.MailRow) };
/** The rows about Google are fetched where they are offered at all. A calendar that a phone brings needs no second way, and keeps the plain row. */
function Fetched({ r, row }: { r: Source; row: () => Promise<Row> }) {
  const Its = useSignal<Row | undefined>(undefined); useEffect(() => { void row().then((R) => { Its.value = R; }).catch(() => { /* then nothing is offered */ }); }, []);
  const G = Its.value; return G ? <G r={r} /> : <Reading r={r} bare />;
}
/** `bare`: with no button. What Google shows is said before mail or a calendar is switched on, and the part that says it is not here yet, or did not come. */
function Reading({ r, bare }: { r: Source; bare?: true }) {
  const refused = useRefused(), connect = async (source: Exclude<Source['source'], 'files'>, on: boolean) => { refused.told(await run({ do: 'connect', source, on })); };
  const how = r.on && r.can ? rowState(r.source) : undefined, S = COPY.source, shut = how?.is === 'no' || how?.is === 'ask';
  const note = !how ? r.note : how.is === 'on' ? how.some ? S.soFar(upper(list.format(how.came.map((n) => S.names[n])))) : r.note : how.is === 'ask' || how.is === 'no' ? r.came ? S.stopped : r.note : how.is === 'empty' && r.came ? r.note : S[how.is];
  const on = how ? how.is === 'on' || (how.is === 'empty' && r.came) : r.came;
  const turn = r.source as 'mail', again = how?.is === 'refused' || how?.is === 'failed';
  return (
  <li class="row list-row used-row"><div class="row-in">
    <span class="name">{r.name}<span class="note">{note}</span>{refused.line}</span>
    {bare ? r.on && <span class={on ? 'right plan strong' : 'right'}>{on ? S.on : S.notYet}</span> : r.source === 'files' || (!r.can && r.on) ? r.right && <span class={on ? 'right plan strong' : 'right'}>{r.right}</span>
      : r.can && (shut ? <Button small onClick={() => void askPhone(r.source)}>{COPY.connect}</Button>
        : r.on ? <button type="button" class={on ? 'right plan strong is-on' : 'right is-on'} aria-label={on ? COPY.turnOff(r.name) : S.turnOff(r.name)} onClick={() => void connect(turn, false)}>{on ? S.on : S.notYet}</button>
        : <Button small onClick={() => void connect(turn, true)}>{COPY.connect}</Button>)}
  </div>{again && !bare && <div class="ways"><button type="button" class="used" onClick={() => void lookAgain()}>{S.again}</button></div>}<TakeOut of={r.source} /></li>
  );
}

export function ReadsScreen() {
  const v = useView('reads', counts.value ? { sites: true } : {}), rows = useBrought(v?.rows); useEffect(() => forgetGone, []);
  // The phone's settings are another app. Whoever comes back from there finds what is true now.
  useEffect(() => { const seen = () => { if (document.visibilityState === 'visible') lookAgain(); }; seen(); document.addEventListener('visibilitychange', seen); return () => document.removeEventListener('visibilitychange', seen); }, []);
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title>{NAMES.reads}</Title>}
      {v && <div class="line"><Voice>{v.line}</Voice></div>}
      {v && <div class="gutter-card stack"><div class="card"><ul role="list" class="rows ruled in-card">{rows.map((r) => (client && r.source === 'calendar' && !r.can && (r.google || !r.came) ? <Fetched key={r.source} r={r} row={theirs.calendar} /> : r.source === 'mail' && (mailClient || byPhone) ? <Fetched key={r.source} r={r} row={theirs.mail} /> : <Reading key={r.source} r={r} />))}</ul></div>
        <To place={v.leaves.go!} class="card link-card"><span>{v.leaves.name}</span><Chevron /></To></div>}
      {v && elsewhere && <p class="gutter mail-elsewhere">{COPY.mailElsewhere}<a class="used" href={`${elsewhere}/#/reads`}>{new URL(elsewhere).host}</a>.</p>}
      {v && <FootNote>{v.foot}</FootNote>}
      {v && <AppLine on="beside" />}
      {v && <Speaks />}
    </Page>
  );
}

const Facts = ({ of }: { of: readonly string[] }) => <ul role="list" class="plain facts">{of.map((x) => <li key={x}>{x}</li>)}</ul>;
export function LeavesScreen() {
  const v = useView('leaves', {}), refused = useRefused();
  // The yes, and taking it back. It is the same answer that the question at the first sentence, or on the day, gets.
  const allow = async (source: 'model' | 'counts', on: boolean) => { refused.told(await run({ do: 'connect', source, on })); };
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title>{v.title}</Title>}
      <Older />
      {v && <div class="gutter leaves"><Voice>{v.now}</Voice>{v.promises.map((p) => <section key={p.id}><h2>{p.title}</h2>{p.when && <p class="plan strong">{p.when}</p>}<Facts of={p.facts} />{p.change && <div><Button small onClick={() => void allow(p.id === 'counts' ? 'counts' : 'model', p.change!.on)}>{p.change.label}</Button>{refused.line}</div>}</section>)}<p class="long">{COPY.longVersion} <a class="in-line" href={PRIVACY}>{COPY.privacy}</a></p></div>}
      {v?.counts && <Counted v={v.counts} />}
      {v?.tell && <TellMakers v={v.tell} />}
      {v && v.log.length > 0 && <Group title={COPY.whatWent} rows={v.log} />}
      {MADE && <FootNote>{COPY.version(MADE)}</FootNote>}
    </Page>
  );
}
