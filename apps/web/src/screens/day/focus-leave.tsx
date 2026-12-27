// The two leaves that a focus can use on the phone (#191, decision 223), one after the other, each with its reason and a "Not now" that is not asked about again. Fetched in the app alone, while a focus runs.
import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { run } from '../../engine.ts';
import { allowScreen, phone } from '../../phone.ts';
import { Button, Pair, useRefused, Voice } from '../../parts/words.tsx';

type Which = 'see' | 'over';
const W = {
  see: 'I can ask what pulled you when you open an app that takes your time. For that I have to see which app is in front.', over: 'I can ask right over that app. Without this it comes as a notification.',
  allow: 'Allow it', not: 'Not now', app: 'Open Vidura’s settings', restricted: 'Android does not allow it yet. If it spoke of a restricted setting: open Vidura’s settings, tap the three dots at the top, then “Allow restricted settings”, and try again.',
};
/** It stays on this phone, and concerns nobody else. */
const said = (w: Which): boolean => { try { return localStorage.getItem(`focus-${w}`) === 'no'; } catch { return false; } }, no = (w: Which) => { try { localStorage.setItem(`focus-${w}`, 'no'); } catch { /* then it is asked again with the next focus */ } };

export function FocusLeave() {
  const asks = useSignal<Which | undefined>(undefined), tried = useSignal<Which | undefined>(undefined), refused = useRefused();
  const look = async () => { const may = await (await phone).focus?.leave().catch(() => undefined), next = !may || said('see') ? undefined : may.see !== 'yes' ? 'see' : may.over !== 'yes' && !said('over') ? 'over' : undefined; asks.value = next; };
  // Both are pages of the phone's settings, so the answer is there when they come back.
  useEffect(() => { const seen = () => { if (!document.hidden) void look(); }; seen(); document.addEventListener('visibilitychange', seen); return () => document.removeEventListener('visibilitychange', seen); }, []);
  const which = asks.value; if (!which) return null;
  const allow = async () => {
    if (which === 'see') { if (!await allowScreen(async () => refused.told(await run({ do: 'connect', source: 'screen', on: true })))) return; } else await (await phone).settings('over').catch(() => {});
    tried.value = which; await look();
  };
  return (
    <section class="card stack focus-leave" aria-label={W[which]}>
      <Voice>{W[which]}</Voice>
      {tried.value === which && <p class="second" role="status">{W.restricted}</p>}
      <Pair><Button small onClick={() => void allow()}>{W.allow}</Button><Button small look="text" onClick={() => { no(which); void look(); }}>{W.not}</Button></Pair>
      {tried.value === which && <Button small look="text" onClick={() => void phone.then((p) => p.settings('app')).catch(() => {})}>{W.app}</Button>}
      {refused.line}
    </section>
  );
}
