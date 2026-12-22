// The key on paper: made here, shown once, and kept nowhere. Not in the page's drawer, not in the history, not in a view.
import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { COPY, NAMES } from '../../copy.ts';
import { useView } from '../../engine.ts';
import { step } from '../../lock.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Tick } from '../../parts/icons.tsx';
import { Button, Card, FootNote, Pair, Title, Voice } from '../../parts/words.tsx';
import { back } from '../../router.ts';
import { useLock } from './gate.tsx';

const R = COPY.keys.recovery;

export function RecoveryScreen() {
  const v = useView('recovery', {}), key = useSignal(''), said = useSignal(''), copied = useSignal(false), stuck = useSignal(false), asked = useSignal(''), lock = useLock(true);
  useEffect(() => () => { key.value = ''; }, []);
  const made = async () => { const d = await step({ step: 'paper' }); if (d.paper) { key.value = d.paper; said.value = d.line ?? ''; stuck.value = false; } else stuck.value = d.need === 'finger'; return d; };
  /** One that has waited its three days here needs no lock any more. */
  const make = () => (v?.asked?.here && v.asked.ready ? made() : lock.open(made));
  /** No lock is at hand: ask now, and make it here in three days. */
  const wait = async (how: 'wait' | 'stop') => { const d = await step({ step: how }); asked.value = d.line ?? ''; if (d.ok) stuck.value = false; if (d.line) announce(d.line); };
  /** Only now does it count, and the one before it stops working. */
  const wrote = async () => { const d = await step({ step: 'wrote' }); if (!d.ok) { said.value = d.line ?? ''; return; } key.value = ''; back(); };
  const copy = async () => { try { await navigator.clipboard.writeText(key.value); copied.value = true; } catch { /* no leave to use the clipboard: the key is on the page, to be written down */ } };
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={v.about}>{NAMES.recovery}</Title>}
      {key.value ? (
        <Card label={NAMES.recovery}>
          <p class="paper-key" data-paper>{key.value.split('-').map((four, i) => <span key={i}>{four}{i < 7 && <span class="hidden">-</span>}</span>)}</p>
          <p class="second">{R.once}</p>
          {said.value && <p class="second" role="status">{said.value}</p>}
          <Pair><Button look="main" small onClick={() => void wrote()}>{R.wrote}</Button><Button small onClick={() => void copy()}>{copied.value ? R.copied : R.copy}</Button></Pair>
        </Card>
      ) : v && (
        <>
          <div class="gutter"><Voice>{v.asked?.line ?? v.note}</Voice></div>
          {v.asked && <div class="gutter"><Button small onClick={() => void wait('stop')}>{COPY.keys.asked.stop}</Button></div>}
          {asked.value && <p class="gutter second" role="status">{asked.value}</p>}
          <Card>
            <ul class="ticks">{R.points.map((p) => <li key={p}><span class="plan"><Tick /></span><span>{p}</span></li>)}</ul>
            {v.can ? <Pair><Button look="main" small disabled={lock.busy} onClick={() => void make()}>{v.state === 'kept' ? R.another : R.show}</Button><Button small onClick={back}>{R.later}</Button></Pair> : <p class="second">{R.invite}</p>}
          </Card>
          {lock.gate}
          {stuck.value && !v.asked && <div class="gutter"><Button look="text" onClick={() => void wait('wait')}>{R.without}</Button><p class="second">{R.withoutNote}</p></div>}
          <FootNote>{v.state === 'kept' ? `${R.ends} ${R.others}` : R.others}</FootNote>
        </>
      )}
    </Page>
  );
}
