// How often somebody has spoken a sentence here, up to three. That is enough to offer "Say it", and then the counting ends.
// It stays in this device's own drawer: no record says whether a sentence was typed or spoken, and none has to.
import { keep, read } from '../keep.ts';

const ENOUGH = 3, SPOKEN = 'spoken';
let times: Promise<number> | undefined;
const so = () => (times ??= read<number>(SPOKEN).then((n) => n ?? 0));

export function spoke() {
  times = so().then((n) => { if (n < ENOUGH) void keep(SPOKEN, n + 1); return Math.min(n + 1, ENOUGH); });
}
export const speaksOften = async (): Promise<boolean> => await so() >= ENOUGH;
