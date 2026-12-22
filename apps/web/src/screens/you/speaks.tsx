// Which languages somebody speaks to Vidura. Only where the phone can say what it is able to hear by itself: a browser cannot, and there nothing is shown.
import { useSignal } from '@preact/signals';
import type { Languages } from '@vidura/phone';
import { useEffect } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { announce } from '../../parts/announce.tsx';
import { Rows } from '../../parts/rows.tsx';
import { Button } from '../../parts/words.tsx';
import { phone } from '../../phone.ts';

const S = COPY.speaks, MOST = 3, own = (tag: string) => tag.split('-')[0];
/** A language by its name in the language of the page, and in its own. */
const name = (tag: string, by = 'en') => { try { return new Intl.DisplayNames([by], { type: 'language' }).of(own(tag)) ?? tag; } catch { return tag; } };

/** Spoken in India beside Hindi and English. On a phone set to India the ones it cannot hear are named before anybody looks for theirs. Nobody is listened to in one for that. */
const INDIA = ['te', 'ta', 'kn', 'ml', 'mr', 'bn', 'gu', 'pa'], inIndia = () => navigator.languages.some((l) => /-IN$/i.test(l));

export function Speaks() {
  const l = useSignal<Languages | undefined>(undefined), busy = useSignal(false);
  const look = async () => { l.value = await (await phone).speech.languages(); };
  useEffect(() => { void look(); }, []);
  if (!l.value) return null;
  const { here, could, mine } = l.value, knows = (list: string[], t: string) => list.some((x) => own(x) === own(t));
  const change = async (all: string[]) => { await (await phone).speech.speaks(all); await look(); };
  const get = async () => { busy.value = true; announce(S.fetching); const there = await (await phone).speech.fetch(); busy.value = false; await look(); announce(there ? COPY.canHear : S.later); };
  const others = [...new Map([...here, ...could].map((t) => [own(t), t])).values()].filter((t) => !knows(mine, t)).sort((a, b) => name(a).localeCompare(name(b)));
  const deaf = inIndia() ? INDIA.filter((t) => !knows([...here, ...could], t)) : [], named = new Intl.ListFormat('en', { type: 'disjunction' }).format(deaf.map((t) => name(t)));
  return (
    <section class="gutter group speaks">
      <h2 class="label">{S.title}</h2>
      <Rows>{mine.map((t) => (
        <li key={t} class="row list-row"><div class="row-in">
          <span class="name">{name(t)}{own(t) !== 'en' && <> <span lang={own(t)}>{name(t, t)}</span></>}<span class="note">{knows(here, t) ? S.heard : knows(could, t) ? busy.value ? S.fetching : S.could : S.not}</span></span>
          {!knows(here, t) && knows(could, t) && !busy.value && <Button small onClick={() => void get()}>{COPY.fetchIt}</Button>}
          {mine.length > 1 && <Button look="text" small aria-label={S.leaveOut(name(t))} onClick={() => void change(mine.filter((x) => x !== t))}>{S.out}</Button>}
        </div></li>))}
      </Rows>
      <p class="plan">{S.cannot(named)} {COPY.itsMaker} {S.either}</p>
      {mine.length < MOST && others.length > 0 && <label><span class="hidden">{S.add}</span><select value="" onChange={(e) => { if (e.currentTarget.value) void change([...mine, e.currentTarget.value]); }}><option value="">{S.add}</option>{others.map((t) => <option key={t} value={t}>{name(t)}</option>)}</select></label>}
      <p class="plan">{S.foot}</p>
    </section>
  );
}
