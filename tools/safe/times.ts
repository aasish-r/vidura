// Writes tools/safe/times.json anew, from what the newest green runs on GitHub say. `node tools/safe/times.ts` ; with --old it does so only when the file is older than three days, and then tools/team/join takes it along.
// A time only says which machine plays a piece (deal.ts), so a wrong one costs minutes and never a test. What no run has told keeps the time it had; what is gone goes.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { FILE, type Times } from './deal.ts';

const LINE = { phone: /^time {2}([^:]+): ([\d.]+) s$/, tests: /^time {2}(\S+\.test\.ts): ([\d.]+) s$/ };
const TEST = /^\s*(?:✓|✘|ok|x)\s+\d+ \[(.+?)\] › (\S+?):\d+:\d+ › (.*) \((?:([\d.]+)m)?\s*(?:([\d.]+)(ms|s))?\)$/;
const COLOUR = new RegExp(`${String.fromCharCode(27)}\\[[\\d;]*m`, 'g');
export type Kind = 'phone' | 'tests' | 'pages' | 'world';
/** What the log of one job says: the seconds of each piece. */
export function read(kind: Kind, log: string): Times {
  const out: Times = {}, add = (n: string, s: number) => { out[n] = Math.round(((out[n] ?? 0) + s) * 10) / 10; };
  for (const raw of log.split('\n')) {
    const l = raw.replace(/^\uFEFF?\d{4}-\d\d-\d\dT[\d:.]+Z /, '').replace(COLOUR, '').trimEnd();
    if (kind === 'phone' || kind === 'tests') { const m = LINE[kind].exec(l); if (m) add(m[1], Math.max(0.1, +m[2])); continue; }
    const m = TEST.exec(l); if (!m) continue; const s = Number(m[4] ?? 0) * 60 + Number(m[5] ?? 0) * (m[6] === 'ms' ? 0.001 : 1), file = m[2].replace(/^.*e2e\/(?:world\/)?/, '');
    add(kind === 'pages' ? `${m[1]} ${file}` : `${file} ${m[3]}`, Math.max(0.05, s));
  }
  return out;
}
/** The middle of what several runs say. */
export function middle(all: Times[]): Times { const names = [...new Set(all.flatMap((t) => Object.keys(t)))].sort(); return Object.fromEntries(names.map((n) => { const s = all.map((t) => t[n]).filter((x) => x > 0).sort((a, b) => a - b); return [n, s[s.length >> 1]]; })); }
/** Of a list that several machines played together each says a part. */
const SOURCES: { kind: Kind; file: string; jobs: RegExp }[] = [{ kind: 'phone', file: 'android.yml', jobs: /^emulator / }, { kind: 'tests', file: 'check.yml', jobs: /^tests / }, { kind: 'pages', file: 'web.yml', jobs: /^pictures / }, { kind: 'world', file: 'web.yml', jobs: /^world / }];

if (import.meta.main) {
  const gh = (p: string) => execFileSync('gh', ['api', p], { encoding: 'utf8', maxBuffer: 1 << 28 }), git = (...a: string[]) => execFileSync('git', a, { encoding: 'utf8' }).trim(), repo = process.env.BOARD ?? /[:/]([^/:]+\/[^/]+?)(?:\.git)?$/.exec(git('remote', 'get-url', 'origin'))![1];
  if (process.argv.includes('--old') && Date.now() / 1000 - Number(git('log', '-1', '--format=%ct', '--', FILE) || 0) < 3 * 86_400) process.exit(0);
  const was = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, Times>, now: Record<string, Times> = {};
  for (const { kind, file, jobs } of SOURCES) {
    // Whole runs only, and green ones: a red test ends early, or late.
    const runs = (JSON.parse(gh(`repos/${repo}/actions/workflows/${file}/runs?status=success&per_page=30`)) as { workflow_runs: { id: number; display_title: string }[] }).workflow_runs.filter((r) => !/, only /.test(r.display_title)).slice(0, 3);
    const told = runs.map((r) => (JSON.parse(gh(`repos/${repo}/actions/runs/${r.id}/jobs?per_page=100`)) as { jobs: { id: number; name: string }[] }).jobs.filter((j) => jobs.test(j.name)).map((j) => read(kind, gh(`repos/${repo}/actions/jobs/${j.id}/logs`)))).map((parts) => { const t: Times = {}; for (const p of parts) for (const [n, s] of Object.entries(p)) t[n] = (t[n] ?? 0) + s; return t; }).filter((t) => Object.keys(t).length);
    now[kind] = told.length ? { ...(Object.keys(told[0]).length < Object.keys(was[kind] ?? {}).length / 2 ? was[kind] : {}), ...middle(told) } : was[kind] ?? {};
    console.log(`${kind}: ${Object.keys(now[kind]).length} pieces, from ${told.length} runs`);
  }
  writeFileSync(FILE, format(now));
}
/** One piece to a line, so that two teams that renew it clash as little as they can. */
export function format(all: Record<string, Times>): string { return `${JSON.stringify(all, null, 1)}\n`; }
