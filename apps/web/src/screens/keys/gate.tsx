// The lock, for whatever needs it: a sealed fact, a way in taken out, a locked statement. The phone asks for the finger by itself, and in a browser Google's key does it.
// Records from before Google have a lock of their own. There the passkey is asked first, straight from the tap, and the key on paper is there when that did not work.
import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { status } from '../../engine.ts';
import { hold } from '../../google-key.ts';
import { onlyGoogle } from '../../google-on.ts';
import { GoogleButton } from './google.tsx';
import { getReady, older, passkeys, shell, step, touch } from '../../lock.ts';
import { mine } from '../../own.ts';
import { announce } from '../../parts/announce.tsx';
import { Button, Card, Field } from '../../parts/words.tsx';

type Back = { ok: boolean; line?: string; need?: 'finger' };
const G = COPY.keys.gate;

/** `ways`: the work changes who can open the records. A phone asks for its own lock then, whatever became of its key to sealed facts. */
/** `open` does the work behind the lock. `gate` is what to draw where the work was asked for: nothing, until the lock did not open by itself. */
/** `needed`: is there anything here that stands behind the lock? To get ready fetches the vault and all its cryptography, 190 KB, on the thread that answers. */
export function useLock(ways = false, needed = true) {
  const waits = useSignal<(() => Promise<Back>) | undefined>(undefined), line = useSignal(''), wrong = useSignal(''), busy = useSignal(false), typed = useSignal(''), byPaper = useSignal(false);
  useEffect(() => { if (needed) void getReady(); }, [needed]);
  /** Google's key is the lock here, and not one from before it. */
  const byGoogle = () => onlyGoogle && !older.value;
  const say = (words: string | undefined) => { line.value = words ?? ''; if (words) announce(words); };
  const work = async (what: () => Promise<Back>, again = false): Promise<void> => {
    waits.value = undefined; line.value = ''; wrong.value = '';
    const d = await what();
    // The key that Google keeps lies here, so nobody is asked: it stands behind this, once.
    if (d.need && byGoogle() && passkeys.value !== false && !again) { const e = await touch((a) => ({ step: 'finger', with: a })); if (e.ok) return work(what, true); void hold(undefined); passkeys.value = false; }
    waits.value = d.need ? what : undefined;
    if (d.need) say(byGoogle() ? COPY.keys.google.gate : d.line ?? G.finger); else say(d.ok ? undefined : d.line);
  };
  const once = async (go: () => Promise<unknown>) => { if (busy.value) return; busy.value = true; try { await go(); } finally { busy.value = false; } };
  const finger = async (what: () => Promise<Back>) => {
    const d = await touch((a) => ({ step: 'finger', with: a }));
    if (d.ok) return work(what);
    if (byGoogle()) { void hold(undefined); passkeys.value = false; }                  // the key here is not the one of today: Google has that
    waits.value = what; say(byGoogle() ? COPY.keys.google.gate : d.line);
  };
  const open = (what: () => Promise<Back>) => once(() => (!(ways && shell) && status.value?.lock === 'passkey' && passkeys.value ? finger(what) : work(what)));
  /** The work was tried, not from a tap, and needs the lock. */
  const ask = (what: () => Promise<Back>) => { if (byGoogle()) { void once(() => work(what)); return; } waits.value = what; say(G.finger); };
  const paper = () => once(async () => {
    wrong.value = '';
    const what = waits.value, d = await step({ step: 'finger', paper: typed.value });
    if (!d.ok) { wrong.value = d.line ?? COPY.keys.failed; return; }   // said at its field
    typed.value = '';
    if (what) await work(what);
  });
  // Whoever has only a key on paper is asked for that one. The lock of the device stands below it.
  const onPaper = status.value?.lock === 'paper', typing = !passkeys.value || onPaper || byPaper.value, byFinger = () => { const what = waits.value; if (what) void once(() => finger(what)); };
  const gate = waits.value && byGoogle() ? (
    <Card label={COPY.keys.google.gate}><p>{COPY.keys.google.gate}</p><GoogleButton how={{ how: 'open' }} small /><Button small onClick={() => { waits.value = undefined; say(undefined); }}>{COPY.keys.notNow}</Button></Card>
  ) : waits.value ? (
    <Card label={G.finger}>
      <form class="keys-form" onSubmit={(e) => { e.preventDefault(); void paper(); }}>
        {line.value && <p>{line.value}</p>}
        {passkeys.value && !onPaper && <Button look="main" onClick={byFinger}>{mine(G.passkey)}</Button>}
        {typing ? <Field label={G.paperOnly} here={byPaper.value} wrong={wrong.value} value={typed.value} autocomplete="off" autocapitalize="characters" spellcheck={false} onInput={(e) => { typed.value = e.currentTarget.value; wrong.value = ''; }} /> : <Button look="text" onClick={() => { byPaper.value = true; }}>{G.paper}</Button>}
        <div class="pair">{typing && <Button type="submit" small disabled={!typed.value.trim()}>{G.open}</Button>}<Button small onClick={() => { waits.value = undefined; byPaper.value = false; typed.value = ''; wrong.value = ''; say(undefined); }}>{COPY.keys.notNow}</Button></div>
        {passkeys.value && onPaper && <Button look="text" onClick={byFinger}>{mine(G.passkey)}</Button>}
      </form>
    </Card>
  ) : line.value ? <p class="foot">{line.value}</p> : null;
  return { open, ask, gate, busy: busy.value, /** It was asked for, and has not opened. */ shut: !!waits.value };
}
