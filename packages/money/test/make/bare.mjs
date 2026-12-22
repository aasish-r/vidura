// Runs the mail reader with nothing but the language: no page, no timers, no TextDecoder, no network. That is what Android's background engine has.
// Started by mail.test.ts in a process of its own, because loading modules by hand needs a flag.
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';

const src = new URL('../../src/', import.meta.url), core = new URL('../../../core/src/index.ts', import.meta.url), context = vm.createContext({}), seen = new Map();
const load = (url) => { if (!seen.has(url.href)) seen.set(url.href, new vm.SourceTextModule(stripTypeScriptTypes(readFileSync(url, 'utf8')), { context, identifier: url.href })); return seen.get(url.href); };
const start = async (name) => { const m = load(new URL(name, src)); await m.link((spec, from) => load(spec === '@vidura/core' ? core : new URL(spec, from.identifier))); await m.evaluate(); return m.namespace; };
const { fromGmail, readMail } = await start('mail.ts'), { IN } = await start('packs/index.ts');
process.stdout.write(JSON.stringify({ got: readMail(fromGmail(JSON.parse(process.argv[2])), IN, { on: true }), has: vm.runInContext('[typeof TextDecoder, typeof setTimeout, typeof fetch, typeof atob]', context) }));
