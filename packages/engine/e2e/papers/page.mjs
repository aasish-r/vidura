// The page as the app is: it starts the engine's worker through its policy, and hands a file over. The engine starts a thread of its own for the paper.
import { openEngine } from '@vidura/engine/client';
import records from '@vidura/engine/worker?worker&url';
import papers from '@vidura/money/pdf-thread?worker&url';

const rules = { createScriptURL: (url) => new URL(url, location.href).href }, policy = globalThis.trustedTypes?.createPolicy('vidura', rules) ?? rules;
const e = openEngine(() => new Worker(policy.createScriptURL(records), { type: 'module' }), { locale: 'en-IN', zone: 'Asia/Kolkata', papers });
e.status((s) => { window.now = s; });
window.hand = async (name) => e.run({ do: 'file', name, type: 'application/pdf', bytes: new Uint8Array(await (await fetch(`/${name}`)).arrayBuffer()) });
window.pick = (d, option) => e.run({ do: 'paper', paper: d.asks.paper, key: d.asks.key, option });
window.money = async () => { const id = (await e.once('find', { words: 'Bank account' })).groups.flatMap((g) => g.rows).find((r) => r.name === 'Bank account')?.id; return id && e.once('line', { id }); };
// As the phone does it when a file is shared from another app. The answer is that it is kept; it is read afterwards.
window.share = async (name) => { const bytes = new Uint8Array(await (await fetch(`/${name}`)).arrayBuffer()); await e.take([{ id: name, v: 1, source: 'share', kind: 'file', at: Date.now(), zone: 'Asia/Kolkata', body: { name, type: 'application/pdf', size: bytes.length } }], async () => bytes); };
window.asks = async () => (await e.once('bell', {})).questions.filter((q) => q.asks).map((q) => `${q.title}: ${q.asks.text}`);
