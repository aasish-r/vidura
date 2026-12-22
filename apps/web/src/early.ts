// The engine's thread starts here, in a small file of its own that runs before the page's script has even been read. A browser starts a thread only when the
// page's script takes a break, and that one draws the whole first page in one go: started from there, the engine lost a good tenth of the opening.
// The thread does nothing before it is told to open (packages/engine/src/worker.ts), so whoever never gets that far has touched no records.
import records from '@vidura/engine/worker?worker&url';
import { demoAt } from './asked.ts';
import example from './demo/example.ts?worker&url';
import { ownScript } from './trusted.ts';

// The moment goes along as the thread's name and not in its address. What a thread fetches later shares a file with it by its plain address, and under another one that file would run a second time: two engines in one thread.
const make = () => new Worker(ownScript(demoAt === null ? records : example), { type: 'module', name: demoAt === null ? 'engine' : `at ${demoAt}` });
let first: Worker | undefined;
/** A thread that did not load says so once, and maybe before anybody listens. That one is thrown away, and the next one says it again to whoever asked. */
const lost = () => { first?.terminate(); first = undefined; };
try { first = make(); first.addEventListener('error', lost); } catch { /* whoever asks for one meets the same, and can say it */ }

/** The thread that has started already, once. After that a new one each time: the page came back with the Back button, or the records were forgotten. */
export function thread(): Worker { const w = first; first = undefined; w?.removeEventListener('error', lost); return w ?? make(); }
