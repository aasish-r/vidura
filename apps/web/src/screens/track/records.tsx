// Every medicine on record, with its hours: also one that is not due today, or that is over.
import { NAMES } from '../../copy.ts';
import { useView } from '../../engine.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Title, Voice } from '../../parts/words.tsx';
import { RowCard } from './index.tsx';

export function MedicinesScreen() {
  const v = useView('health', {});
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title>{NAMES.health}</Title>}
      {v?.line && <div class="line under-title"><Voice>{v.line}</Voice></div>}
      {!!v?.medicines.length && <section class="titled"><RowCard rows={v.medicines.map(({ note, ...r }) => ({ ...r, ...(note ? { right: note } : {}) }))} /></section>}
    </Page>
  );
}
