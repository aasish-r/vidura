// In the list behind the bell a line can be swiped to the left or to the right, and is dismissed (the owner, 1 January 2027). It comes with that page.
// It presses the line's own "Dismiss", so it does what the button does, with the same Undo, and a line without that button cannot be swiped. The button stays for a keyboard, a mouse and a screen reader.

/** Nearer to the edge than this a finger means Android's way back. */
const EDGE = 24;
/** So far it is not known yet whether the finger scrolls or swipes. */
const SLOP = 10;
/** A slow finger has to come this far, as a part of the width. A quick one only a little way. */
const FAR = 0.35, QUICK = 0.5, LEAST = 56;
interface Swipe { id: number; row: HTMLElement; off: HTMLElement; x: number; y: number; dx: number; on: boolean; /** The last moments, for how quick it is at the end. */ trail: [at: number, x: number][] }
let now: Swipe | undefined;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const put = (row: HTMLElement, dx: number, glides: boolean): void => { row.style.transition = glides && !calm() ? 'transform .18s ease-out, opacity .18s' : 'none'; row.style.transform = dx ? `translateX(${dx}px)` : ''; row.style.opacity = dx ? String(Math.max(0.25, 1 - Math.abs(dx) / row.offsetWidth)) : ''; };
const back = (s: Swipe): void => { if (s.on) put(s.row, 0, true); };

document.addEventListener('pointerdown', (e) => {
  if (now) { back(now); now = undefined; return; }      // a second finger: no swipe
  if (e.pointerType === 'mouse' || !e.isPrimary || !(e.target instanceof Element) || e.target.closest('input, textarea') || e.clientX < EDGE || e.clientX > innerWidth - EDGE) return;
  const row = e.target.closest<HTMLElement>('.with-end, .question, .gutter'), off = row?.querySelector<HTMLElement>(':scope > .off'); if (!row || !off) return;
  now = { id: e.pointerId, row, off, x: e.clientX, y: e.clientY, dx: 0, on: false, trail: [[e.timeStamp, e.clientX]] };
});
document.addEventListener('pointermove', (e) => {
  const s = now; if (s?.id !== e.pointerId) return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
  if (!s.on) { if (Math.abs(dy) > SLOP && Math.abs(dy) >= Math.abs(dx)) { now = undefined; return; } if (Math.abs(dx) < SLOP || Math.abs(dx) < 1.5 * Math.abs(dy)) return; s.on = true; }
  s.dx = dx; s.trail = [...s.trail.filter(([at]) => e.timeStamp - at < 100), [e.timeStamp, e.clientX]]; put(s.row, dx, false);
});
document.addEventListener('pointerup', (e) => {
  const s = now; if (s?.id !== e.pointerId) return; now = undefined; if (!s.on) return;
  // The finger ends on a link or a button of the line, and did not mean to press it.
  const still = (c: Event) => { c.preventDefault(); c.stopPropagation(); }; document.addEventListener('click', still, { capture: true, once: true });
  const [at, x] = s.trail[0], quick = (e.clientX - x) / Math.max(1, e.timeStamp - at), way = Math.sign(s.dx), gone = Math.abs(s.dx) > FAR * s.row.offsetWidth || (Math.abs(s.dx) > LEAST && quick * way > QUICK);
  if (gone) put(s.row, way * s.row.offsetWidth, true); else back(s);
  setTimeout(() => {
    document.removeEventListener('click', still, { capture: true }); if (!gone || !s.row.isConnected) return; s.off.click();
    // It was refused, and the line says why: then it stands there again.
    setTimeout(() => { if (s.row.isConnected) back(s); }, 700);
  }, gone && !calm() ? 180 : 30);
});
// The browser scrolls, or Android has taken the gesture.
document.addEventListener('pointercancel', (e) => { if (now?.id === e.pointerId) { back(now); now = undefined; } });
export {};
