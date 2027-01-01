// A phone whose app is closed hears of what other devices change (docs/decisions/248, 257): our server is told that it looks, and the phone with what it looks. Nobody is asked: whoever lets the phone ring means what was said elsewhere too. The phone's app alone fetches this.
import type { Engine } from '@vidura/engine';
import { CLOSED_PHONE } from '@vidura/engine/closed-phone';
import type { Phone } from '@vidura/phone';

export function hears(e: Engine, { reminders: r }: Phone): void {
  /** Our server knows this phone, and the phone looks. */
  let done = false;
  const tell = async (): Promise<void> => {
    if (!CLOSED_PHONE || !r.place || !r.look) return;
    try {
      if ((await r.leave()).ring !== 'yes') { if ((await e.run({ do: 'ringHere', at: null })).ok) await r.look(null); done = false; return; }
      const { ok, token } = await e.run({ do: 'ringHere', at: await r.place() }); if (ok && token) { await r.look(token); done = true; }
    } catch { /* no connection: with the next opening, or when somebody comes back to the app */ }
  };
  // Not before the copy is up to date: what the others wrote comes first.
  const end = e.status((s) => { if (s.sync !== 'synced') return; queueMicrotask(() => { end(); }); void tell(); });
  const ask = r.ask; r.ask = async () => { const said = await ask(); if (said.ring === 'yes') void tell(); return said; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !done) void tell(); });
}
