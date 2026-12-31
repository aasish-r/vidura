// Bank mail on "What Vidura reads". Fetched where it is offered.
import type { Asks, Out } from '@vidura/engine';
import { useSignal } from '@preact/signals';
import { COPY } from '../../copy.ts';
import { run } from '../../engine.ts';
import { after, far, reading, toGoogle, yearByPhone } from '../../mail.ts';
import { M } from '../../mail-copy.ts';
import { byPhone } from '../../google-on.ts';
import { came } from '../../mail-said.ts';
import { Paper } from '../../parts/paper.tsx';
import { Button, Pair, Undo, useRefused, Voice } from '../../parts/words.tsx';
import { askPhone, lookAgain, phone, rowState } from '../../phone.ts';

// What came of a reading, from the page before this one.
after();

/** Mail in a browser: what Google will show is said before Google's page opens, and no is as easy as yes. Then one tap for each reading, and one to stop. */
export function MailRow({ r }: { r: Out<'reads'>['rows'][number] }) {
  // The phone asks Google itself as soon as mail is switched on, reads by itself from then on, and gives the leave back when it is switched off.
  const is = byPhone && r.on ? rowState('mail')?.is : undefined, unknown = is === 'cannot', inYear = useSignal(false);
  const shut = byPhone && r.on && (is === 'ask' || is === 'no'), read = async () => { if (!byPhone) { await toGoogle('read'); return; } if (shut) { await askPhone('mail'); return; } if (r.on) { reading.value = true; try { await lookAgain(true); } finally { reading.value = false; } return; } refused.told(await run({ do: 'connect', source: 'mail', on: true })); asking.value = false; }, end = async () => { if (!byPhone) await toGoogle('stop'); };
  const asking = useSignal(false), left = useSignal<Asks | undefined>(undefined), refused = useRefused();
  const stop = async () => { came.value = undefined; const d = refused.told(await run({ do: 'connect', source: 'mail', on: false })); if (!d.ok) return; left.value = d.asks; if (!d.asks) await end(); };
  const settle = async (option: string) => { const d = refused.told(await run({ do: 'paper', paper: left.value!.paper, key: left.value!.key, option })); left.value = undefined; if (d.ok) await end(); return d; };
  const year = async () => { if (!byPhone) { await toGoogle('year'); return; } const p = await phone; came.value = undefined; inYear.value = reading.value = true; try { const d = await yearByPhone(run, (since) => p.sources.past?.(since) ?? Promise.resolve(null)); came.value = { line: d.line ?? M.failed, ...(d.change ? { change: d.change } : {}) }; } catch { came.value = { line: M.failed }; } finally { inYear.value = reading.value = false; } };
  return (
    <li class="row list-row used-row"><div class="row-in">
      <span class="name">{r.name}<span class="note">{reading.value ? (byPhone ? (inYear.value ? M.busyYear : M.busyPhone) : M.busy(far.value)) : r.note}</span>{refused.line}</span>
      {!r.on && !asking.value && !left.value && <Button small onClick={() => { asking.value = true; }}>{COPY.connect}</Button>}
    </div>
    {unknown && !reading.value && <div class="mail-said"><Voice>{M.unknown}</Voice></div>}
    {came.value && <div class="mail-said" role="status"><Voice>{came.value.line}</Voice>{came.value.change && <Undo key={came.value.change} change={came.value.change} />}{came.value.revoke && <a class="used" href="https://myaccount.google.com/connections" rel="noreferrer">{M.atGoogle}</a>}</div>}
    {left.value && <Paper title={M.stop} asks={left.value} onAnswer={settle} />}
    {asking.value && !r.on && <div class="mail-asks"><h2>{M.next}</h2><p>{M.warns}</p><p>{M.wide}</p><p>{M.keeps}</p><p>{M.without}</p><Pair><Button look="firm" onClick={() => void read()}>{M.on}</Button><Button look="firm" onClick={() => { asking.value = false; }}>{M.no}</Button></Pair></div>}
    {r.missing && !reading.value && !left.value && <div class="mail-missing">{!came.value?.line.includes(r.missing.line) && <Voice>{r.missing.line}</Voice>}<p>{r.missing.ways[0].text}</p>{r.missing.ways.length > 1 && <details><summary>{M.more}</summary>{r.missing.ways.slice(1).map((w) => <p key={w.key}>{w.text}</p>)}</details>}</div>}
    {r.on && !reading.value && <div class="ways"><Button small onClick={() => void read()}>{shut ? COPY.connect : M.again}</Button>{r.older && !shut && !unknown && <button type="button" class="used" onClick={() => void year()}>{M.year}</button>}<button type="button" class="used" onClick={() => void stop()}>{M.stop}</button></div>}
    </li>
  );
}

