// Who can open these records, and taking out what is lost.
import { useSignal } from '@preact/signals';
import type { Go } from '@vidura/engine';
import { COPY, NAMES } from '../../copy.ts';
import { askToKeep, promised, run, status, useView } from '../../engine.ts';
import { isOlder, step } from '../../lock.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { LoadAgain } from '../../parts/load-again.tsx';
import { ListRow, Rows, Told } from '../../parts/rows.tsx';
import { Button, Card, Pair, Title, Voice } from '../../parts/words.tsx';
import { back } from '../../router.ts';
import { livesAt, onlyGoogle } from '../../google-on.ts';
import { toGoogle } from '../../google-way.ts';
import { useLock } from './gate.tsx';
import { GoogleButton } from './google.tsx';

const D = COPY.keys.devices, ONE = COPY.keys.device;

export function DevicesScreen() {
  const v = useView('devices', {}), s = status.value, said = useSignal(''), asking = useSignal(false), lock = useLock(true);
  const renew = () => lock.open(async () => { const d = await step({ step: 'renew' }); if (d.ok) { said.value = d.line ?? ''; announce(said.value); } return d; });
  // While it looks again nothing is stopped. The button stays, or whoever uses a keyboard would lose their place.
  const ask = async (what: 'goOn' | 'again') => { asking.value = what === 'again'; const d = await step({ step: what }); asking.value = false; said.value = d.line ?? ''; if (said.value) announce(said.value); };
  return (
    <Page ready={!!v}>
      <BackBar />
      {/* From the status, which is always of now. A view is first drawn as it was seen last, and this sentence may not be old. */}
      {v && <Title note={s?.copy ?? v.copy}>{NAMES.devices}</Title>}
      {/* At the older address nobody can sign in with Google, so nobody is told to. What to do there stands below. */}
      {v?.line && !(livesAt && s?.alone) && <div class="gutter"><Voice>{v.line}</Voice></div>}
      {s?.stopped === 'update' && <div class="gutter"><LoadAgain /></div>}
      {said.value && <p class="gutter second">{said.value}</p>}
      {s?.goOn && <div class="gutter"><Button look={s.stopped === 'broken' ? 'main' : 'plain'} onClick={() => void ask('goOn')}>{D.goOn}</Button></div>}
      {s?.stopped === 'copy' && <div class="gutter"><Button look="main" disabled={lock.busy} onClick={() => void renew()}>{D.renew}</Button></div>}
      {lock.gate}
      {(s?.stopped === 'fault' || asking.value) && <div class="gutter"><Button look="main" onClick={() => void ask('again')}>{D.again}</Button></div>}
      {livesAt && v && <p class="gutter second">{D.olderPlace}</p>}
      {onlyGoogle && v && !v.google && !s?.stopped && <div class="gutter"><GoogleButton /></div>}
      {v && v.devices.length > 0 && <section class="gutter"><h2 class="label">{D.list}</h2><Rows>{v.devices.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {v && v.ways.length > 0 && <section class="gutter"><h2 class="label">{D.ways}</h2><Rows>{v.ways.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {v?.told && <Told rows={v.told} />}
      {promised.value === false && <div class="gutter"><p class="second">{D.mayClear}</p><Button look="text" onClick={() => void askToKeep()}>{D.askIt}</Button></div>}
    </Page>
  );
}

export function DeviceScreen({ at }: { at: Extract<Go, { to: 'device' }> }) {
  const v = useView('device', { id: at.id }), lock = useLock(true), line = useSignal(''), left = useSignal(''), files = useSignal(false), still = useSignal<string | undefined>(undefined), leaving = useSignal(false);
  /** Needs no lock: whoever closes it opens nothing, and nothing goes that is not elsewhere. */
  const leave = async () => { leaving.value = true; try { const d = await run({ do: 'leaveHere', ...(files.value ? { without: true as const } : {}), ...(still.value ? { still: still.value } : {}) }); if (!d.ok) { files.value = !!d.files; still.value = d.still; left.value = d.line ?? COPY.keys.failed; announce(left.value); } } finally { leaving.value = false; } };
  // Records from before Google have no key there: their own lock stands before this, as it always did.
  const out = async (key?: 'goes' | 'stays') => onlyGoogle && v?.is === 'device' && !await isOlder() ? toGoogle({ how: 'out', id: at.id, ...(key ? { key } : {}) }) : lock.open(async () => { const d = await step({ step: 'remove', id: at.id, ...(key ? { key } : {}) }); if (d.ok) { line.value = d.line ?? ''; announce(line.value); } return d; });
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={[v.note, v.number].filter(Boolean).join('. ')}>{v.name}</Title>}
      {line.value ? <div class="gutter"><Voice>{line.value}</Voice></div> : v && v.is !== 'gone' && (v.thisOne ? (
        <Card>
          <p>{ONE.thisOne}</p>{left.value ? <p>{left.value}</p> : <p class="second">{ONE.leaveNote}</p>}
          <Pair><Button small disabled={leaving.value} onClick={() => void leave()}>{files.value ? ONE.leaveWithout : still.value ? ONE.leaveStill : ONE.leave}</Button><Button small onClick={back}>{COPY.keys.notNow}</Button></Pair>
        </Card>
      ) : (
        <Card>
          <h2 class="strong">{v.is === 'device' ? ONE.lost : ONE.close}</h2>
          {v.wait && <p>{v.wait}</p>}{v.guest && <p>{v.guest}</p>}
          {v.is === 'device' ? v.lost.map((x) => <p key={x} class="second">{x}</p>) : <p class="second">{ONE.closeNote}</p>}
          {v.key ? <><p>{v.key}</p><Pair><Button look="main" small disabled={lock.busy} onClick={() => void out('goes')}>{ONE.outBoth}</Button><Button small disabled={lock.busy} onClick={() => void out('stays')}>{ONE.outOnly}</Button></Pair><Button look="text" onClick={back}>{ONE.not}</Button></>
            : <Pair><Button look="main" small disabled={lock.busy} onClick={() => void out()}>{v.is === 'device' ? ONE.out : ONE.close}</Button><Button small onClick={back}>{v.is === 'device' ? ONE.not : COPY.keys.notNow}</Button></Pair>}
        </Card>
      ))}
      {!line.value && lock.gate}
    </Page>
  );
}
