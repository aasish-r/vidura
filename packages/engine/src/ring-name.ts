// Under which name a browser that may ring stands among the records.
import { TO_THE_MINUTE } from '@vidura/sync/to-the-minute';

/** Another name whenever the hours are reckoned another way: a version from before that is open somewhere would take ours off the server and put its own there. So it does not find these. `rings:` until 27 December 2026 rang for no medicine, `bell:` rings at the last five minutes and never for what is nearer. */
export const RINGS = TO_THE_MINUTE ? 'chime:' : 'bell:';
/** What goes when this device says anew that its browser may ring. */
export const BEFORE = TO_THE_MINUTE ? ['rings:', 'bell:'] : [];
