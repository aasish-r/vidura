// The calendar on "What Vidura reads", in a browser that may ask Google. What Google will show is said before its page opens, and no is as easy as yes. Then one tap for each reading, and one to stop.
import type { Out } from '@vidura/engine';
import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { run } from '../../engine.ts';
import { cameBack, type Came, toGoogle } from '../../google.ts';
import { passing } from '../../google-on.ts';
import { Button, Pair, useRefused, Voice } from '../../parts/words.tsx';

const M = COPY.google;
/** What will be read, and what Google will show, before anybody is sent there. */
export const GoogleAsks = ({ onYes, onNo }: { onYes: () => void; onNo: () => void }) => <section class="google-asks" aria-label={M.title}>{M.asks.map((x) => <p key={x}>{x}</p>)}<Pair><Button small onClick={onYes}>{M.goOn}</Button><Button small look="plain" onClick={onNo}>{M.notNow}</Button></Pair></section>;
export function GoogleRow({ r }: { r: Out<'reads'>['rows'][number] }) {
  const asking = useSignal(false), came = useSignal<Came | undefined>(undefined), refused = useRefused(), on = !!r.google;
  useEffect(() => { came.value = cameBack(); }, []);
  const off = (how: 'read' | 'stop') => { try { toGoogle(how); } catch { came.value = { line: M.nowhere, ...(how === 'stop' ? { there: true } : {}) }; } };
  const stop = async () => { if (refused.told(await run({ do: 'connect', source: 'calendar', on: false })).ok) off('stop'); };
  if (passing.value) return <li class="row list-row google-row"><div class="row-in"><span class="name">{r.name}<span class="note" role="status">{M.busy}</span></span></div></li>;
  return (
    <li class="row list-row used-row google-row">
      <div class="row-in">
        <span class="name">{r.name}<span class="note">{on ? r.note : M.note}</span>{refused.line}</span>
        {on ? <span class="right plan strong">{COPY.source.on}</span> : !asking.value && <Button small onClick={() => { asking.value = true; came.value = undefined; }}>{COPY.connect}</Button>}
      </div>
      {came.value && <div class="google-said" role="status"><Voice>{came.value.line}</Voice>{came.value.there && <a class="used" href="https://myaccount.google.com/connections" rel="noreferrer">{M.atGoogle}</a>}</div>}
      {asking.value && !on && <GoogleAsks onYes={() => off('read')} onNo={() => { asking.value = false; }} />}
      {on && <div class="ways"><Button small onClick={() => off('read')}>{M.again}</Button><button type="button" class="used" onClick={() => void stop()}>{M.stop}</button></div>}
    </li>
  );
}
