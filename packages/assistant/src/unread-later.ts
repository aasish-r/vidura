// What stands for the rules beside a secret (unread.ts) in the app until a sentence names one: nothing. In Node, for tests and evaluation sets, `#unread` is the file itself (package.json, "imports").
import type { unread as Rules } from './unread.ts';

export const unread: typeof Rules | undefined = undefined;
