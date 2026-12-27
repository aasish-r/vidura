// Are there pages about groups (issue 169)? The switch is the engine's own, so one line turns on all of it. While that is off, `localStorage.groups = 'try'` turns it on in one browser: it hides, and protects nothing.
import { ON } from '@vidura/engine/shelves';
import { demoAt } from './keep.ts';

export const groupsOn: boolean = demoAt === null && (ON || (() => { try { return localStorage.getItem('groups') === 'try'; } catch { return false; } })());
