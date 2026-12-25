// The half of the engine that reads: every rule about a sentence, about what may leave and what is not kept, and what is made of it. It is a file of its own and comes after the first day (host.ts).
// Nothing else in the engine may import these at once, or all of it is loaded before anything is shown. `test/halves.test.ts` holds that.
export { comeWith, practise, readyFor, warm } from '@vidura/assistant';
export { addressIn } from './greet.ts';
export { turnsOf } from './turns.ts';
export { telling } from './telling.ts';
