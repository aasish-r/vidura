// The laptop's three keys: / goes to the say bar, Escape closes what is open at the right, Ctrl+Z is Undo.
import { COPY } from './copy.ts';
import { lastChange, run } from './engine.ts';
import { announce } from './parts/announce.tsx';
import { wide } from './parts/frame.tsx';
import { go, over, place, uncover } from './router.ts';
import { parentOf, wordOf } from './routes.ts';
import { focusSay } from './say/say-bar.tsx';

const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && e.target.matches('input, textarea, [contenteditable]');

export function startKeys() {
  window.addEventListener('keydown', (e) => {
    if (typing(e) || e.altKey) return;
    if (e.key === '/' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); focusSay(); }
    if (e.key === 'Escape') {
      if (over.value) uncover();
      else if (wide.value && place.value.to !== wordOf(place.value) && place.value.to !== 'today') go(parentOf(place.value));
    }
    if (e.key === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey && lastChange.value) {
      e.preventDefault();
      void run({ do: 'undo', change: lastChange.value }).then((d) => announce(d.line ?? (d.ok ? COPY.undone : COPY.keys.failed)));
    }
  });
}
