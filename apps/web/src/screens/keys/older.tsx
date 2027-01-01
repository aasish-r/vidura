// For whoever comes by a way in from before Google: a fingerprint, a key on paper, the code of another device, or the older address (decision 260).
// It opens nothing and deletes nothing. It says what has become of the records and what to do.
import { COPY, NAMES } from '../../copy.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Title, Voice } from '../../parts/words.tsx';

const O = COPY.keys.older;
export const Older = () => <div class="gutter keys-form older"><Voice>{O.line}</Voice>{O.todo.map((x) => <p key={x}>{x}</p>)}</div>;
export const OlderScreen = () => <Page ready><BackBar /><Title>{NAMES.older}</Title><Older /></Page>;
