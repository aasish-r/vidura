// Everything said on a day, word for word, and one sentence opened.
import type { Go } from '@vidura/engine';
import { useSignal } from '@preact/signals';
import { COPY } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { send } from '../../say/say.ts';
import { Button, FootNote, Said, Title, useRefused } from '../../parts/words.tsx';

/** Vidura could not use this sentence. It goes once more, as if it were said now, and the one of then is read no more. */
function Again({ id, said }: { id: string; said: string }) {
  const refused = useRefused(), busy = useSignal(false);
  const press = async () => { if (busy.value) return; busy.value = true; try { const d = await run({ do: 'sayAgain', id }); if (d.ok) send(said); else refused.told(d); } finally { busy.value = false; } };
  return <span><Button small aria-label={`${COPY.sayAgain}: ${said}`} disabled={busy.value} onClick={() => void press()}>{COPY.sayAgain}</Button>{refused.line}</span>;
}

export function WordsScreen({ at }: { at: Extract<Go, { to: 'words' }> }) {
  const v = useView('words', { day: at.day });
  return (
    <Page ready={!!v}>
      <BackBar right={v?.title} />
      <Title note={COPY.wordForWord}>What you said</Title>
      {v && <div class="said-list"><Rows>{v.rows.map((r) => <ListRow key={r.id} row={r} end={r.again && <Again id={r.id} said={r.name} />} />)}</Rows></div>}
      {v && <FootNote>{COPY.quoted}</FootNote>}
    </Page>
  );
}

export function SaidScreen({ at }: { at: Extract<Go, { to: 'said' }> }) {
  const v = useView('said', { id: at.id });
  return (
    <Page ready={!!v}>
      <BackBar right={v?.when} />
      {v && <div class="turn"><Said>{v.said}</Said></div>}
      {v && v.became.length > 0 && <div class="gutter"><Rows>{v.became.map((r) => <ListRow key={r.id} row={r} />)}</Rows></div>}
      {v?.onlyWords && <FootNote>{COPY.quoted}</FootNote>}
    </Page>
  );
}
