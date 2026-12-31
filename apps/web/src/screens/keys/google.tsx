// The way in with a Google account (issue 171): its button, and the page that stands while the app speaks to Google.
import { useSignal } from '@preact/signals';
import { COPY } from '../../copy.ts';
import type { How } from '../../google-flow.ts';
import { now, type Now, toGoogle } from '../../google-way.ts';
import { inviteGiven } from '../../invited.ts';
import { shell } from '../../lock.ts';
import { phone } from '../../phone.ts';
import { Button, Field } from '../../parts/words.tsx';

const G = COPY.keys.google;
/** The one way in. Beside it nothing has to be said: what it means stands on the page about privacy. */
export const GoogleButton = ({ how = { how: 'go' }, small, look = 'main', children }: { how?: How; small?: boolean; look?: 'main' | 'plain'; children?: string }) => <Button look={look} small={small ?? false} onClick={() => { toGoogle(how); }}>{children ?? G.go}</Button>;

/** In place of every other page, from the way back until what came of it is said. */
export const GooglePage = ({ n }: { n: Now }) => (
  <main class="cannot at-google" aria-busy={n.is === 'busy'}>
    {n.is === 'busy' ? <h1 class="voice">{G.busy}</h1> : <><h1 class="voice" tabIndex={-1} ref={(h) => h?.focus()}>{n.line}</h1>{n.other
      ? <div class="ways">{n.link && <Button look="main" onClick={() => { void phone.then((p) => p.settings('links')).catch(() => {}); }}>{G.linkOpen}</Button>}<GoogleButton how={n.other} look={n.link ? 'plain' : 'main'}>{n.link ? G.linkDone : G.another}</GoogleButton><Button onClick={() => { now.value = undefined; }}>{G.notNow}</Button>{n.other.how === 'go' && !n.link && <InviteHere />}</div>
      : <Button look="main" onClick={() => { now.value = undefined; }}>{G.goOn}</Button>}</>}
  </main>
);

/** What stands behind the `#` of an invite's link, or the code alone, however it was copied. */
export const inviteIn = (typed: string): string | undefined => /^(?:\S*\/i\/?#)?([a-z0-9]{10})$/i.exec(typed.trim().replace(/(?<=[a-z0-9])[ -](?=[a-z0-9])/gi, ''))?.[1];
/** In the phone's app a link opens the browser, so an invite can be given to it here. It goes on to Google with it at once. */
export function InviteHere() {
  const open = useSignal(false), typed = useSignal(''), wrong = useSignal<string | undefined>(undefined); if (!shell) return null;
  const use = async (e: Event) => { e.preventDefault(); const code = inviteIn(typed.value); wrong.value = undefined; if (!code) { await Promise.resolve(); wrong.value = G.inviteNot; return; } await inviteGiven(code); toGoogle({ how: 'go' }); };
  return open.value
    ? <form class="keys-form" onSubmit={(e) => void use(e)}><Field here label={G.inviteField} {...(wrong.value ? { wrong: wrong.value } : {})} value={typed.value} autocomplete="off" autocapitalize="none" spellcheck={false} onInput={(e) => { typed.value = e.currentTarget.value; }} /><Button type="submit" disabled={!typed.value.trim()}>{G.inviteUse}</Button></form>
    : <Button onClick={() => { open.value = true; }}>{G.invite}</Button>;
}
