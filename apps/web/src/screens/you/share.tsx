// "Share Vidura" (decision 238): one link for everybody, which is the address of the app and says nothing about who shares it. The phone's own sheet takes it, or the clipboard.
// Nothing is written down: not that it was tapped, not where it went, and nobody hears who came by it.
import { useSignal } from '@preact/signals';
import { COPY } from '../../copy.ts';
import { base } from '../../groups.ts';
import { announce } from '../../parts/announce.tsx';
import { Rows } from '../../parts/rows.tsx';
import { phone } from '../../phone.ts';
import { copyText } from '../../save.ts';

const S = COPY.share;
export function ShareRow() {
  const said = useSignal('');
  const share = async () => {
    const url = base(); said.value = ''; if (await (await phone).share(S.words, url).catch(() => false)) return;
    said.value = await copyText(url) ? S.copied : `${S.not} ${url}`; announce(said.value);
  };
  return <section class="gutter group"><Rows><li class="row list-row"><button type="button" class="row-in" onClick={() => void share()}><span class="name">{S.row}<span class="note">{said.value || S.note}</span></span></button></li></Rows></section>;
}
