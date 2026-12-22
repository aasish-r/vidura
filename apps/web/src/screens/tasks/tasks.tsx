import { useSignal } from '@preact/signals';
import type { Go, Out } from '@vidura/engine';
import { useRef } from 'preact/hooks';
import { COPY, SIDES } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page, SubWords, TopBar, wide } from '../../parts/frame.tsx';
import { To } from '../../parts/link.tsx';
import { Facts, GroupHead, TaskRow } from '../../parts/rows.tsx';
import { Button, Field, Pair, Title, Undo, Voice } from '../../parts/words.tsx';
import { back, go } from '../../router.ts';
import { focusSay } from '../../say/say-bar.tsx';
import { withTicked } from './ticked.ts';

type Group = Out<'tasks'>['groups'][number];
const Tasks = ({ g, onTick }: { g: Group; onTick: (id: string) => void }) => <ul class="rows plain">{g.rows.map((r) => <TaskRow key={r.id} row={r} onTick={onTick} />)}</ul>;

export function TasksScreen({ at }: { at: Extract<Go, { to: 'tasks' }> }) {
  const side = at.side === 'work' ? 'work' : 'personal';
  const v = useView('tasks', { side });
  const kept = useRef({ side, ticked: new Set<string>(), groups: [] as Group[] });
  if (kept.current.side !== side) kept.current = { side, ticked: new Set(), groups: [] };
  const groups = v ? withTicked(kept.current.groups, v.groups, kept.current.ticked) : [];
  if (v) kept.current.groups = groups;
  const sides = v && <SubWords now={side} to={(k) => ({ to: 'tasks', side: k })} items={[{ key: 'work' as const, name: SIDES.work, count: v.counts.work }, { key: 'personal' as const, name: SIDES.personal, count: v.counts.personal }]} />;
  const line = v?.line && <div class="line"><Voice heading>{v.line}</Voice></div>;
  return (
    <Page ready={!!v}>
      <TopBar />
      {wide.value ? <>{line && <p class="date">Tasks</p>}{line}{sides}</> : <>{sides}{line}</>}
      {v && !v.line && <h1 class="hidden" tabIndex={-1} data-lead>Tasks</h1>}
      <div class={wide.value ? 'columns' : 'gutter groups'}>
        {groups.map((g) => <section key={g.id} class={wide.value ? 'card' : ''}><GroupHead name={g.name} kind={g.kind} go={g.go} /><Tasks g={g} onTick={(id) => kept.current.ticked.add(id)} /></section>)}
      </div>
    </Page>
  );
}

/** Another day or hour, by tapping. Saying it, or dragging its block on a laptop, does the same. */
function Move({ id }: { id: string }) {
  const open = useSignal(false), change = useSignal<string | undefined>(undefined);
  const move = async (e: SubmitEvent) => {
    e.preventDefault();
    const said = new FormData(e.currentTarget as HTMLFormElement), day = String(said.get('day')), at = String(said.get('time'));
    const d = await run({ do: 'move', id, day, ...(at ? { at } : {}) });
    if (d.line) announce(d.line);
    if (d.ok) { open.value = false; change.value = d.change; }
  };
  return (
    <div class="moving">
      {!open.value && <Button look="text" onClick={() => { open.value = true; change.value = undefined; }}>{COPY.move}</Button>}
      {!open.value && change.value && <Undo key={change.value} change={change.value} look="text" />}
      {open.value && (
        <form onSubmit={(e) => void move(e)}>
          <Pair><Field label={COPY.day} name="day" type="date" required defaultValue={status.value?.dayAt} /><Field label={COPY.time} name="time" type="time" step={900} /></Pair>
          <Button type="submit" small>{COPY.moveIt}</Button>
        </form>
      )}
    </div>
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
          <div class="gutter-card"><Pair>{v.buttons.map((b, i) => <Button key={b.key} small look={i === 0 ? 'main' : 'plain'} onClick={() => void press(b.key)}>{b.label}</Button>)}</Pair>{!v.done && <Move id={at.id} />}</div>
        </>
      )}
    </Page>
  );
}
