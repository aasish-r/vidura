// The laptop's three keys: / goes to the say bar, Escape closes what is open at the right or goes back to today, Ctrl+Z is Undo.
import { effect } from '@preact/signals';
import { COPY } from './copy.ts';
import { lastChange, run, tookBack } from './engine.ts';
import { announce } from './parts/announce.tsx';
import { wide } from './parts/frame.tsx';
import { go, over, place, uncover } from './router.ts';
import { parentOf, wordOf } from './routes.ts';
import { isIn } from './signed-in.ts';
import { focusSay } from './say/say-bar.tsx';
import { toToday } from './screens/week/choose.ts';

const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && e.target.matches('input:not([type=checkbox], [type=radio]), textarea, [contenteditable]');   // a tick holds no words

export function startKeys() {
  effect(() => { void place.value; tookBack.value = undefined; });
  window.addEventListener('keydown', (e) => {
    if (typing(e) || e.altKey || !isIn()) return;
    if (e.key === '/' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); focusSay(); }
    if (e.key === 'Escape') {
      if (over.value) uncover();
      else if (place.value.to === 'day') toToday();
      else if (wide.value && place.value.to !== wordOf(place.value) && place.value.to !== 'today') go(parentOf(place.value));
    }
    if (e.key === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey && lastChange.value) {
      e.preventDefault();
      void run({ do: 'undo', change: lastChange.value }).then((d) => { tookBack.value = d.line ?? (d.ok ? COPY.tookBack(d.what) : COPY.keys.failed); announce(tookBack.value); });
    }
  });
}
