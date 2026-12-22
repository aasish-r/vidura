// One quiet place that tells a screen reader what changed, without moving its focus.
import { signal } from '@preact/signals';

const told = signal('');
export function announce(text: string) {
  told.value = '';
  setTimeout(() => { told.value = text; }, 60);                    // emptied first, so the same words twice are read twice
}
export const Announcer = () => <p class="hidden" role="status" aria-live="polite">{told}</p>;
