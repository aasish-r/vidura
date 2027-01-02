// What a question is about: some lines of it, the rest behind a tap, and how long the answer holds. Under the bell, on the page of money and on the page of an account.
import type { Asks } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { MailBehind } from './mail-behind.tsx';

export const AskedAbout = ({ asks }: { asks: Asks }) => {
  const mail = (n: number) => <MailBehind of={asks.mails?.[n]} />;
  /** `from`: which mail belongs to the first of these lines. The newest shows its mail at once, and every other when somebody asks. */
  const list = (rows: string[], from: number) => <ul role="list" class="asked-about">{rows.map((x, i) => <li key={`${i} ${x}`}><span dir="auto">{x}</span>{from + i ? asks.mails?.[from + i] && <details><summary>{COPY.theMail}</summary>{mail(from + i)}</details> : mail(0)}</li>)}</ul>;
  return <>{asks.shown ? list(asks.shown, 0) : mail(0)}{asks.rest && <details class="asked-rest"><summary>{asks.rest.label}</summary>{list(asks.rest.rows, asks.shown?.length ?? 1)}</details>}</>;
};
