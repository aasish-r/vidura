// The same Engine over messages. A page holds a `connect`ed engine; the worker holds the real one behind `serve`.
import { canon, type Id } from '@vidura/core';
import type { Command, Engine, Go, Turn, ViewName } from './api.ts';

export type Ask =
  | { k: 'watch'; n: number; view: ViewName; input: unknown } | { k: 'status'; n: number } | { k: 'stop'; n: number }
  | { k: 'once'; n: number; view: ViewName; input: unknown } | { k: 'run'; n: number; c: Command } | { k: 'say'; n: number; text: string; here?: Go; id?: Id };
export type Tell = { k: 'draw'; n: number; out: unknown } | { k: 'step'; n: number; turn: Turn } | { k: 'back'; n: number; out: unknown } | { k: 'fault'; n: number; what: string };

/** What a Worker, a MessagePort and a test have in common. */
export interface Port { postMessage(m: unknown): void; addEventListener(t: 'message', f: (e: { data: unknown }) => void): void; start?(): void }

export function connect(port: Port): Engine {
  let n = 0; const draws = new Map<number, (out: never) => void>(), waits = new Map<number, { done: (out: never) => void; fail: (e: Error) => void; step?: (t: Turn) => void }>();
  port.addEventListener('message', (e) => {
    const m = e.data as Tell, wait = waits.get(m.n);
    if (m.k === 'draw') draws.get(m.n)?.(m.out as never);
    else if (m.k === 'step') wait?.step?.(m.turn);
    else { waits.delete(m.n); if (m.k === 'back') wait?.done(m.out as never); else wait?.fail(new Error(m.what)); }
  });
  port.start?.();
  const send = (m: Ask) => port.postMessage(m);
  const ask = <T>(make: (n: number) => Ask, step?: (t: Turn) => void) => new Promise<T>((done, fail) => { const k = ++n; waits.set(k, { done, fail, ...(step ? { step } : {}) }); send(make(k)); });
  const watching = (make: (n: number) => Ask, draw: (out: never) => void) => { const k = ++n; draws.set(k, draw); send(make(k)); return () => { if (draws.delete(k)) send({ k: 'stop', n: k }); }; };
  return {
    watch: (view, input, draw) => watching((k) => ({ k: 'watch', n: k, view, input }), draw as never),
    status: (draw) => watching((k) => ({ k: 'status', n: k }), draw as never),
    once: (view, input) => ask((k) => ({ k: 'once', n: k, view, input })),
    run: (c) => ask((k) => ({ k: 'run', n: k, c })),
    say: (text, here, onStep, id) => ask((k) => ({ k: 'say', n: k, text, ...(here ? { here } : {}), ...(id ? { id } : {}) }), onStep),
  };
}

/**
 * The worker's end. It listens at once and keeps what it hears until an engine is attached, so nothing said while the database opens is lost.
 * An engine can be taken away and another attached (the database moved to another tab and came back): every watch goes on by itself.
 */
export function serve(port: Port): { attach(e: Engine): void; detach(): void } {
  interface Held { ask: Extract<Ask, { k: 'watch' | 'status' }>; last?: string; stop?: () => void }
  let engine: Engine | undefined; const held = new Map<number, Held>(), waiting: Ask[] = [];
  const tell = (m: Tell) => port.postMessage(m);
  const begin = (h: Held) => {
    const draw = (out: unknown) => { const key = canon(out); if (key !== h.last) { h.last = key; tell({ k: 'draw', n: h.ask.n, out }); } };
    h.stop = h.ask.k === 'status' ? engine!.status(draw) : engine!.watch(h.ask.view, h.ask.input as never, draw);
  };
  /** Only the kind of a fault crosses over. Its message could carry a record's words. */
  const answer = (m: number, work: Promise<unknown>) => { work.then((out) => tell({ k: 'back', n: m, out }), (e: unknown) => tell({ k: 'fault', n: m, what: e instanceof Error ? e.name : 'Error' })); };
  const hear = (m: Ask) => {
    if (m.k === 'watch' || m.k === 'status') { const h: Held = { ask: m }; held.set(m.n, h); if (engine) begin(h); return; }
    if (m.k === 'stop') { held.get(m.n)?.stop?.(); held.delete(m.n); return; }
    if (!engine) { waiting.push(m); return; }
    if (m.k === 'once') answer(m.n, engine.once(m.view, m.input as never));
    else if (m.k === 'run') answer(m.n, engine.run(m.c));
    else answer(m.n, engine.say(m.text, m.here, (turn) => tell({ k: 'step', n: m.n, turn }), m.id));
  };
  port.addEventListener('message', (e) => { hear(e.data as Ask); }); port.start?.();
  return {
    attach(e) { engine = e; for (const h of held.values()) begin(h); for (const m of waiting.splice(0)) hear(m); },
    detach() { for (const h of held.values()) { h.stop?.(); delete h.stop; } engine = undefined; },
  };
}
