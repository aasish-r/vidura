// The door for the reports of labs: their names, units and figures. A file of its own, fetched when a paper turns out to be one, or when somebody speaks of such a value.
// What reads a report stays in read.ts, which only the thread that opened the file fetches (work.ts).
export type { Lab, LabRow } from './read.ts';
export { named, wordsOf, testOf, TESTS, type Test } from './tests.ts';
export { exact, STEP, type Unit, unitOf } from './units.ts';
export { num, pointOf, value } from './figures.ts';
