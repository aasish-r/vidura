// The words in the say bar, with a played recogniser and a drawer in memory. The same promises are tried in a real browser in e2e/words.spec.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Engine, Status, Turn } from '@vidura/engine';
import * as fc from 'fast-check';

// ---- what the page's code needs of a browser, and no more ----

/** The drawer's place. Every request answers a moment later, as in a browser. */
const drawer = new Map<string, unknown>();
/** How much of the drawer's work is under way, and how much was begun so far. */
let busy = 0, begun = 0;
/** Which of the things that are being locked take long, as on a machine that stands still for a moment. */
let slowly: ((text: string) => boolean) | undefined;
const answer = <T>(result: T) => { const r = { result, onsuccess: null as (() => void) | null }; busy++; begun++; setImmediate(() => { busy--; r.onsuccess?.(); }); return r; };
for (const what of ['generateKey', 'encrypt', 'decrypt'] as const) {
  const real = crypto.subtle[what].bind(crypto.subtle) as (...a: unknown[]) => Promise<unknown>;
  Object.defineProperty(crypto.subtle, what, { value: async (...a: unknown[]) => { busy++; begun++; try { if (what === 'encrypt' && slowly?.(new TextDecoder().decode(a[2] as Uint8Array))) await new Promise((r) => setTimeout(r, 40)); return await real(...a); } finally { busy--; } } });
}
const store = {
  get: (k: string) => answer(drawer.get(k)), put: (v: unknown, k: string) => { drawer.set(k, v); return answer(k); }, delete: (k: string) => { drawer.delete(k); return answer(undefined); },
  getAllKeys: (r: { from: string }) => answer([...drawer.keys()].filter((k) => k.startsWith(r.from)).sort()),
};
/** A transaction is all or nothing: what is asked of it is done at its end, together. After each one the drawer is as a page would find it that was closed just then. */
const found: Map<string, unknown>[] = [];
function transaction(_: string, how?: string) {
  if (how !== 'readwrite') return { objectStore: () => store };
  const asked: (() => void)[] = [], t = { oncomplete: null as (() => void) | null, objectStore: () => ({ ...store, put: (v: unknown, k: string) => { asked.push(() => drawer.set(k, v)); return answer(k); }, delete: (k: string) => { asked.push(() => drawer.delete(k)); return answer(undefined); } }) };
  busy++; begun++; setImmediate(() => setImmediate(() => { busy--; for (const f of asked) f(); found.push(new Map(drawer)); t.oncomplete?.(); }));
  return t;
}
/** Hears what the test says, and ends when the test lets it. */
class Played {
  static last?: Played;
  static available = async () => 'available';
  onresult?: (e: unknown) => void; onend?: () => void; stopped = false;
  constructor() { Played.last = this; }
  start() {} stop() { this.stopped = true; }
  hear(words: string, isFinal = false) { this.onresult?.({ results: [Object.assign([{ transcript: words }], { isFinal })] }); }
  end() { this.onend?.(); }
}
Object.assign(globalThis, {
  location: { search: '', hostname: 'localhost', hash: '' }, SpeechRecognition: Played, window: { scrollY: 0, scrollTo() {} }, history: { pushState() {}, replaceState() {}, back() {} }, addEventListener() {},   // what it does when the connection is back: e2e/early.spec.ts
  IDBKeyRange: { bound: (from: string) => ({ from }) }, indexedDB: { open: () => answer({ createObjectStore: () => store, transaction, close() {} }) },
});
const { HERE, draft, hearing, listen, stop, write, add } = await import('../src/say/draft.ts');
const { answers, resume, sendDraft, send } = await import('../src/say/say.ts');
const { act, connect, lastChange, run } = await import('../src/engine.ts');
const { keep, read } = await import('../src/keep.ts');
const { go } = await import('../src/router.ts');

/** What reached the engine, by the sentence's id: the same one twice is one sentence. */
const reached = new Map<string, { text: string; here: unknown }>();
/** Whether a sentence changes something, and whether the rules for reading one are missing. */
let drew = false, unread = false;
await connect(async () => ({
  status: (draw: (s: Status) => void) => { draw({ ready: true, first: false, dayAt: '2026-12-17', moment: '' } as Status); return () => {}; },
  say: async (text: string, here: unknown, _: unknown, id: string) => { if (unread) throw new Error('NotRead'); reached.set(id, { text, here }); return { id, said: text, at: '', state: 'done', became: [], ...(drew ? { change: 'said' } : {}) } as Turn; },
  run: async () => ({ ok: true, change: 'ticked' }),
} as unknown as Engine));

/** The locking is real, and on a busy machine it takes longer than any time one could guess. So this waits until the drawer has begun nothing new for a moment. */
const settled = async () => { for (let was = -1; was !== begun || busy; ) { was = begun; await new Promise((r) => setTimeout(r, 15)); } };
const kept = async () => (await read<{ text: string }>(HERE))?.text ?? '';
/** The drawer's own key. Each test empties the drawer, and the page holds on to it. */
let theKey: CryptoKey | undefined;
const sentences = () => [...reached.values()].map((s) => s.text);
/** Each test begins with an empty bar, nothing sent and nobody listening. */
const afresh = async () => { write(''); Played.last?.end(); await settled(); theKey ??= drawer.get('key') as CryptoKey; drawer.clear(); reached.clear(); };

test('speaking keeps what stands in the bar, and the drawer holds both', async () => {
  await afresh();
  write('Call the plumber'); listen(() => {}); await settled();
  Played.last!.hear('on'); Played.last!.hear('on Saturday morning');
  assert.equal(draft.value, 'Call the plumber\non Saturday morning');
  await settled(); assert.equal(await kept(), draft.value);
});

test('typing while it listens stays, and what is heard later is not written over it', async () => {
  await afresh();
  listen(() => {}); await settled(); const ear = Played.last!;
  ear.hear('lunch with'); write('lunch with Asha');
  assert.equal(hearing.value, false); assert.equal(ear.stopped, true);
  ear.hear('lunch with a shark', true); ear.end();
  assert.equal(draft.value, 'lunch with Asha');
});

test('Enter while it listens waits for the last words, and sends them once', async () => {
  await afresh();
  listen(() => {}); await settled(); const ear = Played.last!;
  ear.hear('lunch with the team'); sendDraft(); sendDraft();
  await settled(); assert.deepEqual(sentences(), []); assert.equal(ear.stopped, true);
  ear.hear('lunch with the team, 400', true); ear.end(); await settled();
  assert.deepEqual(sentences(), ['lunch with the team, 400']);
  ear.hear('lunch with the team, 400', true);
  assert.equal(draft.value, ''); await settled(); assert.equal(await kept(), '');
});

test('a recogniser that never says it has stopped is waited for about a second', async () => {
  await afresh();
  listen(() => {}); await settled(); const ear = Played.last!;
  ear.hear('gym at seven'); sendDraft();
  await new Promise((r) => setTimeout(r, 1100));
  assert.deepEqual(sentences(), ['gym at seven']);
  ear.hear('gym at seven tomorrow', true); assert.equal(draft.value, '');
});

test('what was said on a note belongs to that note, also when the page is left while the last words come', async () => {
  await afresh(); go({ to: 'note', id: 'n1' });
  listen(() => {}); await settled(); Played.last!.hear('three tomatoes'); sendDraft(); go({ to: 'tasks' });
  Played.last!.end(); await settled();
  assert.deepEqual([...reached.values()], [{ text: 'three tomatoes', here: { to: 'note', id: 'n1' } }]);
});

test('an example goes under half a sentence, and three examples do not stack', async () => {
  await afresh();
  void add('What now?', true); void add('Plan my week.', true); assert.equal(draft.value, 'Plan my week.');
  write('Ring Amma'); void add('What now?', true); void add('Plan my week.', true);
  assert.equal(draft.value, 'Ring Amma\nPlan my week.');
  write('Ring Amma\nPlan my week, please.'); void add('What now?', true);
  assert.equal(draft.value, 'Ring Amma\nPlan my week, please.\nWhat now?');
});

test('shared words are never taken for an example', async () => {
  await afresh();
  await add('Flight AI 860, Goa', false); void add('What now?', true); void add('Plan my week.', true);
  assert.equal(draft.value, 'Flight AI 860, Goa\nPlan my week.');
  assert.ok((await kept()).startsWith('Flight AI 860, Goa'));
  await add('Hotel booked', false); assert.equal(draft.value, 'Flight AI 860, Goa\nHotel booked');
});

test('a button that sends a sentence of its own leaves the bar alone', async () => {
  await afresh();
  write('Ring Amma about'); send('Plan my week.'); await settled();
  assert.deepEqual(sentences(), ['Plan my week.']); assert.equal(draft.value, 'Ring Amma about'); assert.equal(await kept(), 'Ring Amma about');
});

test('what the last visit left comes back before what is typed meanwhile, and what was sent does not', async () => {
  await afresh(); await keep('draft', { text: 'Ring Amma', at: Date.now() });
  const back = resume(); write('and Asha'); await back; await settled();
  assert.equal(draft.value, 'Ring Amma\nand Asha'); assert.equal(await kept(), 'Ring Amma\nand Asha');
  await afresh(); await keep('draft', { text: 'Lunch 400', at: Date.now() }); await keep('sent:x', { id: 'x', text: 'Lunch 400', at: 1 });
  await resume(); await settled();
  assert.deepEqual([draft.value, sentences()], ['', ['Lunch 400']]);
});

test('what was left half-written comes back however long ago, and that of several windows stands one under the other, the newest last', async () => {
  await afresh(); const day = 864e5;
  await keep('draft@one', { text: 'Ask Amma', at: Date.now() - day }); await keep('draft@two', { text: 'Ring the plumber', at: Date.now() - 30 * day });
  await resume(); await settled();
  assert.equal(draft.value, 'Ring the plumber\nAsk Amma'); assert.equal(await kept(), draft.value);
  assert.deepEqual([...drawer.keys()].filter((k) => k.startsWith('draft')), [HERE], 'and each has left its old place');
});

test('half a sentence on its way from a closed window stands in one place after every single write, also when somebody types meanwhile', async () => {
  for (const typed of [undefined, 'and Asha']) for (const steps of [0, 1, 2, 3, 5, 8]) {
    await afresh(); await keep('draft@one', { text: 'Ring Amma', at: 1 }); found.length = 0;
    if (typed) write(typed);
    const back = resume(); for (let i = 0; i < steps; i++) await new Promise((r) => setImmediate(r)); if (typed) write(`${draft.value}!`);
    await back; await settled(); assert.ok(found.length > 0);
    for (const now of found) {
      const texts = await Promise.all([...now.keys()].filter((k) => k.startsWith('draft')).map(async (k) => { const b = now.get(k) as { iv: BufferSource; data: BufferSource }; return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.iv }, theKey!, b.data))).text as string; }));
      assert.equal(texts.join('\n').split('Ring Amma').length - 1, 1, `${typed ?? 'nobody typed'}, ${steps}: ${JSON.stringify(texts)}`);
    }
  }
});

test('a sentence that nobody could read comes back into the bar, and lies in one place after every single write', async () => {
  for (const begun of ['', 'and Asha']) {
    await afresh(); await settled(); found.length = 0; unread = true;
    const told: string[][] = [];
    const stop = answers.subscribe((all) => { if ([...all.values()].some((t) => t.said === 'Ring Amma' && t.state === 'kept')) told.push([...drawer.keys()]); }); answers.value = new Map(); told.length = 0;
    try { write('Ring Amma'); sendDraft(); if (begun) write(begun); await settled(); } finally { unread = false; stop(); }
    assert.ok(told[0]?.includes(HERE) && !told[0].some((k) => k.startsWith('sent:')), `when the page says so, it is so: ${told}`);
    assert.equal(draft.value, begun ? `Ring Amma\n${begun}` : 'Ring Amma'); assert.equal(await kept(), draft.value); assert.deepEqual([...drawer.keys()].filter((k) => k.startsWith('sent:')), [], 'so it is not sent again at the next start');
    const open = async (b: unknown) => { const { iv, data } = b as { iv: BufferSource; data: BufferSource }; return (JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, theKey!, data))) as { text: string }).text; };
    let sentOnce = false;
    for (const now of found) {
      const sent = [...now.keys()].filter((k) => k.startsWith('sent:')), bar = now.has(HERE) ? await open(now.get(HERE)) : ''; sentOnce ||= sent.length > 0;
      // While it is being put away it may stand in the bar as well: the start compares the two. Once it has come back it stands there alone.
      assert.ok(sent.length || bar.includes('Ring Amma'), 'never nowhere'); if (begun && bar.includes(begun) && bar.includes('Ring Amma')) assert.equal(sent.length, 0, 'never twice');
    }
    assert.ok(sentOnce);
  }
});

test('what is typed after a send waits until the sentence is put away: closed in between, neither is lost (#85)', async () => {
  for (const wait of [false, true]) {   // `wait`: the bar has nothing under way when it is sent
    await afresh(); write('Ring Amma'); if (wait) await settled(); found.length = 0; slowly = (text) => text.includes('"here"') || /"id"/.test(text);
    try { sendDraft(); write('and'); write('and Asha'); await settled(); } finally { slowly = undefined; }
    const open = async (b: unknown) => { const { iv, data } = b as { iv: BufferSource; data: BufferSource }; return (JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, theKey!, data))) as { text: string }).text; };
    let sentOnce = false; for (const [n, now] of found.entries()) {
      const sent = [...now.keys()].some((k) => k.startsWith('sent:')), bar = now.has(HERE) ? await open(now.get(HERE)) : ''; sentOnce ||= sent;
      assert.ok(sentOnce || bar === 'Ring Amma', `write ${n + 1} of ${found.length}: ${[...now.keys()]}, and the bar holds "${bar}"`);
    }
    assert.ok(sentOnce); assert.equal(await kept(), 'and Asha'); assert.deepEqual(sentences(), ['Ring Amma']);
  }
});

test('an older value that is just being locked does not empty the place of words that came after it', async () => {
  for (let turns = 0; turns < 12; turns++) {
    await afresh(); await keep('from', 'the half'); found.length = 0;
    const first = keep('to', 'older'); for (let i = 0; i < turns; i++) await Promise.resolve();
    await Promise.all([first, keep('to', 'older and the half', 'from')]); await settled();
    assert.equal(await read('to'), 'older and the half'); assert.ok(!drawer.has('from'));
    // The first write that no longer has the old place has to hold the words.
    const now = found.find((f) => !f.has('from'))!, b = now.get('to') as { iv: BufferSource; data: BufferSource };
    assert.match(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.iv }, theKey!, b.data)), /the half/, `${turns}`);
  }
});

test('what is typed while several come back stays whole, also where it begins like one of them', async () => {
  for (const typed of ['Ask Ammachi', 'x', 'Ring the plumber now']) {
    await afresh(); await keep('draft@one', { text: 'Ring the plumber', at: 1 }); await keep('draft@two', { text: 'Ask Amma', at: 2 });
    const back = resume(); write(typed); await back; await settled();
    assert.deepEqual(draft.value.split('\n').sort(), ['Ask Amma', 'Ring the plumber', typed].sort());
  }
});

test('Ctrl+Z means what was done last, not what was answered last or drawn last', async () => {
  const lunch = act(), tick = act(); tick('tick'); lunch('lunch'); assert.equal(lastChange.value, 'tick');
  act()('note'); assert.equal(lastChange.value, 'note');
  await afresh(); drew = true; send('Lunch 400'); await settled(); assert.equal(lastChange.value, 'said'); await run({ do: 'tick', id: 'a', done: true }); assert.equal(lastChange.value, 'ticked');
  await run({ do: 'undo', change: 'ticked' }); assert.equal(lastChange.value, undefined); drew = false;
});

type Step = 'type' | 'hear' | 'stop' | 'end' | 'late' | 'share' | 'example' | 'other' | 'enter' | 'button' | 'rest' | 'leave';
const STEPS: Step[] = ['type', 'type', 'type', 'hear', 'hear', 'hear', 'stop', 'end', 'late', 'share', 'example', 'other', 'enter', 'button', 'rest', 'leave'];
test('in any order, no word is gone that was not sent, and nothing is sent twice', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.constantFrom(...STEPS), { maxLength: 40 }), async (steps) => {
    await afresh();
    const words = new Set<string>(); let n = 0, ear: Played | undefined, heard = '';
    const word = () => { const w = `w${++n}.`; words.add(w); return w; };
    for (const s of steps) {
      if (s === 'type') write(`${draft.value}${draft.value ? ' ' : ''}${word()}`);
      if (s === 'hear') {
        if (!hearing.value) { heard = ''; listen(() => {}); await settled(); ear = Played.last; }
        if (!ear!.stopped) { heard = `${heard} ${word()}`.trim(); ear!.hear(heard); }
      }
      if (s === 'stop') stop();
      if (s === 'end' && ear) { ear.end(); ear = undefined; }
      if (s === 'late') Played.last?.hear(`${heard} late`, true);
      if (s === 'share') void add(word(), false);
      if (s === 'example') void add('An example.', true);
      if (s === 'other') void add('Another one.', true);
      if (s === 'enter') sendDraft();
      if (s === 'button') send('Plan my week.');
      if (s === 'rest') await settled();
      if (s === 'leave') go({ to: ++n % 2 ? 'tasks' : 'notes' });
    }
    Played.last?.end(); await settled();
    const sent = sentences(), all = [...sent, draft.value].join('\n');
    for (const w of words) assert.equal(all.split(w).length - 1, 1, `${w} once in ${JSON.stringify({ sent, bar: draft.value })}`);
    assert.equal(await kept(), draft.value);
    assert.deepEqual([...drawer.keys()].filter((k) => k.startsWith('sent:')), []);
  }), { numRuns: 60 });
});
