// Tables and long expressions that reading a sentence needs, and showing a day does not. Made as the app opens they made the first day half as slow again (decision 073).
// Each is made in the very call that first asks for it, so no rule can be passed because its table is not there yet. Nothing waits, and nothing can be missing.
// What nobody has asked for is made in the quiet after the first day (`makeReady`), so that the first sentence does not pay for it.

const waiting: (() => unknown)[] = [];
/** `make` runs once, at the first call. */
export function later<T>(make: () => T): () => T {
  let made: { it: T } | undefined; const get = () => { if (!made) made = { it: make() }; return made.it; }; waiting.push(get); return get;
}
/** A set that is made when somebody first looks into it. */
export function setLater(make: () => Iterable<string>): { has(w: string): boolean } { const get = later(() => new Set(make())); return { has: (w) => get().has(w) }; }
/** An expression that is built when a text first meets it. Only what the rules use of one, so that the types refuse the rest. */
export interface Sought { test(s: string): boolean; exec(s: string): RegExpExecArray | null; lastIndex: number }
export function sought(source: () => string, flags: string, Kind: new (s: string, f: string) => RegExp = RegExp): Sought & { all(s: string): RegExpExecArray[] } {
  const get = later(() => new Kind(source(), flags));
  return { all: (s) => { get().lastIndex = 0; return [...s.matchAll(get())]; }, test: (s) => get().test(s), exec: (s) => get().exec(s), get lastIndex() { return get().lastIndex; }, set lastIndex(n) { get().lastIndex = n; } };
}
/** Runs an expression on a few harmless words. To build one costs nothing: a browser reads it when it first runs, and again, for good, when it runs a second time. And it does all that once for plain letters and once for words with any other sign in them, such as ₹. */
export const warm = (re: { test(s: string): boolean; lastIndex?: number }): void => { for (const s of ['lunch 400', 'lunch ₹400']) for (let i = 0; i < 2; i++) { if (re.lastIndex !== undefined) re.lastIndex = 0; re.test(s); } if (re.lastIndex !== undefined) re.lastIndex = 0; };
/** Makes what is still waiting, one after the other. `breath` lets a sentence in between two of them. */
export async function makeReady(breath: () => Promise<void>): Promise<void> { for (let get = waiting.shift(); get; get = waiting.shift()) { const it = get(); if (it instanceof RegExp) warm(it); await breath(); } }
/** How much nobody has asked for yet. For the tests. */
export const stillWaiting = (): number => waiting.length;
