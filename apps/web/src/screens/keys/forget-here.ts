import { run } from '../../engine.ts';

/** The box on the page is the second question already. A phone asks for its own lock then. */
export const forgetHere = async () => { const d = await run({ do: 'forgetEverything', sure: true }); return d.again ? run({ do: 'forgetEverything', sure: true, again: true }) : d; };
