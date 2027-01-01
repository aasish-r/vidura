// Which source files weigh what in the first day, here and in another checkout: node apps/web/tools/weighs.mjs <folder of the other checkout>
// For the moment when size.ts says "OVER ITS LIMIT". Letters before they are pressed together, so they show where to look and are not the size itself.
import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const here = path.resolve(import.meta.dirname, '../../..'), NEEDS = /(?:from|import)\s*["'`]\.\/([\w.-]+\.js)["'`]/g, ASKS = /import\s*\(\s*["'`]\.\/([\w.-]+\.js)["'`]/g;
async function weigh(tree) {
  const web = path.join(tree, 'apps/web'), out = path.join(tmpdir(), `weighs-${process.pid}`), of = {}; process.chdir(web);
  const base = (await import(pathToFileURL(path.join(web, 'vite.config.ts')).href)).default, conf = typeof base === 'function' ? await base({ command: 'build', mode: 'production' }) : base;
  const look = () => ({ name: 'weighs', generateBundle(_, all) { for (const c of Object.values(all)) if (c.type === 'chunk') of[path.basename(c.fileName)] = Object.entries(c.modules).map(([id, m]) => [id.replace(`${tree}/`, '').replace(`${here}/`, ''), m.code?.length ?? 0]); } });
  await build({ ...conf, configFile: false, root: web, logLevel: 'error', plugins: [...conf.plugins ?? [], look()], worker: { ...conf.worker, plugins: () => [...conf.worker?.plugins?.() ?? [], look()] }, build: { ...conf.build, outDir: out, emptyOutDir: true } });
  // The same walk as in size.ts: what the engine needs, and what it asks for without a row of its own there.
  const own = [...readFileSync(path.join(web, 'tools/size.ts'), 'utf8').matchAll(/is: \/(.*?)\/, about/g)].map((x) => new RegExp(x[1])), assets = path.join(out, 'assets'), size = (f) => statSync(path.join(assets, f)).size, all = new Set();
  const walk = (f) => { if (all.has(f)) return; all.add(f); const s = readFileSync(path.join(assets, f), 'utf8'); for (const m of s.matchAll(NEEDS)) walk(m[1]); for (const m of s.matchAll(ASKS)) if (!own.some((r) => r.test(m[1]))) walk(m[1]); };
  walk(readdirSync(assets).filter((f) => /^worker-.*\.js$/.test(f)).sort((a, b) => size(b) - size(a))[0]);
  const total = [...all].reduce((n, f) => n + size(f), 0), by = new Map(); for (const f of all) for (const [id, n] of of[f] ?? []) by.set(id, (by.get(id) ?? 0) + n); rmSync(out, { recursive: true, force: true }); return { total, by };
}
const other = process.argv[2]; if (!other) { console.error('Which other checkout? node apps/web/tools/weighs.mjs <folder>'); process.exit(1); }
const was = await weigh(path.resolve(other)), is = await weigh(here); console.log(`the first day: ${was.total} bytes there, ${is.total} here`);
for (const [id, d] of [...new Set([...was.by.keys(), ...is.by.keys()])].map((k) => [k, (is.by.get(k) ?? 0) - (was.by.get(k) ?? 0)]).filter(([, d]) => d).sort((a, b) => b[1] - a[1])) console.log(`${String(d).padStart(7)}  ${id}`);
