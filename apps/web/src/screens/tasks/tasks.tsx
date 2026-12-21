import type { Go, Out } from '@vidura/engine';
import { COPY, SIDES } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page, SubWords, TopBar, wide } from '../../parts/frame.tsx';
import { To } from '../../parts/link.tsx';
import { Facts, GroupHead, TaskRow } from '../../parts/rows.tsx';
import { Button, Pair, Title, Voice } from '../../parts/words.tsx';
import { back, go } from '../../router.ts';
import { focusSay } from '../../say/say-bar.tsx';

type Group = Out<'tasks'>['groups'][number];
const Tasks = ({ g }: { g: Group }) => <ul class="rows plain">{g.rows.map((r) => <TaskRow key={r.id} row={r} />)}</ul>;

export function TasksScreen({ at }: { at: Extract<Go, { to: 'tasks' }> }) {
  const side = at.side === 'work' ? 'work' : 'personal';
  const v = useView('tasks', { side });
  const sides = v && <SubWords now={side} to={(k) => ({ to: 'tasks', side: k })} items={[{ key: 'work' as const, name: SIDES.work, count: v.counts.work }, { key: 'personal' as const, name: SIDES.personal, count: v.counts.personal }]} />;
  const line = v?.line && <div class="line"><Voice heading>{v.line}</Voice></div>;
  return (
    <Page ready={!!v}>
      <TopBar />
      {wide.value ? <>{line && <p class="date">Tasks</p>}{line}{sides}</> : <>{sides}{line}</>}
      {v && !v.line && <h1 class="hidden" tabIndex={-1} data-lead>Tasks</h1>}
      <div class={wide.value ? 'columns' : 'gutter groups'}>
        {v?.groups.map((g) => <section key={g.id} class={wide.value ? 'card' : ''}><GroupHead name={g.name} kind={g.kind} go={g.go} /><Tasks g={g} /></section>)}
      </div>
    </Page>
  );
}

export function TaskScreen({ at }: { at: Extract<Go, { to: 'task' }> }) {
  const v = useView('task', { id: at.id });
  const press = async (key: Out<'task'>['buttons'][number]['key']) => {
    if (key === 'place') { focusSay(); return; }
    const d = await run(key === 'not-today' ? { do: 'move', id: at.id, day: null } : { do: 'tick', id: at.id, done: key === 'done' });
    if (d.line) announce(d.line);
    if (d.go) go(d.go); else if (d.ok && key !== 'reopen') back();
  };
  return (
    <Page ready={!!v} title={v?.title}>
      <BackBar right={status.value?.moment} />
      {v && (
        <>
          <Title note={v.notes.map((n) => <span key={n.text} class={n.tone === 'attention' ? 'cost' : ''}>{n.text} </span>)}>{v.title}</Title>
          {v.line && <div class="line"><Voice>{v.line}</Voice></div>}
          {v.facts.length > 0 && <Facts facts={v.facts} source={v.source && (v.source.go ? <To place={v.source.go}>{v.source.text}</To> : v.source.text)} />}
          {v.thread.length > 0 && (
            <section class="gutter thread">
              <h2 class="label">{COPY.onThisTask}</h2>
              {v.thread.map((c) => <div key={c.when + c.text}><p class="label">{c.who} · {c.when}</p><p dir="auto">{c.text}</p></div>)}
            </section>
          )}
          <div class="gutter-card"><Pair>{v.buttons.map((b, i) => <Button key={b.key} small look={i === 0 ? 'main' : 'plain'} onClick={() => void press(b.key)}>{b.label}</Button>)}</Pair></div>
        </>
      )}
    </Page>
  );
}
