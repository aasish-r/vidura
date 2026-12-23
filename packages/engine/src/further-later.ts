// What stands for the pages of further.ts in the app until one of them is opened: nothing. In Node, for tests, `#further` is the file itself (package.json, "imports").
import type { Further as All } from './further.ts';

export type Further = All;
export const further: All | undefined = undefined;
