// Numbers that are written in wrangler.jsonc. Whatever is no plain number is nothing at all, so a slip closes and never opens. `none` has to be written out: then there is no limit.

/** Units in a dollar: a hundredth of a cent. Everything that is counted of the AI is counted in these. */
export const UNIT = 10_000;
/** So many dollars, in units. */
export const dollars = (setting: string | undefined): number => (setting === 'none' ? Number.POSITIVE_INFINITY : /^\d+(?:\.\d+)?$/.test(setting ?? '') ? Math.floor(Number(setting) * UNIT) : 0);
export const howMany = (setting: string | undefined): number => (setting === 'none' ? Number.POSITIVE_INFINITY : /^\d+$/.test(setting ?? '') ? Number(setting) : 0);
