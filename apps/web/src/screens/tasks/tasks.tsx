import { useSignal } from '@preact/signals';
import type { Done, Go, Out } from '@vidura/engine';
import { useEffect, useRef, useState } from 'preact/hooks';
import { COPY, SHARED } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { groupsOn } from '../../groups-on.ts';
import { Delete, type Deleting, Gone, type Later, Until, useWent } from '../../parts/delete.tsx';
import { Examples } from '../../parts/examples.tsx';
import { BackBar, Page, SubWords, TopBar, wide } from '../../parts/frame.tsx';
import { To } from '../../parts/link.tsx';
import { Limits } from '../../parts/limits.tsx';
import { aboutDose, Facts, GroupHead, ListRow, Rows, TaskRow, useMarks } from '../../parts/rows.tsx';
import { Tags } from '../../parts/tags.tsx';
import { Button, Field, Pair, StillTested, Title, Undo, useInPlace, useRefused, useSaid, Voice } from '../../parts/words.tsx';
import { back, go } from '../../router.ts';
import { withTicked } from './ticked.ts';

type Group = Out<'tasks'>['groups'][number];
const Tasks = ({ g, onTick, by }: { g: Group; onTick: (id: string) => void; by: Deleting }) => <ul role="list" class="rows plain">{g.rows.map((r) => <TaskRow key={r.id} row={r} onTick={onTick} by={by} />)}</ul>;

/** What is open in the groups comes with their pages. */
type SharedTasks = typeof import('../groups/groups.tsx')['SharedTasks'];
/** Its own question, asked only where groups are switched on: how many stand behind the word, and what they are. */
const useShared = () => { const v = useView('shared', {}); return v && !v.off ? v : undefined; };
function SharedSide() {
  const v = useShared(), [Here, came] = useState<SharedTasks>(); useEffect(() => { let here = true; import('../groups/groups.tsx').then((m) => { if (here) came(() => m.SharedTasks); }, () => { /* the line above says how many */ }); return () => { here = false; }; }, []);
  return v && Here ? <Here v={v} /> : null;
}
const Count = () => { const v = useShared(); return v ? <span class="how-many"> {v.groups.reduce((n, g) => n + g.rows.length, 0)}</span> : null; };
export function TasksScreen({ at }: { at: Extract<Go, { to: 'tasks' }> }) { return groupsOn && at.filter === 'shared' ? <SharedScreen /> : <OwnTasks at={at} />; }
function SharedScreen() {
  const v = useShared(), own = useView('tasks', {}), line = v?.line && <div class="line"><Voice heading>{v.line}</Voice></div>, filters = own && <Filters now="shared" own={own.filters} />;
  return <Page ready={!!v && !!own}><TopBar />{wide.value ? <>{line && <p class="date">Tasks</p>}{line}{filters}</> : <>{filters}{line}</>}<SharedSide /></Page>;
}
const Filters = ({ now, own }: { now: string; own: Out<'tasks'>['filters'] }) => (
  <SubWords chips now={now} to={(k) => ({ to: 'tasks', ...(k ? { filter: k } : {}) })} items={[...own, ...(groupsOn ? [{ key: 'shared', name: SHARED, more: <Count /> }] : [])]} />
);
function OwnTasks({ at }: { at: Extract<Go, { to: 'tasks' }> }) {
  const filter = at.filter ?? '', v = useView('tasks', filter ? { filter } : {});
  const kept = useRef({ filter, ticked: new Set<string>(), groups: [] as Group[] });
  const { by, stays } = useWent(filter, v?.ask); useMarks(filter);
  if (kept.current.filter !== filter) kept.current = { filter, ticked: new Set(), groups: [] };
  const groups = v ? withTicked(kept.current.groups, v.groups, kept.current.ticked, stays) : [];
  if (v) kept.current.groups = groups;
  const filters = v && <Filters now={v.at} own={v.filters} />;
  const line = v?.line && <div class="line"><Voice heading>{v.line}</Voice></div>, ofToday = (g: Group) => g.id === 'today';
  const one = (g: Group) => <section key={g.id} class={wide.value ? `card${ofToday(g) ? ' for-today' : ''}` : ''}><GroupHead name={g.name} kind={g.kind} go={g.go} /><Tasks g={g} by={by} onTick={(id) => kept.current.ticked.add(id)} /></section>;
  return (
    <Page ready={!!v}>
      <TopBar />
      {wide.value ? <>{line && <p class="date">Tasks</p>}{line}{filters}</> : <>{filters}{line}</>}
      {v && !v.line && <h1 class="hidden" tabIndex={-1} data-lead>Tasks</h1>}
      {/* On a laptop what is for today goes across, above the columns of the goals. */}
      {wide.value ? <>{groups.filter(ofToday).map(one)}{groups.some((g) => !ofToday(g)) && <div class="columns">{groups.filter((g) => !ofToday(g)).map(one)}</div>}</> : <div class="gutter groups">{groups.map(one)}</div>}
      {v?.example && !groups.length && <div class="gutter"><Examples of={[v.example]} /></div>}
    </Page>
  );
}

type Task = Out<'task'>;
/** What can be done with it, and what was just done, with the way back. Another day or hour is a form here; saying it, or dragging its block on a laptop, does the same. */
function Acts({ id, turn, v, onGone }: { id: string; turn?: string; v: Task; onGone: (d: Done) => void }) {
  const did = useSignal<{ change?: string; said?: string }>({}), open = useSignal(false), until = useSignal(false), finding = useSignal(false), refused = useRefused(), place = useInPlace(), clock = useInPlace(), free = useInPlace(), { line, say } = useSaid();
  const press = async (key: Task['buttons'][number]['key'], of = id) => {
    // Its next free times, and nothing is put in before one of them is tapped. Where there is none the day is theirs to say.
    if (key === 'place') { if (!v.free) { toMove(); return; } did.value = {}; refused.clear(); until.value = open.value = false; finding.value = true; free.opened(); return; }
    if (key === 'focus') { const d = refused.told(await run({ do: 'focus', id, how: 'start' })); if (d.ok) go({ to: 'today' }); return; }
    did.value = {};
    if (key === 'not-today') {
      const d = await run({ do: 'move', id, day: null });
      // No line and nothing changed: it had no day to be taken from, as something that is due today and was put off before.
      if (!d.ok && d.line) refused.told(d); else { refused.clear(); const said = [COPY.offToday, v.facts.some((f) => f.field === 'due' && (f.raw as { day?: string } | undefined)?.day === status.value?.dayAt) ? COPY.wasLast : '', d.line].filter(Boolean).join(' '); did.value = { change: d.change, said }; say(said); }
      return;
    }
    if (key === 'early') { const d = refused.told(await run({ do: 'tick', id: of, done: true })); if (d.ok) { did.value = { change: d.change, said: d.line }; if (d.line) say(d.line); } return; }
    const d = refused.told(await run({ do: 'tick', id: of, done: key === 'done' }));
    if (d.ok) { if (d.go) go(d.go); else if (key === 'done') back(); }
  };
  const stop = async () => {
    const d = refused.told(await run({ do: 'stop', id }));
    if (d.ok) { did.value = { change: d.change, said: d.line }; if (d.line) say(d.line); }
  };
  const notMove = () => { open.value = false; refused.clear(); place.closed(); };
  const toMove = () => { open.value = true; did.value = {}; refused.clear(); place.opened(); };
  const snooze = async (to: Later['key']) => {
    if (to === 'another') { until.value = false; toMove(); return; }
    const d = refused.told(await run({ do: 'snooze', id, to, ...(turn ? { turn } : {}) })); if (d.ok) { until.value = false; did.value = { change: d.change, said: d.line }; if (d.line) say(d.line); }
  };
  const found = async (key: string) => {
    const x = v.free?.times.find((y) => `${y.day} ${y.at}` === key); if (!x) { finding.value = false; toMove(); return; }
    const d = refused.told(await run({ do: 'move', id, day: x.day, at: x.at })); if (d.ok) { finding.value = false; const said = [COPY.plannedFor(x.label), d.line].filter(Boolean).join(' '); did.value = { change: d.change, said }; say(said); }
  };
  const move = async (e: SubmitEvent) => {
    e.preventDefault();
    const said = new FormData(e.currentTarget as HTMLFormElement), day = String(said.get('day')), at = String(said.get('time'));
    const d = refused.told(await run({ do: 'move', id, day, ...(at ? { at } : {}) }));
    if (d.ok) { open.value = false; place.closed(); did.value = { change: d.change, said: d.line }; }
  };
  return (
    <div class="gutter-card">
      {v.buttons.length > 0 && <Pair>{v.buttons.map((b, i) => <Button key={b.key} {...(b.key === 'place' ? { ref: free.button } : {})} small look={b.key === 'early' ? 'text' : i === 0 ? 'main' : 'plain'} onClick={() => void press(b.key, b.of)}>{b.label}</Button>)}</Pair>}
      {(!v.done || v.stop || v.del || did.value.change) && (
        <div class="moving">
          {did.value.said && !v.ended && <p class="undone" tabIndex={-1} ref={line}>{did.value.said}</p>}
          {did.value.change && <Undo key={did.value.change} change={did.value.change} look="text" onDone={() => { did.value = { change: did.value.change }; }} />}
          {finding.value && v.free && <Until ask={v.free.ask} ways={[...v.free.times.map((x) => ({ key: `${x.day} ${x.at}`, label: x.label })), { key: 'another', label: v.free.other }]} refused={refused} box={free.box} onPick={(k) => void found(k)} onKeep={() => { finding.value = false; refused.clear(); free.closed(); }} />}
          {!open.value && !until.value && !finding.value && v.snooze && <Button look="text" ref={clock.button} onClick={() => { until.value = true; did.value = {}; refused.clear(); clock.opened(); }}>{COPY.snooze}</Button>}
          {!open.value && until.value && v.snooze && <Until ways={v.snooze} refused={refused} box={clock.box} onPick={(k) => void snooze(k)} onKeep={() => { until.value = false; refused.clear(); clock.closed(); }} />}
          {!open.value && !until.value && !finding.value && !v.done && !v.ended && <Button look="text" ref={place.button} onClick={toMove}>{COPY.move}</Button>}
          {open.value && (
            <form aria-label={COPY.move} tabIndex={-1} ref={place.box as { current: HTMLFormElement | null }} onSubmit={(e) => void move(e)} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); notMove(); } }}>
              <Pair><Field label={COPY.day} name="day" type="date" required defaultValue={status.value?.dayAt} /><Field label={COPY.time} name="time" type="time" /></Pair>
              <Pair><Button type="submit" small>{COPY.moveIt}</Button><Button small onClick={notMove}>{COPY.leaveIt}</Button></Pair>
            </form>
          )}
          {!open.value && !until.value && !finding.value && v.stop && <div class="ending"><Button look="text" onClick={() => void stop()}>{v.stop}</Button></div>}
          {!open.value && !until.value && !finding.value && v.del && <Delete ways={v.del.ways} ask={v.del.ask} onGone={onGone} />}
        </div>
      )}
      {!until.value && refused.line}
    </div>
  );
}

export function TaskScreen({ at }: { at: Extract<Go, { to: 'task' }> }) {
  const v = useView('task', { id: at.id, ...(at.turn ? { turn: at.turn } : {}) }), gone = useSignal<{ id: string; d: Done } | undefined>(undefined);
  // The line and its Undo stand where the task stood, until somebody goes on.
  if (gone.value?.id === at.id) return <Page ready><BackBar /><div class="gutter-card"><Gone page d={gone.value.d} onBack={() => { gone.value = undefined; }} /></div></Page>;
  return (
    <Page ready={!!v} look={aboutDose(v)}>
      <BackBar right={status.value?.moment} />
      {v && (
        <>
          <Title note={v.notes.map((n) => <span key={n.text} class={n.tone === 'attention' ? 'cost' : ''}>{n.text} </span>)}>{v.title}</Title>
          {v.line && <div class="line"><Voice>{v.line}</Voice></div>}
          {v.facts.length > 0 && <Facts facts={v.facts} source={v.source && (v.source.go ? <To place={v.source.go}>{v.source.text}</To> : v.source.text)} />}
          {v.tags && <Tags key={at.id} id={at.id} tags={v.tags} />}
          {v.limits && <div class="gutter-card"><Limits f={v.limits} /></div>}
          {v.given && <section class="gutter listed spent"><h2 class="label">{COPY.given}</h2><Rows>{v.given.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
          {v.thread.length > 0 && (
            <section class="gutter thread">
              <h2 class="label">{COPY.onThisTask}</h2>
              {v.thread.map((c) => <div key={c.when + c.text}><p class="label">{c.who} · {c.when}</p><p dir="auto">{c.text}</p></div>)}
            </section>
          )}
          {/* Hours of work are nothing to be done or moved: they are said anew. */}
          {!v.limits && <Acts key={at.id} id={at.id} turn={at.turn} v={v} onGone={(d) => { gone.value = { id: at.id, d }; }} />}
          {v.testing && <StillTested line={v.testing} />}
        </>
      )}
    </Page>
  );
}
