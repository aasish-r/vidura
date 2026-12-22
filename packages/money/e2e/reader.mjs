// Stands where the engine stands: in a worker, which starts a second one for each file.
import { packs, pdfThread, readPaper } from '@vidura/money';
import address from '@vidura/money/pdf-thread?worker&url';

const secrets = async () => ({ born: ['1991-03-07'], name: ['Meera Sample'], card: ['4321'] });
async function read(name, limits) {
  const got = await fetch(`/${name}`); if (!got.ok) throw new Error(`no ${name}`);
  const bytes = new Uint8Array(await got.arrayBuffer()), thread = pdfThread(address), from = performance.now(); let ended = false;
  const p = await readPaper(bytes, { pack: packs.IN, today: '2026-12-17', secrets, limits, thread: { port: thread.port, stop() { ended = true; thread.stop(); } } }); thread.stop();
  return { ms: Math.round(performance.now() - from), ended, ok: p.ok, why: p.why, damaged: !!p.damaged, lines: p.ok ? p.statements[0].lines.length : 0, closing: p.ok ? p.statements[0].closing : null, payees: p.ok ? p.statements[0].lines.map((l) => l.payee) : [] };
}
const out = {};
try { for (const name of ['plain', 'damaged', 'rc4', 'aes128', 'aes256', 'locked', 'card']) out[name] = await read(`${name}.pdf`); out.bomb = await read('bomb.pdf', { ms: 1500 }); } catch (e) { out.fault = String(e); }
postMessage(out);
