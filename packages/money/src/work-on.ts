// The engine's side of work.ts: it hands the words of a file to the other thread and waits. The rules for reading them are not here, so the engine does not carry them.
import type { Port, Work, Worked } from './work.ts';

/** In the engine. `ms`: what is left of the time for this file. When it is over the thread is ended, whatever it is doing. */
export function workOn(t: { port: Port & { removeEventListener(kind: string, f: unknown): void }; stop(): void }, w: Work, ms: number): Promise<Worked | 'too slow' | 'broken'> {
  return new Promise((yes) => {
    const end = (x: Worked | 'too slow' | 'broken') => { clearTimeout(timer); t.port.removeEventListener('message', hear); t.port.removeEventListener('error', fell); yes(x); };
    const hear = ({ data }: MessageEvent<{ done?: Worked | null } | undefined>) => { if (data && 'done' in data) end(data.done ?? 'broken'); }, fell = () => { t.stop(); end('broken'); };
    const timer = setTimeout(() => { t.stop(); end('too slow'); }, Math.max(0, ms));
    t.port.addEventListener('message', hear); (t.port as unknown as EventTarget).addEventListener('error', fell); t.port.postMessage({ work: w });
  });
}
