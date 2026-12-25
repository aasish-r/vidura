// Everything said on a day, word for word, and one sentence opened.
import type { Go } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { useView } from '../../engine.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { FootNote, Said, Title } from '../../parts/words.tsx';

export function WordsScreen({ at }: { at: Extract<Go, { to: 'words' }> }) {
  const v = useView('words', { day: at.day });
  return (
    <Page ready={!!v}>
      <BackBar right={v?.title} />
      <Title note={COPY.wordForWord}>What you said</Title>
      {v && <div class="said-list"><Rows>{v.rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows></div>}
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
