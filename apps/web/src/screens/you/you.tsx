// You: what is known, what is read, what leaves, and the two ways out. And what one answer used.
import { useSignal } from '@preact/signals';
import type { Asks, Go, Out } from '@vidura/engine';
import { useEffect } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { came } from '../../mail-said.ts';
import { byPhone, client, elsewhere, reading, toGoogle } from '../../mail.ts';
import { MADE } from '../../mistakes.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Chevron } from '../../parts/icons.tsx';
import { Older } from '../../parts/leave.tsx';
import { To } from '../../parts/link.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Button, FootNote, Pair, Title, Undo, useRefused, Voice } from '../../parts/words.tsx';
import { askPhone, lookAgain, rowState } from '../../phone.ts';
import { Paper } from '../../parts/paper.tsx';
import { PRIVACY } from '../../privacy.ts';
import { send } from '../../say/say.ts';
import { Group } from './known.tsx';
import { Speaks } from './speaks.tsx';
import { Counted, TellMakers } from './makers.tsx';

export function YouScreen() {
  const v = useView('you', {});
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={v.address}>{v.name}</Title>}
      {v?.groups.map((g) => <Group key={g.title} title={g.title} rows={g.rows} />)}
      {v && (
        <section class="gutter group">
          <h2 class="label">{COPY.records}</h2>
          <Rows>{v.exits.map((x) => <li key={x.id} class="row list-row"><button type="button" class="row-in" onClick={() => send(x.say)}><span class="name">{x.name}<span class="note">{x.note}</span></span><Chevron /></button></li>)}</Rows>
        </section>
      )}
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

type Source = Out<'reads'>['rows'][number];
const list = new Intl.ListFormat('en', { type: 'conjunction' }), upper = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
/** What the phone found wins over what the records know, because it is about now. "On" is said only of what was really read. */
function Reading({ r }: { r: Source }) {
  const refused = useRefused(), connect = async (source: Exclude<Source['source'], 'files'>, on: boolean) => { refused.told(await run({ do: 'connect', source, on })); };
  const how = r.on && r.can ? rowState(r.source) : undefined, S = COPY.source, shut = how?.is === 'no' || how?.is === 'ask';
  const note = !how ? r.note : how.is === 'on' ? how.some ? S.soFar(upper(list.format(how.came.map((n) => S.names[n])))) : r.note : how.is === 'ask' || how.is === 'no' ? r.came ? S.stopped : r.note : how.is === 'empty' && r.came ? r.note : S[how.is];
  const on = how ? how.is === 'on' || (how.is === 'empty' && r.came) : r.came;
  const turn = r.source as 'mail', again = how?.is === 'refused' || how?.is === 'failed';
  return (
  <li class={again ? 'row list-row used-row' : 'row list-row'}><div class="row-in">
    <span class="name">{r.name}<span class="note">{note}</span>{refused.line}</span>
    {r.source === 'files' || (!r.can && r.on) ? r.right && <span class={on ? 'right plan strong' : 'right'}>{r.right}</span>
      : r.can && (shut ? <Button small onClick={() => void askPhone(r.source)}>{COPY.connect}</Button>
        : r.on ? <button type="button" class={on ? 'right plan strong is-on' : 'right is-on'} aria-label={on ? COPY.turnOff(r.name) : S.turnOff(r.name)} onClick={() => void connect(turn, false)}>{on ? S.on : S.notYet}</button>
        : <Button small onClick={() => void connect(turn, true)}>{COPY.connect}</Button>)}
  </div>{again && <div class="ways"><button type="button" class="used" onClick={() => void lookAgain()}>{S.again}</button></div>}</li>
  );
}

/** Mail in a browser: what Google will show is said before Google's page opens, and no is as easy as yes. Then one tap for each reading, and one to stop. */
function MailRow({ r }: { r: Source }) {
  // The phone asks Google itself as soon as mail is switched on, reads by itself from then on, and gives the leave back when it is switched off.
  const shut = byPhone && r.on && ['ask', 'no'].includes(rowState('mail')?.is ?? ''), read = async () => { if (!byPhone) { await toGoogle('read'); return; } if (shut) { await askPhone('mail'); return; } if (r.on) { reading.value = true; try { await lookAgain(true); } finally { reading.value = false; } return; } refused.told(await run({ do: 'connect', source: 'mail', on: true })); asking.value = false; }, end = async () => { if (!byPhone) await toGoogle('stop'); };
  const M = COPY.mail, asking = useSignal(false), left = useSignal<Asks | undefined>(undefined), refused = useRefused();
  const stop = async () => { came.value = undefined; const d = refused.told(await run({ do: 'connect', source: 'mail', on: false })); if (!d.ok) return; left.value = d.asks; if (!d.asks) await end(); };
  const settle = async (option: string) => { const d = refused.told(await run({ do: 'paper', paper: left.value!.paper, key: left.value!.key, option })); left.value = undefined; if (d.ok) await end(); return d; };
  return (
    <li class="row list-row used-row"><div class="row-in">
      <span class="name">{r.name}<span class="note">{reading.value ? M.busy : r.note}</span>{refused.line}</span>
      {!r.on && !asking.value && !left.value && <Button small onClick={() => { asking.value = true; }}>{COPY.connect}</Button>}
    </div>
    {came.value && <div class="mail-said" role="status"><Voice>{came.value.line}</Voice>{came.value.change && <Undo key={came.value.change} change={came.value.change} />}{came.value.revoke && <a class="used" href="https://myaccount.google.com/connections" rel="noreferrer">{M.atGoogle}</a>}</div>}
    {left.value && <Paper title={M.stop} asks={left.value} onAnswer={settle} />}
    {asking.value && !r.on && <div class="mail-asks"><h2>{M.next}</h2><p>{M.warns}</p><p>{M.wide}</p><p>{M.keeps}</p><p>{M.without}</p><Pair><Button look="firm" onClick={() => void read()}>{M.on}</Button><Button look="firm" onClick={() => { asking.value = false; }}>{M.no}</Button></Pair></div>}
    {r.on && !reading.value && <div class="ways"><Button small onClick={() => void read()}>{shut ? COPY.connect : M.again}</Button><button type="button" class="used" onClick={() => void stop()}>{M.stop}</button></div>}
    </li>
  );
}

/** At the old address: one line, and the way there. */
function MailElsewhere() { const [before, name, after] = COPY.mail.elsewhere(new URL(elsewhere).host); return <p class="gutter mail-elsewhere">{before}<a class="used" href={`${elsewhere}/#/reads`}>{name}</a>{after}</p>; }

export function ReadsScreen() {
  const v = useView('reads', {});
  // The phone's settings are another app. Whoever comes back from there finds what is true now.
  useEffect(() => { const seen = () => { if (document.visibilityState === 'visible') lookAgain(); }; seen(); document.addEventListener('visibilitychange', seen); return () => document.removeEventListener('visibilitychange', seen); }, []);
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <div class="line"><Voice heading>{v.line}</Voice></div>}
      {v && <div class="gutter-card stack"><div class="card"><ul role="list" class="rows ruled in-card">{v.rows.map((r) => (r.source === 'mail' && (client || byPhone) ? <MailRow key={r.source} r={r} /> : <Reading key={r.source} r={r} />))}</ul></div>
        <To place={v.leaves.go!} class="card link-card"><span>{v.leaves.name}</span><Chevron /></To></div>}
      {v && elsewhere && <MailElsewhere />}
      {v && <FootNote>{v.foot}</FootNote>}
      {v && <Speaks />}
    </Page>
  );
}

export function LeavesScreen() {
  const v = useView('leaves', {}), refused = useRefused();
  // The yes, and taking it back. It is the same answer that the question at the first sentence, or on the day, gets.
  const allow = async (source: 'model' | 'counts', on: boolean) => { refused.told(await run({ do: 'connect', source, on })); };
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title>{v.title}</Title>}
      <Older />
      {v && <div class="gutter leaves">{v.promises.map((p) => <section key={p.id}><h2>{p.title}</h2><p>{p.text}</p>{p.when && <p class="plan strong">{p.when}</p>}{p.change && <div><Button small onClick={() => void allow(p.id === 'counts' ? 'counts' : 'model', p.change!.on)}>{p.change.label}</Button>{refused.line}</div>}</section>)}</div>}
      {v && <FootNote>{v.foot}</FootNote>}
      {v?.counts && <Counted v={v.counts} />}
      {v?.tell && <TellMakers v={v.tell} />}
      {v && v.log.length > 0 && <Group title={COPY.whatWent} rows={v.log} />}
      <p class="gutter"><a class="used" href={PRIVACY}>{COPY.privacy}</a></p>
      {MADE && <FootNote>{COPY.version(MADE)}</FootNote>}
    </Page>
  );
}
