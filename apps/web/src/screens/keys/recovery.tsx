// The key on paper: made here, shown once, and kept nowhere. Not in the page's drawer, not in the history, not in a view.
import { useSignal } from '@preact/signals';
import type { KeyStep } from '@vidura/engine';
import { useEffect } from 'preact/hooks';
import { COPY, NAMES } from '../../copy.ts';
import { useView } from '../../engine.ts';
import { step } from '../../lock.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Tick } from '../../parts/icons.tsx';
import { Button, Card, Field, FootNote, Pair, Title, Voice } from '../../parts/words.tsx';
import { back } from '../../router.ts';
import { copyText } from '../../save.ts';
import { useLock } from './gate.tsx';
import { Mine } from './mine.tsx';

const R = COPY.keys.recovery;

export function RecoveryScreen() {
  const v = useView('recovery', {}), key = useSignal(''), said = useSignal(''), copied = useSignal<boolean | undefined>(undefined), asked = useSignal(''), last = useSignal(''), wrong = useSignal(''), lock = useLock(true);
  useEffect(() => () => { key.value = ''; }, []);
  const tell = (words: string | undefined) => { said.value = words ?? ''; if (words) announce(words); };
  const made = async () => { const d = await step({ step: 'paper' }); if (d.paper) { key.value = d.paper; tell(d.line); } return d; };
  /** One that has waited its days here needs no lock any more. */
  const make = () => (v?.asked?.here && v.asked.ready ? made() : lock.open(made));
  /** No lock is at hand: ask now, and make it here some days later. */
  const wait = async (how: 'wait' | 'stop') => { const d = await step({ step: how }); asked.value = d.line ?? ''; if (d.line) announce(d.line); };
  /** The key was made some days ago, and nobody has said that it is on paper. */
  const have = () => lock.open(async () => { const d = await step({ step: 'have', last: last.value }); if (d.ok) { last.value = ''; asked.value = d.line ?? ''; if (d.line) announce(d.line); return d; } if (d.need) return d; wrong.value = d.line ?? COPY.keys.failed; return { ok: true }; });
  const haveNot = async () => { const d = await step({ step: 'haveNot' }); asked.value = d.line ?? ''; if (d.line) announce(d.line); };
  /** Only now does it count, and the one before it stops working. */
  const wrote = async () => { const d = await step({ step: 'wrote' }); if (!d.ok) { tell(d.line ?? COPY.keys.failed); return; } key.value = ''; back(); };
  /** Somebody came in with this key before it was confirmed. If that is not her, the key goes with them, and a new one is made. */
  const whose = (how: Extract<KeyStep, { step: 'vouch' | 'remove' }>) => lock.open(async () => { const d = await step(how); if (d.ok) { if (how.step === 'remove') { key.value = ''; asked.value = d.line ?? ''; } tell(d.line); } return d; });
  const copy = async () => { copied.value = await copyText(key.value); announce(copied.value ? R.copied : R.notCopied); };
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={v.about}>{NAMES.recovery}</Title>}
      {key.value ? (
        <Card label={NAMES.recovery}>
          <p class="paper-key" data-paper>{key.value.split('-').map((four, i) => <span key={i}>{four}{i < 7 && <span class="hidden">-</span>}</span>)}</p>
          <p class="second">{R.once}</p>
          {said.value && <p class="second">{said.value}</p>}
          {v?.came ? <Mine ask={v.came.line} busy={lock.busy} onYes={(number) => whose({ step: 'vouch', id: v.came!.id, number })} onNo={() => whose({ step: 'remove', id: v.came!.id })} /> : <Pair><Button look="main" small onClick={() => void wrote()}>{R.wrote}</Button><Button small onClick={() => void copy()}>{copied.value ? R.copied : R.copy}</Button></Pair>}
          {lock.gate}
          {copied.value === false && <p class="second">{R.notCopied}</p>}
        </Card>
      ) : v && (
        <>
          <div class="gutter"><Voice>{v.asked?.line ?? v.note}</Voice></div>
          {v.eight && <Card><form class="keys-form" onSubmit={(e) => { e.preventDefault(); void have(); }}><p>{v.eight}</p><Field label={COPY.keys.eight.label} wrong={wrong.value} value={last.value} autocomplete="off" autocapitalize="characters" spellcheck={false} onInput={(e) => { last.value = e.currentTarget.value; wrong.value = ''; }} /><Pair><Button look="main" type="submit" small disabled={lock.busy || last.value.replace(/[\s-]/g, '').length < 8}>{COPY.keys.eight.yes}</Button><Button small onClick={() => void haveNot()}>{COPY.keys.eight.no}</Button></Pair></form></Card>}
          {v.asked && <div class="gutter"><Button small onClick={() => void wait('stop')}>{COPY.keys.asked.stop}</Button></div>}
          {asked.value && !v.asked && <p class="gutter second">{asked.value}</p>}
          <Card>
            <ul role="list" class="ticks">{R.points.map((p) => <li key={p}><span class="plan"><Tick /></span><span>{p}</span></li>)}</ul>
            {v.can ? <Pair><Button look="main" small disabled={lock.busy} onClick={() => void make()}>{v.state === 'kept' ? R.another : R.show}</Button><Button small onClick={back}>{R.later}</Button></Pair> : <p class="second">{R.invite}</p>}
          </Card>
          {lock.gate}
          {lock.shut && !v.asked && <div class="gutter"><Button look="text" onClick={() => void wait('wait')}>{R.without}</Button><p class="second">{v.without ?? R.withoutNote}</p></div>}
          <FootNote>{v.state === 'kept' ? `${R.ends} ${R.others}` : R.others}</FootNote>
        </>
      )}
    </Page>
  );
}
