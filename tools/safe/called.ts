// What is built for the app and called by no part of it, only by tests or by nobody: `node tools/safe/called.ts`, in `npm run lines`.
// The way to the bucket for files was such a thing for three days: built, tested, green, and no app ever called it.
// It looks at what is exported by name, functions, classes and values, and at the open methods of exported classes. What is known stands in `not-called.txt` beside it, each with its reason.
// It goes by names, so nothing said here is no proof: walk the way in the app as well. It does not see
//   - a method that shares its name with anything else that is used, or a parameter of the same name in the same file;
//   - what is called only by something that nobody calls: the outermost one is named, the rest shows when that is gone. Two that call only each other are not seen at all;
//   - a call by a message or a text ({ k: 'file' }), the methods of a plain object, and what is exported as the default.
import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseSync } from 'vite';

type Node = { type: string; start: number; end: number; [k: string]: unknown };
type Built = { file: string; name: string; member: boolean };
type Use = { name: string; at: number };
const isNode = (x: unknown): x is Node => typeof x === 'object' && x !== null && typeof (x as Node).type === 'string';
const nameOf = (x: unknown): string => (isNode(x) ? (x.type === 'Literal' ? String(x.value) : typeof x.name === 'string' ? x.name : '') : '');
const FUNCTION = /^(ArrowFunction|Function)Expression$/;

/** What one file offers, and what it uses. A name in a comment, an import or a re-export is no use. */
function look(file: string, source: string) {
  const { program, errors } = parseSync(file, source); if (errors.length) throw new Error(`${file} cannot be read: ${errors[0].message}`);
  const built: (Built & { from: number; to: number })[] = [], here: Use[] = [], members: Use[] = [], brought: { name: string; local: string; of: string }[] = [], classes = new Map<string, Node>(), listed: { local: string; name: string }[] = [], values = new Map<string, Node>(), whole = new Set<string>(), passed = new Set<string>(), renamed: [string, string][] = [], handed: { to: string; name: string; of: string }[] = [];
  const offer = (name: string, of: Node, member = false) => { if (name) built.push({ file, name, member, from: of.start, to: of.end }); };
  const methods = (c: Node, of: string) => { for (const m of (c.body as { body: Node[] }).body) if (/^(MethodDefinition|PropertyDefinition)$/.test(m.type) && m.kind !== 'constructor' && !m.computed && !/private|protected/.test(String(m.accessibility)) && isNode(m.key) && m.key.type !== 'PrivateIdentifier' && (m.type === 'MethodDefinition' || (isNode(m.value) && FUNCTION.test(m.value.type)))) offer(`${of}.${nameOf(m.key)}`, m, true); };
  for (const s of program.body as unknown as Node[]) {
    const d = s.type === 'ExportNamedDeclaration' && isNode(s.declaration) ? s.declaration : s, out = d !== s, each = d.type === 'VariableDeclaration' ? (d.declarations as Node[]) : /^(Function|Class)Declaration$/.test(d.type) ? [d] : [];
    for (const v of each) { const name = nameOf(v.id); if (name) values.set(name, v); if (d.type === 'ClassDeclaration') classes.set(name, v); if (out && name) { offer(name, v); if (d.type === 'ClassDeclaration') methods(v, name); } }
    if (s.type === 'ExportNamedDeclaration' && !s.source && s.exportKind !== 'type') for (const x of s.specifiers as Node[]) if (x.exportKind !== 'type') listed.push({ local: nameOf(x.local), name: nameOf(x.exported) });
  }
  const walk = (x: unknown): void => {
    if (Array.isArray(x)) { for (const y of x) walk(y); return; } if (!isNode(x)) return;
    if (/^TS(Type(Annotation|Alias|Parameter|Reference|Literal)|Interface)/.test(x.type)) { for (const m of source.slice(x.start, x.end).matchAll(/\btypeof (\w+)/g)) here.push({ name: m[1], at: x.start }); return; }
    if (/^Export(Named|All)Declaration$/.test(x.type)) { if (isNode(x.source)) { passed.add(nameOf(x.source)); for (const y of (x.specifiers ?? []) as Node[]) if (nameOf(y.local) !== nameOf(y.exported)) renamed.push([nameOf(y.exported), nameOf(y.local)]); } if (isNode(x.source) && isNode(x.exported)) whole.add(nameOf(x.source)); walk(x.declaration); return; }
    if (x.type === 'ImportDeclaration') { for (const s of x.specifiers as Node[]) if (s.type === 'ImportSpecifier') brought.push({ name: nameOf(s.imported), local: nameOf(s.local), of: nameOf(x.source) }); else if (s.type === 'ImportNamespaceSpecifier') whole.add(nameOf(x.source)); return; }
    if (x.type === 'ImportExpression') whole.add(nameOf(x.source));
    if (x.type === 'Identifier' || x.type === 'JSXIdentifier') { here.push({ name: String(x.name), at: x.start }); return; }
    if (/^(JSX)?MemberExpression$/.test(x.type)) { walk(x.object); if (x.computed) { if (isNode(x.property) && x.property.type === 'Literal') members.push({ name: String(x.property.value), at: x.start }); walk(x.property); } else members.push({ name: nameOf(x.property), at: x.start }); return; }
    if (x.type === 'ObjectPattern') { for (const p of x.properties as Node[]) if (p.type === 'Property') { members.push({ name: nameOf(p.key), at: p.start }); walk(p.value); } else walk(p); return; }
    if (x.type === 'Property' || x.type === 'MethodDefinition' || x.type === 'PropertyDefinition') { if (x.computed) walk(x.key); walk(x.value); return; }
    if (x.type === 'TSDeclareFunction') return;                // one of several signatures of a function: it says how to call it, and is no call
    if (/^(Function|Class)(Declaration|Expression)$/.test(x.type)) { for (const [k, v] of Object.entries(x)) if (k !== 'id') walk(v); return; }
    if (x.type === 'VariableDeclarator') { if (isNode(x.id) && x.id.type !== 'Identifier') walk(x.id); walk(x.init); return; }
    for (const [k, v] of Object.entries(x)) if (k !== 'type') walk(v);
  };
  walk(program.body);
  for (const { local, name } of listed) { const v = values.get(local), b = brought.find((x) => x.local === local); if (b) handed.push({ to: name, name: b.name, of: b.of }); if (v) { offer(name, v); const c = classes.get(local); if (c) methods(c, name); } }
  return { built, here, members, brought, whole, passed, renamed, handed };
}

/** Methods that the browser, Preact, Cloudflare or JSON calls by itself. */
const BY_ITSELF = new Set(['render', 'componentDidCatch', 'componentDidUpdate', 'componentDidMount', 'componentWillUnmount', 'fetch', 'alarm', 'webSocketMessage', 'webSocketClose', 'webSocketError', 'onRequest', 'toJSON']);
/** What no file of the app calls. `app` is the code people run, `beside` what builds it and puts it online: that may call too, but what it offers is not asked about. `at` says which file an import means. */
export function uncalled(app: Map<string, string>, beside = new Map<string, string>(), at = (from: string, to: string): string[] => [path.posix.join(path.posix.dirname(from), to)]): Built[] {
  const files = new Map([...app, ...beside].map(([f, s]) => [f, look(f, s)])), members = new Map<string, (Use & { file: string })[]>(), brought = new Set<string>(), whole = new Set<string>();
  /** A file and everything it passes along from others. */
  const along = new Map<string, Set<string>>(), all = (f: string): Set<string> => { const had = along.get(f); if (had) return had; const s = new Set([f]); along.set(f, s); for (const g of s) for (const x of files.get(g)?.passed ?? []) for (const h of at(g, x)) s.add(h); return s; };       // a Set grows while it is walked
  /** A name is taken out of these files. Where one of them only hands it on, under this name or another, it is taken out of the next. */
  const bring = (from: Iterable<string>, name: string): void => { for (const g of from) { const key = `${g} ${name}`; if (brought.has(key)) continue; brought.add(key); for (const [to, it] of files.get(g)?.renamed ?? []) if (to === name) bring(all(g), it); for (const h of files.get(g)?.handed ?? []) if (h.to === name) for (const y of at(g, h.of)) bring(all(y), h.name); } };
  for (const [f, { here, members: m, brought: b, whole: w }] of files) {
    for (const x of m) members.set(x.name, [...(members.get(x.name) ?? []), { ...x, file: f }]); for (const x of w) for (const y of at(f, x)) for (const g of all(y)) whole.add(g); const names = new Set(here.map((h) => h.name));
    for (const x of b) if (names.has(x.local)) for (const y of at(f, x.of)) bring(all(y), x.name);
  }
  for (const g of whole) for (const h of files.get(g)?.handed ?? []) for (const y of at(g, h.of)) bring(all(y), h.name);
  return [...app.keys()].flatMap((f) => { const { built, here } = files.get(f)!; return built.filter((b) => { const own = b.member ? b.name.slice(b.name.indexOf('.') + 1) : b.name; return !BY_ITSELF.has(own) && !((b.member || whole.has(f)) && (members.get(own) ?? []).some((u) => u.file !== f || u.at < b.from || u.at > b.to)) && (b.member || (!here.some((h) => h.name === b.name && (h.at < b.from || h.at > b.to)) && !brought.has(`${f} ${b.name}`))); }).map(({ file, name, member }) => ({ file, name, member })); });
}

/** The list of what is known: `path name: reason`. */
export function faults(found: Built[], list: string): string[] {
  const known = new Map<string, string>(), out: string[] = [];
  for (const l of list.split('\n')) { if (!l.trim() || l.startsWith('#')) continue; const m = /^(\S+ \S+): (\S.{9,})$/.exec(l.trimEnd()); if (!m) out.push(`not-called.txt: "${l.slice(0, 80)}" is not "path name: reason"`); else if (known.has(m[1])) out.push(`not-called.txt: ${m[1]} stands there twice`); else known.set(m[1], m[2]); }
  const now = new Set(found.map((b) => `${b.file} ${b.name}`));
  for (const k of now) if (!known.has(k)) out.push(`${k}: no part of the app calls it. Connect it, take it out, or write it with its reason into tools/safe/not-called.txt`);
  for (const k of known.keys()) if (!now.has(k)) out.push(`not-called.txt: ${k} is called now, or gone. Take the line out`);
  return out;
}

const APP = ['packages/*/src/**/*.{ts,tsx}', 'apps/web/src/**/*.{ts,tsx}', 'apps/front/*.ts', 'apps/front/functions/**/*.ts', 'workers/*/src/**/*.ts'], BESIDE = ['workers/*.ts', 'apps/android/build.ts', 'apps/web/vite.config.ts', 'apps/web/tools/*.{ts,mjs}', 'packages/{assistant,money}/tools/*.{ts,mjs}'];
/** They lie beside the app's code, and only tests open them: a server in memory, and the page on which all parts are drawn for the pictures. */
const FOR_TESTS = ['packages/sync/src/memory.ts', 'apps/web/src/parts-page.tsx'];
export function every(root: string): { n: number; found: Built[]; bad: string[] } {
  const read = (all: string[]) => new Map(globSync(all, { cwd: root }).filter((f) => !f.endsWith('.d.ts') && !FOR_TESTS.includes(f)).sort().map((f) => [f, readFileSync(path.join(root, f), 'utf8')])), app = read(APP), list = path.join(root, 'tools/safe/not-called.txt');
  // What `@vidura/core` and `#further` stand for, as the packages say it. A name with several files, one for tests and one for people, means all of them.
  const names = new Map<string, string[]>(), leaves = (x: unknown): string[] => (typeof x === 'string' ? [x] : Object.values(x as object).flatMap(leaves));
  for (const f of globSync(['packages/*/package.json', 'workers/*/package.json'], { cwd: root })) { const { name, exports = {}, imports = {} } = JSON.parse(readFileSync(path.join(root, f), 'utf8')) as { name: string; exports?: object; imports?: object }, dir = path.posix.dirname(f); for (const [k, v] of Object.entries(exports)) names.set(path.posix.join(name, k), leaves(v).map((x) => path.posix.join(dir, x))); for (const [k, v] of Object.entries(imports)) names.set(`${dir} ${k}`, leaves(v).map((x) => path.posix.join(dir, x))); }
  const found = uncalled(app, read(BESIDE), (from, to) => names.get(to) ?? names.get(`${from.split('/').slice(0, 2).join('/')} ${to}`) ?? [path.posix.join(path.posix.dirname(from), to)]); return { n: app.size, found, bad: faults(found, existsSync(list) ? readFileSync(list, 'utf8') : '') };
}
if (import.meta.main) { const { n, found, bad } = every(path.resolve(import.meta.dirname, '../..')); console.log(bad.length ? bad.join('\n') : `In ${n} files nothing is without a caller but the ${found.length} that are known`); process.exit(bad.length ? 1 : 0); }
