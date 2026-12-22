import { posted } from '/packages/engine/src/post.ts';
onmessage = async ({ data: [url, ms] }) => { const signal = ms ? AbortSignal.timeout(ms) : AbortSignal.abort(); postMessage(await posted(url, { said: 'zephyr' }, signal).then((x) => JSON.stringify(x), (e) => e.name)); };
