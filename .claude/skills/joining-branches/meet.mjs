#!/usr/bin/env node
// meet.mjs plan <base> <branch> [more branches]   who clashes with the base and with each other, at which commits, and an order. Changes nothing.
// meet.mjs look <merge commit>                    what git joined without asking and may be wrong: entries that stand twice, texts that point at nothing. Changes nothing.
// meet.mjs look <commit> <commit>                 the same for a merge that is not made yet, when the two do not clash
import { execFileSync, spawnSync } from 'node:child_process';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
const stop = (s) => { console.error(s); process.exit(2); };
const id = (n) => { try { return git('rev-parse', '--verify', '--quiet', '--end-of-options', `${n}^{commit}`); } catch { return stop(`There is no commit "${n}"`); } };
const short = (c) => c.slice(0, 9);
const merge = (a, b) => {
  const r = spawnSync('git', ['merge-tree', '--write-tree', '--name-only', '--no-messages', a, b], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0 && r.status !== 1) stop(r.stderr || 'git merge-tree failed (it needs git 2.38 or newer)');
  const [tree, ...files] = r.stdout.trim().split('\n'); return { tree, files: files.filter(Boolean) };
};
const inside = (a, b) => spawnSync('git', ['merge-base', '--is-ancestor', a, b]).status === 0;
const [what, ...args] = process.argv.slice(2);

if (what === 'plan' && args.length > 1) {
  const base = id(args[0]), all = args.slice(1).map((n) => ({ n, c: id(n) }));
  console.log(`Base ${args[0]} ${short(base)}. Join these commits, not the names: a name moves when somebody pushes.\n`);
  const open = all.filter((b) => {
    if (inside(b.c, base)) { console.log(`${b.n} ${short(b.c)}: is in the base already`); return false; }
    const home = all.find((o) => o !== b && o.c !== b.c && inside(b.c, o.c)); if (home) { console.log(`${b.n} ${short(b.c)}: comes with ${home.n}`); return false; }
    return true;
  });
  const meets = new Map(open.map((b) => [b, new Map()]));
  for (const b of open) { b.base = merge(base, b.c).files; console.log(`${b.n} ${short(b.c)}: ${git('rev-list', '--count', '--no-merges', `${base}..${b.c}`)} commits, ${git('rev-list', '--count', `${b.c}..${base}`)} behind; with the base ${b.base.length ? `CLASHES in ${b.base.join(', ')}` : 'no clash'}`); }
  console.log('\nWith each other:'); let pairs = 0;
  open.forEach((a, i) => open.slice(i + 1).forEach((b) => { const f = merge(a.c, b.c).files; if (f.length) { pairs++; meets.get(a).set(b, f); meets.get(b).set(a, f); console.log(`  ${a.n} and ${b.n}: ${f.join(', ')}`); } }));
  if (!pairs) console.log('  no two clash');
  const files = (b) => [...meets.get(b).values()].reduce((n, f) => n + f.length, b.base.length);
  console.log(`\nOne order, fewest clashes first (a mend that is urgent goes before it):\n${[...open].sort((a, b) => files(a) - files(b)).map((b, i) => `  ${i + 1}. ${b.n} ${short(b.c)}`).join('\n')}\n\n"No clash" is about lines, not about meaning. After each merge: meet.mjs look HEAD, then the tests.`);
} else if (what === 'look' && args.length) {
  let a, b, tree;
  if (args.length === 1) { const m = id(args[0]), p = git('log', '-1', '--format=%P', m).split(' '); if (p.length !== 2) stop(`${args[0]} is not a merge of two`); [a, b] = p; tree = git('rev-parse', `${m}^{tree}`); }
  else { [a, b] = args.map(id); const m = merge(a, b); if (m.files.length) stop(`They clash in ${m.files.join(', ')}. Settle that first, then look at the merge commit.`); tree = m.tree; }
  const skip = /(^|\/)(package-lock\.json|.*\.(jsonl|lock|svg|map|snap))$/, code = /\.(m?[jt]sx?|c[jt]s|json|ya?ml|sh|py|sql|kt|java|css)$/;
  const trees = [tree, a, b].map((t) => new Map(git('ls-tree', '-r', '-z', '-l', t).split('\0').filter(Boolean).map((l) => /^\S+ (\S+) (\S+) +(\S+)\t([^]*)$/.exec(l)).filter((m) => m[1] === 'blob' && m[3] < 2e6 && !skip.test(m[4])).map((m) => [m[4], m[2]])));
  const blobs = [...new Set(trees.flatMap((t) => [...t.values()]))], text = new Map();   // everything is read by one git, and once
  const raw = execFileSync('git', ['cat-file', '--batch'], { input: `${blobs.join('\n')}\n`, maxBuffer: 2 ** 31 - 1 });
  for (let at = 0, i = 0; i < blobs.length; i++) { const end = raw.indexOf(10, at), size = Number(raw.toString('latin1', at, end).split(' ')[2]), body = raw.subarray(end + 1, end + 1 + size); text.set(blobs[i], body.includes(0) ? '' : body.toString()); at = end + 2 + size; }
  const [T, A, B] = trees, show = (t, f) => text.get(t.get(f)) ?? '', quoted = (line) => [...line.matchAll(/'((?:[^'\\]|\\.){10,})'|"((?:[^"\\]|\\.){10,})"|`([^`$\\]{10,})`/g)].map((m) => m[1] ?? m[2] ?? m[3]);
  const from = [A, B].map((p) => [...new Set([...p.keys(), ...T.keys()])].filter((f) => p.get(f) !== T.get(f))), both = from[0].filter((f) => from[1].includes(f)), found = [];
  const lines = (f, s) => show(T, f).split('\n').flatMap((l, i) => (l.includes(s) ? [i + 1] : [])).join(',');
  for (const f of both) {                                    // an entry that stands once in each parent and twice now
    const count = (t, key) => { const n = new Map(); for (const l of show(t, f).split('\n')) { const k = key(l); if (k) n.set(k, (n.get(k) ?? 0) + 1); } return n; }, seen = [];
    for (const [name, key] of [['line', (l) => (l.trim().length >= 25 ? l.trim() : '')], ['name', (l) => (/^\s*[[{(]|^\s*(test|it|describe|case)\b/.test(l) ? quoted(l)[0] : '')]]) {
      const now = count(T, key), was = [A, B].map((p) => count(p, key));
      for (const [k, n] of now) if (n > 1 && n > Math.max(...was.map((w) => w.get(k) ?? 0)) && !seen.some((s) => s.includes(k))) { seen.push(k); found.push(`TWICE    ${f}:${lines(f, k)}  the same ${name}: ${k.slice(0, 110)}`); }
    }
  }
  const texts = new Set(); for (const f of T.keys()) if (code.test(f)) for (const l of show(T, f).split('\n')) for (const s of quoted(l)) texts.add(s);
  for (const [i, p] of [A, B].entries()) {                   // a text that stood in two files of a parent and stands in one now: the merge may have parted them
    const lost = from[i].map((f) => { const now = new Set(show(T, f).split('\n')); return [f, show(p, f).split('\n').filter((l) => !now.has(l)).join('\n')]; }).filter(([, l]) => l);
    for (const s of texts) for (const [f, gone] of lost) if (gone.includes(s) && !show(T, f).includes(s)) {
      const has = (t) => [...t.keys()].filter((g) => show(t, g).includes(s)), left = has(T); if (left.length !== 1 || !code.test(left[0])) break;
      const other = has([B, A][i]);                          // alone on the other side already: that side's tests have seen it
      if (other.length !== 1 || other[0] !== left[0]) { texts.delete(s); found.push(`NOTHING  ${left[0]}:${lines(left[0], s)}  "${s.slice(0, 110)}" stood in ${f} too, in ${short([a, b][i])}, and is gone there`); } break;
    }
  }
  console.log(found.join('\n') || 'Nothing stands twice, and no text has lost what it pointed at.');
  console.log(`\n${both.length} files were changed on both sides: ${both.slice(0, 30).join(', ')}${both.length > 30 ? ', ...' : ''}\nThis is a list to look at, not a verdict: only the types and the tests of both sides on the joined code say that it is right.`);
  process.exit(found.length ? 1 : 0);
} else stop('meet.mjs plan <base> <branch> [more]\nmeet.mjs look <merge commit>\nmeet.mjs look <commit> <commit>');
