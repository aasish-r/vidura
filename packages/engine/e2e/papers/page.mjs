// The page as the app is: it starts the engine's worker through its policy, and hands a file over. The engine starts a thread of its own for the paper.
import { openEngine } from '@vidura/engine/client';
import records from '@vidura/engine/worker?worker&url';
import papers from '@vidura/money/pdf-thread?worker&url';

const rules = { createScriptURL: (url) => new URL(url, location.href).href }, policy = globalThis.trustedTypes?.createPolicy('vidura', rules) ?? rules;
const e = openEngine(() => new Worker(policy.createScriptURL(records), { type: 'module' }), { locale: 'en-IN', zone: 'Asia/Kolkata', papers });
e.status((s) => { window.now = s; });
window.hand = async (name) => e.run({ do: 'file', name, type: 'application/pdf', bytes: new Uint8Array(await (await fetch(`/${name}`)).arrayBuffer()) });
window.pick = (d, option) => e.run({ do: 'paper', paper: d.asks.paper, key: d.asks.key, option });
window.money = () => e.once('haveOwe', {});
