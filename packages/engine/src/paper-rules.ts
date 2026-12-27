/** The rules for reading a statement, in a file of their own: fetched when a paper is handed over, and not at every opening. */
export { empty, propose, readPaper } from '@vidura/money';
/** The rules for a lab's report, in a file of their own again: most papers are none. */
export const lab = () => import('./lab.ts');
