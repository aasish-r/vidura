// What the page imports: an Engine whose work happens in a worker.
import type { Engine } from './api.ts';
import { connect, type Port } from './wire.ts';

export { connect } from './wire.ts';
/** Start the engine in its worker. The page makes the Worker itself, because only it knows the address and the page's policy for scripts. */
export const openEngine = (worker: Worker): Engine => connect(worker as unknown as Port);
