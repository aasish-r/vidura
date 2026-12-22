// Our own mistakes leave a trace on this device: when, in which version, which kind and where in the code. Never what an error said, because that may hold somebody's words.
// They go into the locked drawer first and from there to the records, so one that keeps the records from opening is not lost either. Nothing here is sent.
import { signal } from '@preact/signals';
import type { Engine } from '@vidura/engine';
import { faultIn, faultOf, type Mistake } from '@vidura/engine/fault';
import { keep, readAll } from './keep.ts';

declare const __MADE__: string;
/** Which version this is: the first seven letters of its commit. */
export const MADE = typeof __MADE__ === 'string' ? __MADE__ : '';

/** What of the page cannot be drawn at this moment. While there is anything, the page says so. */
export const broken = signal<ReadonlySet<string>>(new Set());
export const breaks = (part: string) => { broken.value = new Set([...broken.value, part]); };
export const heals = (part: string) => { if (broken.value.has(part)) broken.value = new Set([...broken.value].filter((x) => x !== part)); };

const PLACE = 'mistake:', MOST = 10, told = new Set<string>();
type Kept = Mistake & { name: string };
let engine: Promise<Engine> | undefined;
const hour = () => { const d = new Date(), two = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}`; };

/** One mistake is told once in a visit, however often it happens. */
export function mistake(what: string) {
  if (told.has(what) || told.size >= MOST) return;
  told.add(what);
  const name = `${PLACE}${crypto.randomUUID()}`;
  void keep(name, { name, at: hour(), made: MADE, what } satisfies Kept).then(handOver);
}
export const caught = (e: unknown) => { mistake(faultOf(e)); };

async function handOver() {
  const e = await engine; if (!e) return;
  for (const { name, at, made, what } of await readAll<Kept>(PLACE)) await e.run({ do: 'mistake', at, made, what }).then(() => keep(name, undefined), () => {});    // no records to go to: the drawer has it for the next time
}

/** From the start on: what nobody caught in the page, and what was left from a visit in which the records did not open. */
export function noteMistakes(records: Promise<Engine>) {
  engine = records;
  addEventListener('error', (e) => { const what = faultIn(e); if (what) mistake(what); });
  addEventListener('unhandledrejection', (e) => { caught(e.reason); });
  void handOver();
}
