// What one could say, where there is nothing yet.
import { COPY } from '../copy.ts';
import { offer } from '../say/say-bar.tsx';

/** Three things to say where there is nothing yet. They are in quotation marks and under words of their own, and never look like a row: a row is a record (#182). A tap puts the words in the say bar and sends nothing. */
export const Examples = ({ of }: { of: string[] }) => (of.length ? <div class="examples"><h2 id="examples" class="label">{COPY.youCouldSay}</h2><ul role="list" aria-labelledby="examples">{of.slice(0, 3).map((x) => <li key={x}><button type="button" onClick={() => void offer(x)}><q>{x}</q></button></li>)}</ul></div> : null);
