// What is sealed: numbers that open papers. No model and no list ever sees one, and here each is dots until the lock is opened for it.
import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { COPY, NAMES } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { step } from '../../lock.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { LockIcon } from '../../parts/icons.tsx';
import { announce } from '../../parts/announce.tsx';
import { Button, Card, FootNote, Pair, Title } from '../../parts/words.tsx';
import { LockOffer } from './devices.tsx';
import { useLock } from './gate.tsx';

const S = COPY.keys.sealed;
/** A value goes back behind its dots by itself, and when the page is left or covered. */
const SEEN = 30_000;

export function SealedScreen() {
  const v = useView('sealed', {}), shown = useSignal<{ kind: string; value: string } | undefined>(undefined), kind = useSignal(''), value = useSignal(''), taken = useSignal(''), lock = useLock();
  useEffect(() => {
    const hide = () => { shown.value = undefined; }, away = () => { if (document.hidden) hide(); };
    document.addEventListener('visibilitychange', away);
    return () => { document.removeEventListener('visibilitychange', away); hide(); value.value = ''; };
  }, []);
  // A page that says "nothing" asks first. Only a device with a vault has anybody to ask.
  const vault = !!status.value && status.value.sync !== 'none';
  useEffect(() => { if (vault) void step({ step: 'hear' }).catch(() => {}); }, [vault]);
  useEffect(() => { if (!shown.value) return; const t = setTimeout(() => { shown.value = undefined; }, SEEN); return () => clearTimeout(t); }, [shown.value]);
  const show = (k: string) => lock.open(async () => { const d = await step({ step: 'show', kind: k }); if (d.value !== undefined) shown.value = { kind: k, value: d.value }; return d; });
  const kept = v?.rows.filter((r) => r.set) ?? [], now = kind.value || v?.rows.find((r) => !r.set)?.kind || v?.rows[0]?.kind || '';
  const seal = async (over?: true) => {
    const what = value.value, cmd = { do: 'seal' as const, kind: now, value: what };
    taken.value = '';
    // One of this kind is there already. That is said before the lock is asked for, and nothing takes its place without a yes.
    if (!over && kept.some((r) => r.kind === now)) { const d = await run(cmd); taken.value = d.taken ? d.line ?? '' : ''; if (d.taken) announce(taken.value); return; }
    void lock.open(async () => { const d = await run({ ...cmd, ...(over ? { over } : {}) }); if (d.taken) taken.value = d.line ?? ''; if (d.ok) { value.value = ''; kind.value = ''; shown.value = undefined; } return d.taken ? { ok: true } : d; });
  };
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={v.note}>{NAMES.sealed}</Title>}
      {v && (kept.length ? (
        <Card><ul role="list" class="rows ruled in-card sealed-list">
          {kept.map((r) => {
            const seen = shown.value?.kind === r.kind ? shown.value.value : undefined;
            return (
              // The row is drawn a moment before the sealing has reported back. Until then the lock takes no other work, and the button says so.
              <li key={r.kind} class="row">
                <div class="row-in">
                  <span class="name"><strong>{r.name}</strong><span class="note">{r.use}</span></span>
                  <button type="button" class="sealed-value" aria-label={seen === undefined ? `${S.show} ${r.name}` : `${S.hide} ${r.name}`} aria-disabled={seen === undefined && lock.busy} onClick={() => { if (seen === undefined) void show(r.kind); else shown.value = undefined; }}>{seen ?? S.dots}</button>
                </div>
                {seen !== undefined && <Button look="text" onClick={() => { shown.value = undefined; if (r.id) void run({ do: 'forget', id: r.id }); }}>{S.forget}</Button>}
              </li>
            );
          })}
        </ul></Card>
      ) : <p class="gutter second">{v.none}</p>)}
      {lock.gate}
      {v && status.value?.lock !== 'none' && <FootNote>{S.works}</FootNote>}
      <LockOffer when={!!v && status.value?.lock === 'none' && status.value.sync !== 'none'} />
      {v && status.value?.lock !== 'none' && (
        <form class="to-lock" onSubmit={(e) => { e.preventDefault(); void seal(); }}>
          <p>{S.typed}</p>
          <label><span class="hidden">{S.what}</span><select value={now} onChange={(e) => { kind.value = e.currentTarget.value; value.value = ''; taken.value = ''; }}>{v.rows.map((r) => <option key={r.kind} value={r.kind}>{r.name}</option>)}</select></label>
          <label class="into"><LockIcon /><span class="hidden">{S.value}</span><input type={now === 'born' ? 'date' : 'password'} placeholder={S.value} autocomplete="off" value={value.value} onInput={(e) => { value.value = e.currentTarget.value; }} /></label>
          {taken.value && <><p role="status">{taken.value}</p><Pair><Button look="main" small disabled={lock.busy} onClick={() => void seal(true)}>{S.over}</Button><Button small onClick={() => { value.value = ''; taken.value = ''; }}>{S.keep}</Button></Pair></>}
          {value.value && !taken.value && <Button type="submit" small disabled={lock.busy}>{S.seal}</Button>}
        </form>
      )}
      {v && <FootNote>{S.never}</FootNote>}
      {v && <FootNote>{S.stops}</FootNote>}
    </Page>
  );
}
