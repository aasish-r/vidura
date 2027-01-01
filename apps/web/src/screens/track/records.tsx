// The records behind Track: every entry, what is had and owed, and the health record. Lists, and nothing that is worked out here.
import type { Go, Out, Row } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { To } from '../../parts/link.tsx';
import { aboutDose, ListRow, Rows } from '../../parts/rows.tsx';
import { Button, FootNote, Title, useRefused, Voice } from '../../parts/words.tsx';
import { Examples } from '../../parts/examples.tsx';
import { RowCard } from './index.tsx';

type Entry = Out<'entries'>['groups'][number]['rows'][number];

/** A payment: what it was, what kind, and how much. One that nobody has sorted asks, once, in its place. */
function EntryRow({ row }: { row: Entry }) {
  const refused = useRefused(), sort = async (into: string) => { refused.told(await run({ do: 'edit', id: row.id, set: { into } })); };
  const words = <><span class="name" dir="auto">{row.name}</span>{row.note && <span class="kind">{row.note}</span>}<span class="amount">{row.right}</span></>;
  return (
    <li class={`entry tone-${row.tone ?? 'plain'}${row.asks ? ' unsure' : ''}`}>
      {row.go ? <To place={row.go} class="entry-in">{words}</To> : <div class="entry-in">{words}</div>}
      {row.why && <details class="entry-why"><summary>{COPY.whyMail}</summary><p dir="auto">{row.why}</p></details>}
      {row.asks && <div class="entry-asks"><span class="second">{row.asks.text}</span>{row.asks.options.map((o) => <Button key={o.key} small aria-label={`${row.name}: ${o.label}`} onClick={() => void sort(o.key)}>{o.label}</Button>)}{refused.line}</div>}
    </li>
  );
}
export function EntriesScreen({ at }: { at: Extract<Go, { to: 'entries' }> }) {
  const v = useView('entries', { ...(at.line ? { line: at.line } : {}), ...(at.month ? { month: at.month } : {}) }), near = [v?.before, v?.after].filter((r): r is Row => !!r);
  return (
    <Page ready={!!v}>
      <BackBar right={v?.month} />
      {v && (
        <>
          <Title note={v.line}>{v.title}</Title>
          {v.uncovered && <p class="gutter second uncovered">{v.uncovered}</p>}
          <div class="gutter entries">{v.groups.map((g) => <section key={g.title}><h2 class="label">{g.title}</h2><ul role="list">{g.rows.map((r) => <EntryRow key={r.id} row={r} />)}</ul></section>)}</div>
          {v.foot && <FootNote>{v.foot}</FootNote>}
          {v.examples && <div class="gutter"><Examples of={v.examples} /></div>}
          {near.length > 0 && <div class="gutter quiet-links"><Rows>{near.map((r) => <ListRow key={r.id} row={r} />)}</Rows></div>}
        </>
      )}
    </Page>
  );
}

export function HaveOweScreen() {
  const v = useView('haveOwe', {});
  return (
    <Page ready={!!v}>
      <BackBar right={v?.day} />
      {v && (
        <>
          <Title note={v.foot}>Have and owe</Title>
          {v.have.length > 0 && <section class="titled figures"><h2 class="label">{COPY.have}</h2><RowCard rows={v.have} /></section>}
          {v.owe.length > 0 && <section class="titled figures"><h2 class="label">{COPY.owe}</h2><RowCard rows={v.owe} /></section>}
          {v.free && <div class="free"><p>{v.free.text}</p><p class="note">{v.free.note}</p></div>}
          {v.examples && <div class="gutter"><Examples of={v.examples} /></div>}
        </>
      )}
    </Page>
  );
}

/** Its detail stands at the right, as on every row of the record. */
const beside = (r: Row): Row => (r.note && !r.right ? { ...r, right: r.note, note: undefined } : r);
export function HealthScreen() {
  const v = useView('health', {}), parts = v ? ([[COPY.ongoing, [...v.about, ...v.medicines]], [COPY.comingUp, v.coming], [COPY.papers, v.papers]] as const).filter(([, rows]) => rows.length) : [];
  return (
    <Page ready={!!v}>
      <BackBar right={v?.name} />
      {v && <Title>{COPY.healthRecord}</Title>}
      {v?.line && <div class="line under-title"><Voice>{v.line}</Voice></div>}
      {v?.examples && <div class="gutter"><Examples of={v.examples} /></div>}
      {parts.map(([title, rows]) => <section key={title} class="titled"><h2 class="label">{title}</h2><RowCard rows={rows.map(beside)} /></section>)}
    </Page>
  );
}

type Med = Out<'medicines'>['now'][number];
/** One medicine: a tap opens the page that it has, with its doses. What it was before stands under it. */
const MedRow = ({ m }: { m: Med }) => (
  <li class="med">
    <To place={m.go} class="med-in">
      <span class="med-top"><span class="name" dir="auto">{m.name}</span>{m.amount && <span class="med-dose">{m.amount}</span>}</span>
      <span class="med-more second">{m.often && <span>{m.often}</span>}{m.since && <span>{m.since}</span>}</span>
      {m.later && <span class="med-later second">{m.later}</span>}
    </To>
    {m.before && <ul role="list" class="med-before second">{m.before.map((x) => <li key={x}>{x}</li>)}</ul>}
    {m.words && <p class="med-words second" dir="auto">“{m.words}”</p>}
  </li>
);
/** Every medicine of one person, now and earlier. Each other person stands behind a tap with their name (the owner, 1 January 2027). */
export function MedicinesScreen({ at }: { at: Extract<Go, { to: 'medicines' }> }) {
  const v = useView('medicines', at.about ? { about: at.about } : {}), lists = v ? ([[COPY.nowTaken, v.now], [COPY.earlierTaken, v.earlier]] as const).filter(([, all]) => all.length) : [];
  return (
    <Page ready={!!v} look={aboutDose({ dose: true })}>
      <BackBar right={v?.name} />
      {v && <Title {...(v.note ? { note: v.note } : {})}>{v.title}</Title>}
      {v?.line && <div class="line under-title"><Voice>{v.line}</Voice></div>}
      {!!v?.warn.length && <section class="titled"><h2 class="label">{COPY.mustNotHave}</h2><RowCard rows={v.warn} /></section>}
      {lists.map(([title, all]) => <section key={title} class="titled"><h2 class="label">{title}</h2><ul role="list" class="card row-card meds">{all.map((m) => <MedRow key={m.id} m={m} />)}</ul></section>)}
      {!!v?.others.length && <section class="titled"><h2 class="label">{COPY.otherPeople}</h2><RowCard rows={v.others} /></section>}
      {v?.foot && <FootNote>{v.foot}</FootNote>}
    </Page>
  );
}
