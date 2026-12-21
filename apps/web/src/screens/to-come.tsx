// Holds the place of an area that another team builds. Delete it with the last placeholder.
import { COPY, NAMES } from '../copy.ts';
import { BackBar, Page, TopBar } from '../parts/frame.tsx';
import { Title } from '../parts/words.tsx';
import { type Place, wordOf } from '../routes.ts';

export function ToCome({ at }: { at: Place }) {
  const to = at.to, word = wordOf(at);
  return <Page ready>{to === word ? <TopBar /> : <BackBar />}<Title note={COPY.toCome}>{NAMES[to]}</Title></Page>;
}
