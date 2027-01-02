// One payment in a list: on the page of every entry, and among the last ones on the page of money.
import type { Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run } from '../../engine.ts';
import { To } from '../../parts/link.tsx';
import { MailBehind, OpenMail } from '../../parts/mail-behind.tsx';
import { Button, useRefused } from '../../parts/words.tsx';

type Entry = Out<'entries'>['groups'][number]['rows'][number];

/** A payment: what it was, what kind, and how much. One that nobody has sorted asks, once, in its place. */
export function EntryRow({ row }: { row: Entry }) {
  const refused = useRefused(), sort = async (key: string) => { refused.told(await run(row.asks?.check ? { do: 'check', id: row.id, right: key === 'right' } : { do: 'edit', id: row.id, set: { into: key } })); };
  const words = <><span class="name" dir="auto">{row.name}</span>{row.note && <span class="kind">{row.note}</span>}<span class="amount">{row.right}</span></>;
  return (
    <li class={`entry tone-${row.tone ?? 'plain'}${row.asks ? ' unsure' : ''}`}>
      {row.go ? <To place={row.go} class="entry-in">{words}</To> : <div class="entry-in">{words}</div>}
      {row.asks && row.mail ? <MailBehind of={row.mail} /> : row.why && <details class="entry-why"><summary>{COPY.whyMail}</summary><p dir="auto">{row.why}</p><OpenMail id={row.mail?.gmail} /></details>}
      {row.asks && <div class="entry-asks"><span class="second">{row.asks.text}</span>{row.asks.options.map((o) => <Button key={o.key} small aria-label={`${row.name}: ${o.label}`} onClick={() => void sort(o.key)}>{o.label}</Button>)}{refused.line}</div>}
    </li>
  );
}
