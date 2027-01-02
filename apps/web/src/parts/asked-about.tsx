// What a question is about: some lines of it, the rest behind a tap, and how long the answer holds. Under the bell, on the page of money and on the page of an account.
import type { Asks } from '@vidura/engine';
import { MailBehind, PaidLine } from './mail-behind.tsx';

export const AskedAbout = ({ asks }: { asks: Asks }) => {
  /** `from`: which mail belongs to the first of these lines. */
  const list = (rows: string[], from: number) => <ul role="list" class="asked-about">{rows.map((x, i) => <PaidLine key={`${i} ${x}`} text={x} mail={asks.mails?.[from + i]} first={!(from + i)} />)}</ul>;
  return <>{asks.shown ? list(asks.shown, 0) : <MailBehind of={asks.mails?.[0]} />}{asks.rest && <details class="asked-rest"><summary>{asks.rest.label}</summary>{list(asks.rest.rows, asks.shown?.length ?? 1)}</details>}</>;
};
