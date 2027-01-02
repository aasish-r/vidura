// What a question is about: some lines of it, the rest behind a tap, and how long the answer holds. Under the bell, on the page of money and on the page of an account.
import type { Asks } from '@vidura/engine';
import { MailBehind, PaidLine, restFrom } from './mail-behind.tsx';

export const AskedAbout = ({ asks }: { asks: Asks }) => (
  <>
    {asks.shown ? <ul role="list" class="asked-about">{asks.shown.map((x, i) => <PaidLine key={`${i} ${x}`} text={x} mail={asks.mails?.[i]} first={!i} />)}</ul> : <MailBehind of={asks.mails?.[0]} />}
    {asks.rest && <details class="asked-rest"><summary>{asks.rest.label}</summary><ul role="list" class="asked-about">{asks.rest.rows.map((x, i) => <PaidLine key={`${i} ${x}`} text={x} mail={asks.mails?.[restFrom(asks) + i]} />)}</ul></details>}
  </>
);
