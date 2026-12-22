// What another app may say when it opens this one. Any app can start Vidura with words of its own, so these are read as a stranger's.
import type { Go } from '@vidura/engine';

/** The place that a reminder names, or nothing. */
export function placeIn(go: string): Go | undefined {
  try { const to = JSON.parse(go) as Go | null; return typeof to === 'object' && typeof to?.to === 'string' ? to : undefined; } catch { return undefined; }
}
/** The two addresses that open the app from outside, without their host: an invite and a second device. Every other one leads nowhere. */
export function doorIn(url: string): string | undefined {
  const u = URL.canParse(url) ? new URL(url) : undefined;
  return u?.protocol === 'https:' && (u.pathname === '/i' || u.pathname === '/link') ? u.pathname + u.hash : undefined;
}
