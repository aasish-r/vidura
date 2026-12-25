// Lets the newest version in, for a window that can go no further without it. A reload alone does not do that: the old service worker stays
// for as long as a window is open, and answers with its own old files. This has to be right in the old version, because that is the one that needs it.

/** What this needs of the browser's `navigator.serviceWorker`. */
export type Workers = Pick<ServiceWorkerContainer, 'getRegistration'>;

/** `in`: the next load of the page is the newest version there is. `away`: it could not be fetched, so a load would bring this same one again. */
export async function letIn(workers: Workers | undefined): Promise<'in' | 'away'> {
  const it = await workers?.getRegistration().catch(() => undefined);
  if (!it) return 'in';                                            // nothing is kept in this browser, so the page comes from the site
  const asked = await it.update().then(() => true, () => false);
  // Its files come whole or not at all. Broken off halfway, this version stays.
  if (it.installing && await reached(it.installing, ['installed', 'activating', 'activated', 'redundant']) === 'redundant') return 'away';
  const next = it.waiting;
  // None waits: it came in already, through another window, or there is none.
  if (!next) return asked ? 'in' : 'away';
  const there = reached(next, ['activated', 'redundant']);
  next.postMessage('come in');
  return (await there) === 'activated' ? 'in' : 'away';
}

const reached = (w: ServiceWorker, states: ServiceWorkerState[]) => new Promise<ServiceWorkerState>((yes) => {
  const look = () => { if (states.includes(w.state)) { w.removeEventListener('statechange', look); yes(w.state); } };
  w.addEventListener('statechange', look); look();
});
