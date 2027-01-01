// The page of somebody who opened an invite, as the owner said yes to it (issue 145). What stands on it is read before the invite is used, and not after.
import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { status } from '../../engine.ts';
import { onlyGoogle } from '../../google-on.ts';
import { askingInvite, invited, inviteDone } from '../../invited.ts';
import { Page } from '../../parts/frame.tsx';
import { Chevron } from '../../parts/icons.tsx';
import { Rows } from '../../parts/rows.tsx';
import { Button, Voice } from '../../parts/words.tsx';
import { EARLY, PRIVACY } from '../../privacy.ts';
import { useInvite } from '../../use-invite.ts';

const I = COPY.invite;
/** The button that was pressed is gone, so whoever works by keyboard or by ear stands at the top of what came in its place. */
const toTop = () => {
  const now = () => document.querySelector<HTMLElement>('main h1'), was = now(); let looks = 60;
  const look = () => { const h = now(); if (h && h !== was) h.focus({ preventScroll: true }); else if (looks--) requestAnimationFrame(look); }; requestAnimationFrame(look);
};
const show = (yes: boolean) => { askingInvite.value = yes; toTop(); };

export function InvitePage() {
  const busy = useSignal(false), has = (status.value?.sync ?? 'none') !== 'none';
  const use = async () => {
    const code = invited.value; if (!code || busy.value) return; busy.value = true;
    // Offline the records keep it themselves. What failed for another reason stays here, to be tried again.
    try { const d = await useInvite(code); if (d.ok || d.used) inviteDone(); show(false); } finally { busy.value = false; }
  };
  // Whoever has a place on our server already read this when they came. The code may open something more for them, and is used at once.
  useEffect(() => { if (has) void use(); }, [has]);
  return (
    <Page ready={!has}>
      <div class="first hello invited">
        <p class="wordmark">Vidura</p>
        <Voice heading first>{I.have}</Voice>
        <div class="told">
          <p><strong>{I.adults}</strong></p>
          <p><strong>{I.early}</strong> {I.alone} <a class="in-line" href={EARLY}>{COPY.story.terms}</a></p>
          <p class="second">{I.copy} <a class="in-line" href={PRIVACY}>{COPY.privacy}</a></p>
        </div>
        <div class="ways"><Button look="main" disabled={busy.value} onClick={() => void use()}>{I.use}</Button><Button onClick={() => { show(false); }}>{I.notNow}</Button></div>
      </div>
    </Page>
  );
}

/** Behind the initial, for as long as it was not used. */
export const KeptInvite = () => (!onlyGoogle && invited.value && (status.value?.sync ?? 'none') === 'none'
  ? <section class="gutter group"><Rows><li class="row list-row"><button type="button" class="row-in" onClick={() => { show(true); }}><span class="name">{I.have}<span class="note">{I.kept}</span></span><Chevron /></button></li></Rows></section> : null);
