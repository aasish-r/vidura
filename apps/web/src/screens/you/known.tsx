// What Vidura knows: by subject, about one of them, the card that goes with every answer, and one line with where it came from.
import { useSignal } from '@preact/signals';
import type { Go, Row } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Chevron, SearchIcon } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Button, Field, FootNote, Forget, Pair, Title } from '../../parts/words.tsx';
import { back, go } from '../../router.ts';

export const Group = ({ title, rows }: { title?: string; rows: Row[] }) => (rows.length ? <section class="gutter group">{title && <h2 class="label">{title}</h2>}<Rows label={title ? undefined : COPY.searchKnown}>{rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section> : null);

function Found({ words }: { words: string }) {
  const v = useView('find', { words, within: 'known' });
  return v ? <>{v.groups.map((g) => <Group key={g.title} title={g.title} rows={g.rows} />)}<p class="foot" role="status">{v.line}</p></> : null;
}

/** All of it, by subject. */
function All() {
  const v = useView('known', {}), words = useSignal(''), looking = words.value.trim().length > 1;
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={v.note}>{v.title}</Title>}
      {v && v.groups.length > 0 && <search class="gutter-card"><label class="find-box"><SearchIcon /><input type="search" aria-label={COPY.searchKnown} placeholder={COPY.searchKnown} autoComplete="off" onInput={(e) => { words.value = e.currentTarget.value; }} /></label></search>}
      {looking && <Found words={words.value.trim()} />}
      {v && !looking && <div class="gutter-card"><To place={v.always.go!} class="card dark"><span><b>{v.always.name}</b><span class="note">{v.always.note}</span></span><Chevron /></To></div>}
      {v && !looking && <Group title={COPY.restComes} rows={v.groups} />}
    </Page>
  );
}

/** One subject: people, a person, money, or what is not in use any more. */
function About({ about }: { about: string }) {
  const v = useView('known', { about }), whole = useSignal(false), told = v ? (v.all && !whole.value ? v.rows.slice(0, 4) : v.rows) : [];
  return (
    <Page ready={!!v} title={v?.title || undefined}>
      <BackBar right={v?.kind} />
      {v && <Title note={v.note}>{v.title}</Title>}
      {v && <Group rows={v.groups} />}
      {v && <Group title={COPY.toldMe} rows={told} />}
      {v?.worked && <Group title={COPY.workedAfresh} rows={v.worked} />}
      {v?.all && !whole.value && <div class="gutter"><Button look="text" onClick={() => { whole.value = true; }}>{v.all}</Button></div>}
      {v && about === 'before' && <Group rows={v.before} />}
      {v?.foot && <FootNote>{v.foot}</FootNote>}
    </Page>
  );
}
export const KnownScreen = ({ at }: { at: Extract<Go, { to: 'known' }> }) => (at.about === undefined ? <All /> : <About key={at.about} about={at.about} />);

export function CardScreen() {
  const v = useView('card', {});
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={v.line}>Always with Vidura</Title>}
      {v && v.rows.length > 0 && <div class="card"><ul class="rows ruled in-card">{v.rows.map((r) => <li key={r.id} class="row list-row"><To place={r.go!} class="row-in"><span class="name" dir="auto">{r.name}</span></To></li>)}</ul></div>}
      {v && <FootNote>{v.foot}</FootNote>}
    </Page>
  );
}

export function FactScreen({ at }: { at: Extract<Go, { to: 'fact' }> }) {
  const v = useView('fact', { id: at.id }), correcting = useSignal(false);
  const tell = (line?: string) => { if (line) announce(line); };
  const correct = async (e: SubmitEvent) => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget as HTMLFormElement).get('name')).trim(), d = await run({ do: 'edit', id: at.id, set: { name } });
    correcting.value = false;
    tell(d.line);
    if (d.go) go(d.go, { replace: true });
  };
  const forget = async () => { const d = await run({ do: 'forget', id: at.id }); tell(d.line); if (d.ok) back(); };
  if (v && !v.text) return <Page ready><BackBar /></Page>;
  return (
    <Page ready={!!v} title={v?.text}>
      <BackBar />
      {v && (
        <>
          <header class="title fact-title"><p class="plan strong">{v.source}</p><h1 tabIndex={-1} data-lead dir="auto">{v.text}</h1></header>
          <section class="card facts known-facts">
            <dl>
              <div><dt>{COPY.about}</dt><dd>{v.about}</dd></div>
              <div><dt>{COPY.cameFrom}</dt><dd>{v.from.go ? <To place={v.from.go} class="from">{v.from.text}</To> : v.from.text}</dd></div>
              <div><dt>{COPY.since}</dt><dd>{v.since}</dd></div>
              {v.replaces.map((r) => <div key={r.id}><dt>{COPY.beforeThat}</dt><dd>“{r.name}” {r.note}</dd></div>)}
            </dl>
          </section>
          <Group title={COPY.whereUsed} rows={v.usedIn} />
          {correcting.value ? (
            <form class="gutter-card stack correcting" onSubmit={(e) => void correct(e)}>
              <Field label={COPY.theLine} name="name" required defaultValue={v.words} />
              <Pair><Button type="submit" look="main">{COPY.saveIt}</Button><Button onClick={() => { correcting.value = false; }}>{COPY.leaveIt}</Button></Pair>
            </form>
          ) : <div class="gutter-card two-ways"><Button look="main" onClick={() => { correcting.value = true; }}>{COPY.correctIt}</Button><Forget ask={v.ask} onYes={() => void forget()} /></div>}
          {!/^address(~|$)/.test(at.id) && <div class="under"><Button look="text" onClick={() => void run({ do: 'always', id: at.id, on: !v.always }).then((d) => tell(d.line))}>{v.always ? COPY.offCard : COPY.putOnCard}</Button></div>}
          <FootNote>{v.foot}</FootNote>
        </>
      )}
    </Page>
  );
}
