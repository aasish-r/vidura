// Picking a block up in the laptop's timetable. Never the only way: a task also offers "Move" on its own page.
import { landing } from './blocks.ts';

const STILL = 4;                                                   // less than this is a click, not a drag

/** Follows the pointer from here until it is let go. `drop` hears how many days on, and the new minute of the day. */
export function lift(e: PointerEvent, block: { at: number; minutes: number }, end: number, drop: (days: number, at: number) => void) {
  if (e.button !== 0 || e.pointerType === 'touch') return;         // a finger scrolls the page here
  const el = e.currentTarget as HTMLElement, column = el.closest<HTMLElement>('.day-column')!, all = column.parentElement!;
  const own = [...all.querySelectorAll('.day-column')], index = own.indexOf(column);
  const wide = own.length > 1 ? own[1].getBoundingClientRect().left - own[0].getBoundingClientRect().left : 1;
  const tall = column.querySelector('ul')!.getBoundingClientRect().height / end, x = e.clientX, y = e.clientY;
  let to: ReturnType<typeof landing> | undefined;
  const over = new AbortController(), when = { signal: over.signal };
  const stop = () => { over.abort(); el.classList.remove('lifted'); el.style.transform = ''; };
  window.addEventListener('pointermove', (m) => {
    const dx = m.clientX - x, dy = m.clientY - y;
    if (!to && Math.hypot(dx, dy) < STILL) return;
    to = landing(block, { days: dx / wide, minutes: dy / tall }, { before: index, after: own.length - 1 - index, end });
    el.classList.add('lifted');
    el.style.transform = `translate(${to.days * wide}px, ${(to.at - block.at) * tall}px)`;
  }, when);
  window.addEventListener('pointerup', () => {
    stop();
    if (!to) return;
    const swallow = (c: Event) => { c.preventDefault(); c.stopPropagation(); };   // the click that ends a drag opens nothing
    window.addEventListener('click', swallow, true);
    setTimeout(() => window.removeEventListener('click', swallow, true));
    if (to.days || to.at !== block.at) drop(to.days, to.at);
  }, when);
  window.addEventListener('pointercancel', stop, when);
  window.addEventListener('keydown', (k) => { if (k.key === 'Escape') { k.stopImmediatePropagation(); stop(); } }, { ...when, capture: true });
}
