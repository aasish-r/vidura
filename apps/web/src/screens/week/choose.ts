// Which day stands beside the week, and how to get from one to another. The week stays where it is: only the pane at the left changes.
import { signal } from '@preact/signals';
import { status } from '../../engine.ts';
import { wide } from '../../parts/frame.tsx';
import { back, cameFrom, go, place } from '../../router.ts';

/** The day whose letters take the keyboard's focus as soon as they are drawn. */
export const reach = signal<string | undefined>(undefined);

/** From day to day is one step for the back button, which so leads to today at once. */
export function choose(day: string, how: { focus?: boolean } = {}) {
  if (day === status.value?.dayAt) { toToday(how); return; }
  if (how.focus) reach.value = day;
  go({ to: 'day', day }, { still: wide.value, replace: wide.value && place.value.to === 'day' });
}
/** The page that is being left. Twice in a row is once: the second would go back past today, to the page before it or out of Vidura. */
let left: typeof place.value | undefined;
export function toToday(how: { focus?: boolean } = { focus: true }) {
  if (place.value.to === 'today') return;
  if (how.focus && wide.value) reach.value = status.value?.dayAt;
  if (left === place.value) return;
  if (cameFrom.value?.to === 'today') { left = place.value; back(); } else go({ to: 'today' }, { still: wide.value });
}
