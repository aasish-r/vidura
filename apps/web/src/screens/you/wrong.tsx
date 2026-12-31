// "Tell us what went wrong": first what this device knows about it, and below that the line to the people who make Vidura, by a tap of its own. Fetched with the first tap. The engine looks up and words everything (engine, answers/wrong.ts).
import { useSignal } from '@preact/signals';
import type { Fix, Out, Wrong } from '@vidura/engine';
import { useEffect, useRef } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { engine, run, status, useView } from '../../engine.ts';
import type * as GoogleOn from '../../google-on.ts';
import { announce } from '../../parts/announce.tsx';
import type { Chevron } from '../../parts/icons.tsx';
import { Button, Voice } from '../../parts/words.tsx';
import { allowRinging, letItRing, lookAgain, notes } from '../../phone.ts';
import { go } from '../../router.ts';
import { W } from '../../wrong-copy.ts';
import type { TellForm } from './makers.tsx';

type Answer = Out<'wrong'>;
/** What the first screen has already. Handed over and not imported, or each of them would become a file of its own that every opening fetches. */
interface Given { Tell: typeof TellForm; Arrow: typeof Chevron; google: Pick<typeof GoogleOn, 'byPhone' | 'mailClient' | 'onlyGoogle'> }

/** It takes the cursor, or what is typed next would land in the bar below and be filed. */
function Form({ Tell, done }: { Tell: Given['Tell']; done: (line: string) => void }) {
  const t = useView('leaves', {})?.tell, box = useRef<HTMLDivElement>(null); useEffect(() => { const x = box.current; if (!t || !x) return; x.querySelector('textarea')?.focus({ preventScroll: true }); x.scrollIntoView({ block: 'nearest' }); }, [!!t]);
  return <div ref={box}>{t && <Tell note={t.note} max={t.max} done={done} />}</div>;
}
const Choices = ({ rows, pick, Arrow }: { Arrow: Given['Arrow']; rows: { key: string; label: string; note?: string }[]; pick: (key: string) => void }) => (
  <ul role="list" class="rows ruled">{rows.map((r) => <li key={r.key} class="row list-row"><button type="button" class="row-in" onClick={() => pick(r.key)}><span class="name" dir="auto">{r.label}{r.note && <span class="note">{r.note}</span>}</span><Arrow /></button></li>)}</ul>
);
/** `of`: the thing that a sentence named. */
export function Explained({ of, close, Tell, Arrow, google }: { of?: string; close: () => void } & Given) {
  const at = useSignal<{ what?: Wrong; of?: string }>({}), out = useSignal<Answer | undefined>(undefined), said = useSignal(''), telling = useSignal(false), busy = useSignal(false), box = useRef<HTMLElement>(null), taps = useRef(0);
  const ask = async (next: { what?: Wrong; of?: string }) => {
    const mine = ++taps.current; at.value = next; said.value = '';
    try { const marks = next.what === 'reminder' ? await notes() : [], a = await (await engine).once('wrong', { ...next, marks }); if (mine !== taps.current) return; out.value = a; if (a.line) announce([a.line, ...a.more ?? []].join(' ')); } catch { if (mine === taps.current) said.value = W.failed; }
    if (mine > 1) { box.current?.focus({ preventScroll: true }); box.current?.scrollIntoView({ block: 'nearest' }); }
  };
  useEffect(() => { void ask({}); }, []);
  const mend = async (f: Fix) => {
    if (busy.value) return; busy.value = true;
    try {
      if (f.do === 'go') { go(google.onlyGoogle && f.go!.to === 'enter' ? { to: 'devices' } : f.go!); return; }     // where Google is the way in, its button stands on the page of the devices
      if (f.do === 'mail') { if (google.byPhone) await lookAgain(true); else if (google.mailClient) { await (await import('../../mail.ts')).toGoogle('read'); return; } else { go({ to: 'reads' }); return; } }
      if (f.do === 'ring') { const how = await allowRinging(); if (how === 'failed') { said.value = COPY.notFinished; return; } }
      if (f.do === 'settings') { await letItRing(); return; }
      if (f.do === 'again') await run({ do: 'lookNow' });
      await ask(at.value);
    } catch { said.value = COPY.notFinished; } finally { busy.value = false; }
  };
  const a = out.value, { what } = at.value;
  return (
    <section class="card explained" tabIndex={-1} ref={box} aria-label={COPY.early.wrong}>
      {a?.ask && <h2>{a.ask}</h2>}
      {a?.kinds && <Choices Arrow={Arrow} rows={a.kinds} pick={(k) => void ask({ what: k as Wrong, ...(of ? { of } : {}) })} />}
      {a?.which && <Choices Arrow={Arrow} rows={a.which} pick={(k) => void ask({ what: what!, of: k })} />}
      {a?.line && <Voice>{a.line}</Voice>}
      {a?.more?.map((m) => <p key={m} class="second">{m}</p>)}
      {a?.fix && <Button small disabled={busy.value} onClick={() => void mend(a.fix!)}>{a.fix.label}</Button>}
      {said.value && <p class="second" role="status">{said.value}</p>}
      {a?.note && <p class="second">{a.note}</p>}
      <div class="under">{what && <Button look="text" class="quiet" onClick={() => void ask({})}>{W.else}</Button>}<Button look="text" class="quiet" onClick={close}>{W.close}</Button></div>
      {status.value?.tells && (telling.value ? <Form Tell={Tell} done={(line) => { telling.value = false; said.value = line; }} /> : <Button look="text" class="quiet" onClick={() => { said.value = ''; telling.value = true; }}>{W.makers}</Button>)}
    </section>
  );
}
