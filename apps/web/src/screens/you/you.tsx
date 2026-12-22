// You: what is known, what is read, what leaves, and the two ways out. And what one answer used.
import { useSignal } from '@preact/signals';
import type { Go, Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { MADE } from '../../mistakes.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Chevron } from '../../parts/icons.tsx';
import { Older } from '../../parts/leave.tsx';
import { To } from '../../parts/link.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Button, FootNote, Title, useRefused, Voice } from '../../parts/words.tsx';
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
function Reading({ r }: { r: Source }) {
  const refused = useRefused(), connect = async (source: Exclude<Source['source'], 'files'>, on: boolean) => { refused.told(await run({ do: 'connect', source, on })); };
  return (
  <li class="row list-row"><div class="row-in">
    <span class="name">{r.name}<span class="note">{r.note}</span>{refused.line}</span>
    {r.source === 'files' || (!r.can && r.on) ? r.right && <span class="right plan strong">{r.right}</span>
      : r.can && (r.on ? <button type="button" class="right plan strong is-on" aria-label={COPY.turnOff(r.name)} onClick={() => void connect(r.source as 'mail', false)}>{r.right}</button> : <Button small onClick={() => void connect(r.source as 'mail', true)}>{COPY.connect}</Button>)}
  </div></li>
  );
}

export function ReadsScreen() {
  const v = useView('reads', {});
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <div class="line"><Voice heading>{v.line}</Voice></div>}
      {v && <div class="gutter-card stack"><div class="card"><ul role="list" class="rows ruled in-card">{v.rows.map((r) => <Reading key={r.source} r={r} />)}</ul></div>
        <To place={v.leaves.go!} class="card link-card"><span>{v.leaves.name}</span><Chevron /></To></div>}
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
