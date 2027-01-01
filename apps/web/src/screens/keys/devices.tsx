// Who can open these records, and taking out what is lost.
import { useSignal } from '@preact/signals';
import type { Go, KeyBack } from '@vidura/engine';
import { useEffect } from 'preact/hooks';
import { COPY, NAMES } from '../../copy.ts';
import { askToKeep, promised, run, status, useView } from '../../engine.ts';
import { getReady, makePasskey, passkeys, step } from '../../lock.ts';
import { mine } from '../../own.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { To } from '../../parts/link.tsx';
import { LoadAgain } from '../../parts/load-again.tsx';
import { CameIn, ListRow, Rows } from '../../parts/rows.tsx';
import { Button, Card, FootNote, Pair, Title, Voice, Why } from '../../parts/words.tsx';
import { back, go } from '../../router.ts';
import { onlyGoogle } from '../../google-on.ts';
import { toGoogle } from '../../google-way.ts';
import { useLock } from './gate.tsx';
import { GoogleButton } from './google.tsx';
import { Mine } from './mine.tsx';

const D = COPY.keys.devices, ONE = COPY.keys.device, LOCK = COPY.keys.lock;

/** The offer to lock the records with a fingerprint. Also for the first day, under the first thing that was kept. */
/** `when`: is it still to be offered? What came of it stays on the page after that. */
/** `first`: another device waits for it with this code, so it says no more than that, and the same touch lets that device in. */
export function LockOffer({ when, first, onDone }: { when: boolean; first?: string; onDone?: (how: 'taken' | 'no') => void }) {
  const said = useSignal(''), done = useSignal<KeyBack | undefined>(undefined), busy = useSignal(false), gate = useLock();
  useEffect(() => { void getReady(); }, []);
  const finish = (d: KeyBack, how: 'taken' | 'no' = 'taken') => { said.value = d.line ?? ''; done.value = d; announce(said.value); onDone?.(how); };
  const lock = async () => {
    if (busy.value) return;
    busy.value = true;
    try { const d = await makePasskey(undefined, first); if (d.ok) finish(d); else if (d.need) gate.ask(async () => { const e = await makePasskey(true, first); if (e.ok) finish(e); return e; }); else { said.value = d.line ?? COPY.keys.failed; announce(said.value); } } finally { busy.value = false; }
  };
  if (done.value) return <div class="gutter keys-form"><p class="second">{said.value}</p>{done.value.stays && <To place={{ to: 'recovery' }} class="used">{LOCK.paper}</To>}</div>;
  if (onlyGoogle || !when || passkeys.value === undefined) return null;
  if (!passkeys.value) return <Card><p>{mine(LOCK.cannot)}</p><To place={{ to: 'recovery' }} class="used">{LOCK.paper}</To></Card>;
  return (
    <Card>
      {first ? <Voice>{mine(LOCK.first)}</Voice> : <p>{mine(LOCK.line)}</p>}
      {said.value && <p class="second">{said.value} <To place={{ to: 'recovery' }} class="used">{LOCK.paper}</To></p>}
      {gate.gate ?? <Pair beside><Button look="main" small disabled={busy.value} onClick={() => void lock()}>{LOCK.yes}</Button><Button small onClick={() => finish({ ok: true, line: LOCK.no }, 'no')}>{COPY.keys.notNow}</Button></Pair>}
      {first && <Why><p>{mine(LOCK.firstWhy)}</p><To place={{ to: 'recovery' }} class="used">{LOCK.paper}</To></Why>}
    </Card>
  );
}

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
      {v?.line && <div class="gutter"><Voice>{v.line}</Voice></div>}
      {s?.stopped === 'update' && <div class="gutter"><LoadAgain /></div>}
      {said.value && <p class="gutter second">{said.value}</p>}
      {s?.goOn && <div class="gutter"><Button look={s.stopped === 'broken' ? 'main' : 'plain'} onClick={() => void ask('goOn')}>{D.goOn}</Button></div>}
      {s?.stopped === 'copy' && <div class="gutter"><Button look="main" disabled={lock.busy} onClick={() => void renew()}>{D.renew}</Button></div>}
      {lock.gate}
      {(s?.stopped === 'fault' || asking.value) && <div class="gutter"><Button look="main" onClick={() => void ask('again')}>{D.again}</Button></div>}
      <LockOffer when={!!v?.passkey && !s?.stopped} />
      {onlyGoogle && v && !v.google && !s?.stopped && <div class="gutter"><GoogleButton /></div>}
      {v && v.devices.length > 0 && <section class="gutter"><h2 class="label">{D.list}</h2><Rows>{v.devices.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {v && v.ways.length > 0 && !onlyGoogle && <section class="gutter"><h2 class="label">{D.ways}</h2><Rows>{v.ways.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {v?.told && <section class="gutter"><h2 class="label">{COPY.keys.told}</h2><Rows>{v.told.map((r) => (r.rows ? <CameIn key={r.id} row={r} rows={r.rows} /> : <ListRow key={r.id} row={r} />))}</Rows></section>}
      {v?.link && !onlyGoogle && <div class="gutter"><Button onClick={() => go({ to: 'link' })}>{D.add}</Button></div>}
      {promised.value === false && <div class="gutter"><p class="second">{D.mayClear}</p><Button look="text" onClick={() => void askToKeep()}>{D.askIt}</Button></div>}
      {v && v.devices.length > 0 && !v.link && !onlyGoogle && <FootNote>{mine(D.lone)}</FootNote>}
      {v && !v.devices.length && !onlyGoogle && <div class="gutter"><Button onClick={() => go({ to: 'enter' })}>{D.enter}</Button></div>}
    </Page>
  );
}

export function DeviceScreen({ at }: { at: Extract<Go, { to: 'device' }> }) {
  const v = useView('device', { id: at.id }), lock = useLock(true), line = useSignal(''), left = useSignal(''), files = useSignal(false), still = useSignal<string | undefined>(undefined), leaving = useSignal(false);
  /** Needs no lock: whoever closes it opens nothing, and nothing goes that is not elsewhere. */
  const leave = async () => { leaving.value = true; try { const d = await run({ do: 'leaveHere', ...(files.value ? { without: true as const } : {}), ...(still.value ? { still: still.value } : {}) }); if (!d.ok) { files.value = !!d.files; still.value = d.still; left.value = d.line ?? COPY.keys.failed; announce(left.value); } } finally { leaving.value = false; } };
  const out = (key?: 'goes' | 'stays') => onlyGoogle && v?.is === 'device' ? toGoogle({ how: 'out', id: at.id }) : lock.open(async () => { const d = await step({ step: 'remove', id: at.id, ...(key ? { key } : {}) }); if (d.ok) { line.value = d.line ?? ''; announce(line.value); } return d; });
  const mine = (number: string) => lock.open(async () => { const d = await step({ step: 'vouch', id: at.id, number }); if (d.ok) { line.value = d.line ?? ''; announce(line.value); } return d; });
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={[v.note, v.number].filter(Boolean).join('. ')}>{v.name}</Title>}
      {v?.guest && !line.value && <Card><Mine ask={v.guest} busy={lock.busy} onYes={mine} onNo={() => out()} /></Card>}
      {line.value ? <div class="gutter"><Voice>{line.value}</Voice></div> : v && v.is !== 'gone' && !v.guest && (v.thisOne ? (
        <Card>
          <p>{ONE.thisOne}</p>{left.value ? <p>{left.value}</p> : <p class="second">{ONE.leaveNote}</p>}
          <Pair><Button small disabled={leaving.value} onClick={() => void leave()}>{files.value ? ONE.leaveWithout : still.value ? ONE.leaveStill : ONE.leave}</Button><Button small onClick={back}>{COPY.keys.notNow}</Button></Pair>
        </Card>
      ) : (
        <Card>
          <h2 class="strong">{v.is === 'device' ? ONE.lost : ONE.close}</h2>
          {v.wait && <p>{v.wait}</p>}
          {v.is === 'device' ? v.lost.map((x) => <p key={x} class="second">{x}</p>) : <p class="second">{ONE.closeNote}</p>}
          {v.key ? <><p>{v.key}</p><Pair><Button look="main" small disabled={lock.busy} onClick={() => void out('goes')}>{ONE.outBoth}</Button><Button small disabled={lock.busy} onClick={() => void out('stays')}>{ONE.outOnly}</Button></Pair><Button look="text" onClick={back}>{ONE.not}</Button></>
            : <Pair><Button look="main" small disabled={lock.busy} onClick={() => void out()}>{v.is === 'device' ? ONE.out : ONE.close}</Button><Button small onClick={back}>{v.is === 'device' ? ONE.not : COPY.keys.notNow}</Button></Pair>}
        </Card>
      ))}
      {!line.value && lock.gate}
    </Page>
  );
}
