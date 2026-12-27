// The same sentences under two versions: what is said, asked, filed and rung differently afterwards. Proposal 071. Nothing is written into either folder.
//   node evals/hunt/same-sentences.mts <folder before> <folder after> [every nth sentence, 6] [a file with sentences of your own, one to a line]
// Each folder is a checkout with `npm ci --ignore-scripts` done. Without a model: it says nothing about what a model reads.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { borrowed } from '../../tools/safe/borrowed.ts';

const at = (s: string) => Date.parse(`${s}:00+05:30`), clock = (ms: number) => new Date(ms + 19_800_000).toISOString().slice(5, 16);
/** Fixed bytes, so that both versions roll the same ids. */
const bytes = (seed: number) => { let x = seed; return (n: number) => { const b = new Uint8Array(n); for (let i = 0; i < n; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; b[i] = x & 255; } return b; }; };
const LIFE = ['Take Metformin every day at 8 pm', 'Give Amma Telma every day at 9 am', 'Dentist on Friday at 5 pm', 'Remind me to call Kiran at 6 pm', 'Lunch 400'];

async function play(folder: string, file: string, to: string, part: number, of: number): Promise<void> {
  const { createEngine } = await import(`${folder}/packages/engine/src/host.ts`);
  const make = (now: () => number, seed: number) => createEngine({ rules: true, clock: now, random: bytes(seed), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) });
  let start = at('2026-12-23T14:00'); const first = make(() => start, 7);
  await first.run({ do: 'ringing', ring: 'yes' }); await first.run({ do: 'connect', source: 'model', on: false }); for (const s of LIFE) { start += 60_000; await first.say(s); } await first.idle();
  const life = first.store.snapshot(), out: Record<string, Record<string, string[]>> = {};
  for (const text of (JSON.parse(fs.readFileSync(file, 'utf8')) as string[]).filter((_, i) => i % of === part)) {
    let now = start; const e = make(() => now, 99);
    try {
      e.store.join(life); e.tick(); await e.run({ do: 'ringing', ring: 'yes' }); await e.idle(); const was = new Map([...e.store.haps()].map((r) => [r.id, JSON.stringify(r)]));
      now += 60_000; const t = await e.say(text); await e.idle();
      const agenda: any = await new Promise((y) => { const stop = e.agenda((a: unknown) => queueMicrotask(() => { stop(); y(a); })); });
      out[text] = {
        says: [t.care ? 'the care page' : '', t.line ?? ''].filter(Boolean), asks: t.question ? [`${t.question.text} [${t.question.options.map((o: any) => o.label).join(' / ')}]`] : [],
        rings: agenda.entries.filter((x: any) => x.at < now + 3 * 86_400_000).map((x: any) => `${clock(x.at)} ${x.title} [${(x.buttons ?? []).map((b: any) => b.label).join(' / ')}]`).sort(),
        files: [...[...e.store.haps()].filter((h: any) => h.act !== 'said' && was.get(h.id) !== JSON.stringify(h)).map((h: any) => `${h.act} ${h.state} ${h.when.start ?? h.when.day} ${h.text ?? ''} ${(h.effects ?? []).map((x: any) => `${x.n ?? ''} ${x.unit ?? ''}`)}`), ...['task', 'rhythm', 'known', 'place', 'target', 'person'].flatMap((r) => [...e.store.things(r)].map((x: any) => `${r} ${x.name} ${x.state ?? ''} ${x.rule?.at ?? ''}`))].map((s) => s.trim()).sort(),
      };
    } catch (x) { out[text] = { fails: [String(x).slice(0, 200)] }; }
    e.stop();
  }
  fs.writeFileSync(`${to}.${part}`, JSON.stringify(out));
}

if (process.argv[2] === '--play') await play(process.argv[3], process.argv[4], process.argv[5], +process.argv[6], +process.argv[7]).then(() => process.exit(0));
else {
  const [before, after] = process.argv.slice(2, 4).map((f) => path.resolve(f)), nth = +(process.argv[4] ?? 6), own = process.argv[5] ? fs.readFileSync(process.argv[5], 'utf8').split('\n').filter(Boolean) : [], all = new Set<string>();
  for (const f of [before, after]) { const from = borrowed(f); if (from) { console.log(`${f} has no packages of its own, they lie ${from === 'nowhere' ? from : `in ${from}`}. Both sides could be one version. In that folder: npm ci --ignore-scripts`); process.exit(2); } }
  const walk = (d: string): void => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/recorded|trials|readers/.test(f.name)) walk(p); } else if (f.name.endsWith('.jsonl')) for (const l of fs.readFileSync(p, 'utf8').split('\n')) { try { const o = JSON.parse(l), t = o.text ?? o.said; if (typeof t === 'string' && t.length < 300) all.add(t); } catch { /* no row */ } } } };
  walk(path.join(after, 'evals')); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'same-')), file = path.join(dir, 'texts'); fs.writeFileSync(file, JSON.stringify([...own, ...[...all].filter((_, i) => i % nth === 0)]));
  const parts = Math.max(1, os.availableParallelism() >> 1), run = (f: string, i: number, k: number) => new Promise<void>((y, n) => { spawn(process.execPath, [import.meta.filename, '--play', f, file, `${file}.${i}`, `${k}`, `${parts}`], { stdio: ['ignore', 'ignore', 'inherit'] }).on('exit', (c) => (c ? n(new Error(`${f} ended with ${c}`)) : y())); });
  await Promise.all([before, after].flatMap((f, i) => Array.from({ length: parts }, (_, k) => run(f, i, k))));
  const read = (i: number) => Object.assign({}, ...Array.from({ length: parts }, (_, k) => JSON.parse(fs.readFileSync(`${file}.${i}.${k}`, 'utf8')))) as Record<string, Record<string, string[]>>, a = read(0), b = read(1); let differ = 0;
  for (const t of Object.keys(a)) {
    const kinds = [...new Set([...Object.keys(a[t]), ...Object.keys(b[t])])].filter((k) => JSON.stringify(a[t][k]) !== JSON.stringify(b[t][k])); if (!kinds.length) continue; differ++; console.log(`\n${own.includes(t) ? 'own ' : ''}"${t}"`);
    for (const k of kinds) { const x = a[t][k] ?? [], y = b[t][k] ?? []; for (const s of x) if (!y.includes(s)) console.log(`  ${k.padEnd(5)} - ${s}`); for (const s of y) if (!x.includes(s)) console.log(`  ${k.padEnd(5)} + ${s}`); }
  }
  console.log(`\n${Object.keys(a).length} sentences, ${differ} answered differently.`); fs.rmSync(dir, { recursive: true });
}
