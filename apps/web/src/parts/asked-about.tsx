// What a question is about: some lines of it, the rest behind a tap, and how long the answer holds. Under the bell, on the page of money and on the page of an account.
import type { Asks } from '@vidura/engine';

export const AskedAbout = ({ asks }: { asks: Asks }) => (
  <>
    {asks.shown && <ul role="list" class="asked-about">{asks.shown.map((x, i) => <li key={`${i} ${x}`} dir="auto">{x}</li>)}</ul>}
    {asks.rest && <details class="asked-rest"><summary>{asks.rest.label}</summary><ul role="list" class="asked-about">{asks.rest.rows.map((x, i) => <li key={`${i} ${x}`} dir="auto">{x}</li>)}</ul></details>}
  </>
);
