// A phone whose app is closed hears of what other devices change (docs/decisions/248): our server is told where it is reached, and the phone with what it looks. Nobody is asked: whoever lets the phone ring means what was said elsewhere too. The phone's app alone fetches this.
import type { Engine } from '@vidura/engine';
import { CLOSED_PHONE } from '@vidura/engine/closed-phone';
import type { Phone } from '@vidura/phone';

/** Off. `localStorage.hears = 'try'` turns it on in one app for tests, and only the debug app has the right to be woken. Asked each time, and not once at the start. */
const on = (): boolean => { try { return CLOSED_PHONE || localStorage.getItem('hears') === 'try'; } catch { return CLOSED_PHONE; } };

export function hears(e: Engine, { reminders: r }: Phone): void {
  /** Google reaches this phone. */
  let placed = false;
  const tell = async (): Promise<void> => {
    if (!on() || !r.place || !r.look) return;
    try {
      if ((await r.leave()).ring !== 'yes') { if ((await e.run({ do: 'ringHere', at: null })).ok) await r.look(null); placed = false; return; }
      const { key } = await e.run({ do: 'ringHere' }), at = key && await r.place(new Uint8Array(key)); if (!at) return;
      const { ok, token } = await e.run({ do: 'ringHere', at }); if (ok && token) { await r.look(token); placed = !!at.url; }
    } catch { /* no connection: with the next opening, or when somebody comes back to the app */ }
  };
  // Not before the copy is up to date: what the others wrote comes first.
  const end = e.status((s) => { if (s.sync !== 'synced') return; queueMicrotask(() => { end(); }); void tell(); });
  const ask = r.ask; r.ask = async () => { const said = await ask(); if (said.ring === 'yes') void tell(); return said; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !placed) void tell(); });
}
