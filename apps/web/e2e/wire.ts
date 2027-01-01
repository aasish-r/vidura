// What crosses between the page and its engine, seen and played. For what no example life can be made to do: a refusal, a change from another device, a phone.
import type { Page } from './errors.ts';

/** `run` and `keys`: what is answered to a command or a step in place of the engine; 'never' for no answer. `views`: what is laid over the answer of a view, and under `status` over how things stand. */
export interface Played { run?: Record<string, object | 'never'>; keys?: Record<string, object | 'never'>; views?: Record<string, object> }
/** `said`: the sentences that went to the engine, by id. The same id twice is one sentence. `ran`: the commands. */
export interface Went { said: Map<string, string>; ran: string[] }

/** Before the page is opened. Calling it for each page of a context gives each its own. */
export async function wire(page: Page, played: Played = {}): Promise<Went> {
  const went: Went = { said: new Map(), ran: [] };
  await page.exposeFunction('went', (m: { say?: [string, string]; run?: string }) => { if (m.say) went.said.set(...m.say); if (m.run) went.ran.push(m.run); });
  await page.addInitScript((played: Played) => {
    const tell = (m: object) => { void (globalThis as unknown as { went: (m: object) => Promise<void> }).went(m); };
    const viewOf = new Map<number, string>();
    globalThis.Worker = class extends Worker {
      /** The page listens in two places, and each hears a message once. */
      private hearers: ((e: MessageEvent) => void)[] = [];
      override addEventListener(kind: string, f: EventListenerOrEventListenerObject) {
        if (kind !== 'message') { super.addEventListener(kind, f); return; }
        const hear = f as (e: MessageEvent) => void; this.hearers.push(hear);
        super.addEventListener('message', (e) => {
          const m = (e as MessageEvent).data as { k: string; n: number; out?: object }, over = m.k === 'draw' && played.views?.[viewOf.get(m.n) ?? ''];
          hear(over ? { data: { ...m, out: { ...m.out, ...over } } } as MessageEvent : e as MessageEvent);
        });
      }
      override postMessage(m: { k: string; n: number; view?: string; id?: string; text?: string; c?: { do: string }; s?: { step: string } }) {
        if (m.k === 'watch') viewOf.set(m.n, m.view!); if (m.k === 'status') viewOf.set(m.n, 'status');
        if (m.k === 'say') tell({ say: [m.id!, m.text!] });
        if (m.k === 'run') tell({ run: m.c!.do });
        const out = m.k === 'run' ? played.run?.[m.c!.do] : m.k === 'keys' ? played.keys?.[m.s!.step] : undefined;
        if (out === 'never') return;
        if (out) setTimeout(() => { for (const hear of this.hearers) hear({ data: { k: 'back', n: m.n, out } } as MessageEvent); }, 20); else super.postMessage(m);
      }
    } as typeof Worker;
  }, played);
  return went;
}

/** The phone's shell, as far as the page can tell: a tile to speak from, an inbox for shared words, a recogniser. */
export interface Shell { share(id: string, text: string): void; /** The phone put this in the inbox while the app is open. */ fact(f: object): void; waiting(): number; opened(how: object): void; tile(): void; hear(words: string): boolean; late(words: string): void; last?: string;
  /** What the phone's sheet for a file does, and what lies there afterwards. */
  sheet: 'saves' | 'closed' | 'full' | 'slow'; saved: Record<string, number>; tileAsked: number; tileSays: 'added' | 'no'; /** The phone's own lock: opened, closed again, or none is set up. What it was asked for stands in `why`. */ own: 'yes' | 'no' | 'none'; why: string[];
  /** What the phone says when it is asked for leave to ring. Absent: it was given long ago. */
  ringSays?: 'yes' | 'no' }
export const playShell = (page: Page) => page.addInitScript(() => {
  const box = () => JSON.parse(localStorage.getItem('inbox') ?? '[]') as string[], put = (f: string[]) => localStorage.setItem('inbox', JSON.stringify(f));
  const listeners: ((n: object) => void)[] = [], nudge = (n: object) => { for (const f of listeners) f(n); }; let back: ((d: object) => void) | undefined, latest = back, heard = '';
  const listening = () => !!document.querySelector('.speak[aria-pressed=true]');
  let open = '', size = 0, asked = false;
  const shell: Shell = {
    sheet: 'saves', saved: {}, tileAsked: 0, tileSays: 'added', own: 'none', why: [],
    share(id, text) { put([...box(), JSON.stringify({ id, at: Date.now(), source: 'share', kind: 'text', body: { text } })]); nudge({ is: 'facts' }); },
    fact(f) { put([...box(), JSON.stringify(f)]); nudge({ is: 'facts' }); },
    waiting: () => box().length,
    tile() { nudge({ is: 'opened', opened: { by: 'listen' } }); }, opened(how) { nudge({ is: 'opened', opened: how }); },
    hear(words) { if (!back || !listening()) return false; heard = `${heard} ${words}`.trim(); back({ words: heard, final: false }); return true; },
    late(words) { latest?.({ words, final: true }); },                      // whether or not anybody still wants to hear it
  };
  const calls: Record<string, (o: { ids?: string[]; name?: string; data?: string; why?: string }) => unknown> = {
    'Save.open': (o) => { open = o.name!; size = 0; return { open: shell.sheet !== 'closed' }; }, 'Save.close': () => { shell.saved[open] = size; return {}; }, 'Save.drop': () => { delete shell.saved[open]; return { gone: true }; },
    'Save.write': async (o) => { while (shell.sheet === 'slow') await new Promise((go) => { setTimeout(go, 50); }); if (shell.sheet === 'full') throw Object.assign(new Error('full'), { code: 'full' }); size += atob(o.data!.replace(/-/g, '+').replace(/_/g, '/')).length; return {}; },
    'Shell.tile': () => ({ tile: 'ask' }), 'Shell.offerTile': () => { shell.tileAsked++; return { tile: shell.tileSays }; },
    'Shell.start': () => ({ opened: { by: 'person' }, facts: box().length, database: 'A'.repeat(43) }),
    'Inbox.take': () => ({ facts: box() }), 'Inbox.done': (o) => put(box().filter((f) => !o.ids!.includes((JSON.parse(f) as { id: string }).id))),
    'Keys.prove': (o) => { shell.why.push(o.why!); return { lock: shell.own }; }, 'Keys.load': () => ({}), 'Keys.canSeal': () => ({ leave: 'cannot' }), 'Reminders.leave': () => ({ ring: shell.ringSays && !asked ? 'ask' : shell.ringSays ?? 'yes', exact: true }), 'Reminders.ask': () => { asked = true; return { ring: shell.ringSays ?? 'yes', exact: true }; }, 'Sources.read': () => ({ raw: '{}' }),
    // The last words come a moment after it was told to stop, and then that it has stopped.
    'Speech.stop': () => { const mine = back; setTimeout(() => { mine?.({ words: `${heard}${shell.last ? ` ${shell.last}` : ''}`, final: true }); mine?.({ ended: '' }); if (back === mine) back = undefined; }, 40); },
  };
  Object.assign(globalThis, {
    shell,
    Capacitor: {
      nativePromise: async (plugin: string, method: string, o: object = {}) => calls[`${plugin}.${method}`]?.(o) ?? {},
      nativeCallback(plugin: string, method: string, _: object, b: (d: object) => void) { if (`${plugin}.${method}` === 'Speech.listen') { back = latest = b; heard = ''; } return '1'; },
      addListener(_: string, __: string, b: (n: object) => void) { listeners.push(b); return { remove: async () => {} }; },
    },
  });
});
