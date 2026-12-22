// The page does what the app does: it starts one worker through its policy and never touches the paper itself.
import reader from './reader.mjs?worker&url';

const rules = { createScriptURL: (url) => new URL(url, location.href).href }, policy = globalThis.trustedTypes?.createPolicy('vidura', rules) ?? rules;
const w = new Worker(policy.createScriptURL(reader), { type: 'module' });
w.onmessage = (m) => { window.told = m.data; };
w.onerror = (e) => { window.told = { fault: e.message || 'the worker did not load' }; };
