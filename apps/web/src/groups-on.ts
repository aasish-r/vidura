// Are there pages about groups (issue 169)? The switch is the engine's own, so one line turns on all of it. `localStorage.groups = 'try'` turns it on in one browser, for the tests and for whoever wants to see it: it hides, and protects nothing.
import { ON } from '@vidura/engine/shelves';
import { demoAt } from './keep.ts';

export const groupsOn: boolean = demoAt === null && (ON || (() => { try { return localStorage.getItem('groups') === 'try'; } catch { return false; } })());
