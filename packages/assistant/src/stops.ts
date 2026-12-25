// What stops a medicine, leaves one dose out or starts it again: fetched when somebody says so, and not with the gate for a medicine that is set.
// If it does not come, nothing is stopped: the words are kept and it rings on.
export { offAlone, offAsks, offFirst, startAgain } from './dose-off.ts';
export { ringsOn } from './silent.ts';
export { daySaid, firstHeard, hear, stopSure } from './stop-sure.ts';
