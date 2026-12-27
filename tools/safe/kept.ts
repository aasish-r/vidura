// What the owner took out of Vidura while it was unfinished stands on a `kept/unfinished-...` branch, or as a row of that name in the list of `kept/for-later`, where old branches are packed. `node tools/safe/kept.ts`, in `npm run lines`: red when this branch carries a commit of it towards `main`.
// On 25 December such work was dropped while several branches already had it in their history, and only people who remembered it kept them apart.
import { execFileSync } from 'node:child_process';
import path from 'node:path';

/** Each piece of kept work of which a commit that is not on `main` stands in the history of HEAD, with the newest such commit. Undefined when `main` is not known here. */
export function carried(root: string, main = 'origin/main', kept = 'refs/remotes/origin/kept/unfinished-*', packed = 'origin/kept/for-later'): { looked: number; found: { branch: string; commit: string; many: number }[] } | undefined {
  const git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').filter(Boolean);
  const list = () => { try { return git('show', `${packed}:branches.tsv`).map((l) => l.split('\t')).filter((r) => r[1]?.startsWith('kept/unfinished-')).map((r) => [r[1]!, r[2]!] as const); } catch { return []; } };
  try {
    const mine = new Set(git('rev-list', 'HEAD', `^${main}`)), branches = new Map([...list(), ...git('for-each-ref', '--format=%(refname:short)', kept).map((b) => [b.replace(/^origin\//, ''), b] as const)]);
    return { looked: branches.size, found: [...branches].flatMap(([branch, at]) => { const both = git('rev-list', '--topo-order', at, `^${main}`).filter((c) => mine.has(c)); return both[0] ? [{ branch, commit: both[0], many: both.length }] : []; }) };
  } catch { return undefined; }
}
if (import.meta.main) {
  const c = carried(path.resolve(import.meta.dirname, '../..'));
  if (!c?.looked) console.log('Kept work: not looked at, because main or the kept branches are not known here: git fetch origin');
  else if (!c.found.length) console.log(`Kept work: nothing of ${c.looked} pieces is on its way to main`);
  for (const f of c?.found ?? []) { console.log(`KEPT WORK: ${f.many} commits of ${f.branch} stand in this branch, the newest is ${f.commit.slice(0, 8)}. The owner took that out. Put your own commits on origin/main without them (git cherry-pick), and do not join this branch.`); process.exitCode = 1; }
}
