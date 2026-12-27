// What stands for the pages of a lab's values (lab.ts) in the app until there are such values: nothing. In Node, for tests, `#lab-pages` is the file itself (package.json, "imports").
export const pages: typeof import('./lab.ts') | undefined = undefined;
