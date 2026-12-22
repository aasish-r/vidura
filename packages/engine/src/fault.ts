// A mistake of ours, as it may be written down: which kind and where, never what it said. The page and the engine use the same words, so one mistake is one entry.

/** Which mistake of ours it was, and where, as our own server writes it down too: never its message, which may hold somebody's words. */
export function faultOf(e: unknown): string {
  const name = e instanceof Error && /^\w{1,40}$/.test(e.name) ? e.name : 'Error', at = e instanceof Error ? /([\w.-]{1,60}\.[cm]?[jt]s):(\d+):(\d+)/.exec(e.stack?.split('\n').find((l) => /\.[cm]?[jt]s:\d+:\d+/.test(l) && !l.includes(e.message || '\0')) ?? '') : null;
  return at ? `${name} ${at[1]}:${at[2]}:${at[3]}` : name;
}

/** `at`: the hour. `made`: which version of the app, because a place means something only there. */
export interface Mistake { at: string; made: string; what: string }
const MOST = 10, SHAPE = { at: /^\d{4}-\d\d-\d\dT\d\d$/, made: /^[\w.-]{0,20}$/, what: /^\w{1,40}(?: [\w.-]{1,60}:\d{1,7}:\d{1,7})?$/ };
/** Nothing that could be somebody's words gets in, whoever hands it over. */
export const isMistake = (m: Mistake): boolean => (Object.keys(SHAPE) as (keyof Mistake)[]).every((k) => typeof m[k] === 'string' && SHAPE[k].test(m[k]));
/** The last ten, each once, with the hour it was seen last. The same list comes back when nothing is new. */
export function withMistake(had: Mistake[], { at, made, what }: Mistake): Mistake[] {
  const last = had.at(-1), same = (x: Mistake) => x.made === made && x.what === what;
  return last && same(last) && last.at === at ? had : [...had.filter((x) => !same(x)), { at, made, what }].slice(-MOST);
}
/** What a browser says of an error that nobody caught. Its message is read for the kind and for nothing else. */
export const faultIn = (e: { message?: string; filename?: string; lineno?: number; colno?: number }): string | undefined => {
  const file = /([\w.-]{1,60}\.[cm]?[jt]s)(?:\?.*)?$/.exec(e.filename ?? '')?.[1]; if (!file || !e.lineno) return undefined;
  return `${/^(?:Uncaught )?(\w{0,33}Error):/.exec(e.message ?? '')?.[1] ?? 'Error'} ${file}:${e.lineno}:${e.colno ?? 0}`;
};
