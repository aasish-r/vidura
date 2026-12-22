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
import { copyText } from '../../save.ts';
import { useLock } from './gate.tsx';

const R = COPY.keys.recovery;

export function RecoveryScreen() {
  const v = useView('recovery', {}), key = useSignal(''), copied = useSignal<boolean | undefined>(undefined), stuck = useSignal(false), lock = useLock();
  useEffect(() => () => { key.value = ''; }, []);
  const make = (without?: true) => lock.open(async () => { const d = await step({ step: 'paper', ...(without ? { without } : {}) }); if (d.paper) { key.value = d.paper; stuck.value = false; } else stuck.value = d.need === 'finger'; return d; });
  const copy = async () => { copied.value = await copyText(key.value); announce(copied.value ? R.copied : R.notCopied); };
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={v.about}>{NAMES.recovery}</Title>}
      {key.value ? (
        <Card label={NAMES.recovery}>
          <p class="paper-key" data-paper>{key.value.split('-').map((four, i) => <span key={i}>{four}{i < 7 && <span class="hidden">-</span>}</span>)}</p>
          <p class="second">{R.once}</p>
          <Pair><Button look="main" small onClick={() => { key.value = ''; back(); }}>{R.wrote}</Button><Button small onClick={() => void copy()}>{copied.value ? R.copied : R.copy}</Button></Pair>
          {copied.value === false && <p class="second">{R.notCopied}</p>}
        </Card>
      ) : v && (
        <>
          <div class="gutter"><Voice>{v.note}</Voice></div>
          <Card>
            <ul role="list" class="ticks">{R.points.map((p) => <li key={p}><span class="plan"><Tick /></span><span>{p}</span></li>)}</ul>
            {v.can ? <Pair><Button look="main" small disabled={lock.busy} onClick={() => void make()}>{v.state === 'kept' ? R.another : R.show}</Button><Button small onClick={back}>{R.later}</Button></Pair> : <p class="second">{R.invite}</p>}
          </Card>
          {lock.gate}
          {stuck.value && <div class="gutter"><Button look="text" onClick={() => void make(true)}>{R.without}</Button><p class="second">{R.withoutNote}</p></div>}
          <FootNote>{v.state === 'kept' ? `${R.ends} ${R.others}` : R.others}</FootNote>
        </>
      )}
    </Page>
  );
}
