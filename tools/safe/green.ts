// Was exactly this commit checked already, whole and green? `node tools/safe/green.ts` asks GitHub for Deploy, which then plays the check only when nobody has (docs/going-online.md).
// A result is taken over only when it cannot be anybody else's: the same commit, so the same code and the same workflow; played in this repository and not in a copy of it; started by hand and not by a pull request, whose jobs may all have been passed over;
// on `main` or on the branch that tools/team/six makes for this one commit, where nothing is read from a cache; and with every job of the check green, each by its name. Whatever is missing, or no answer at all, means that it is played.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

export interface Run { id: number; html_url: string; path: string; event: string; status: string; conclusion: string | null; head_sha: string; head_branch: string | null; updated_at: string; repository: { full_name: string }; head_repository: { full_name: string } | null }
export interface Job { name: string; conclusion: string | null; head_sha: string }
/** Every job of check.yml. A test holds this against the file, so that none can be left out of it. */
export const JOBS = ['rules', 'tests (1/5)', 'tests (2/5)', 'tests (3/5)', 'tests (4/5)', 'tests (5/5)', 'guards (0/2)', 'guards (1/2)'];

export const mayCount = (r: Run, sha: string, repo: string): boolean => /^[0-9a-f]{40}$/.test(sha) && r.head_sha === sha && r.path === '.github/workflows/check.yml' && r.event === 'workflow_dispatch' && r.status === 'completed' && r.conclusion === 'success'
  && r.repository.full_name === repo && r.head_repository?.full_name === repo && (r.head_branch === 'main' || r.head_branch === `six/${sha.slice(0, 10)}`);
export const allGreen = (jobs: Job[], sha: string): boolean => JOBS.every((n) => jobs.some((j) => j.name === n && j.conclusion === 'success' && j.head_sha === sha)) && jobs.every((j) => j.conclusion === 'success' || (j.conclusion === 'skipped' && !JOBS.includes(j.name)));

if (import.meta.main) {
  const { AT: repo = '', SHA: sha = '', GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env, ask = <T>(p: string): T => JSON.parse(execFileSync('gh', ['api', `repos/${repo}/actions/${p}`], { encoding: 'utf8', maxBuffer: 1 << 28 })) as T;
  let found: Run | undefined;
  try { found = ask<{ workflow_runs: Run[] }>(`workflows/check.yml/runs?head_sha=${sha}&per_page=50`).workflow_runs.filter((r) => mayCount(r, sha, repo)).find((r) => allGreen(ask<{ jobs: Job[] }>(`runs/${r.id}/jobs?per_page=100`).jobs, sha)); } catch (e) { console.log(`GitHub gives no answer, so the check is played: ${(e as Error).message.split('\n')[0]}`); }
  const line = found ? `**Checked already:** exactly this commit, ${sha}, was green as a whole in [run ${found.id}](${found.html_url}), on \`${found.head_branch}\`, ${found.updated_at}.` : `**No green check of exactly this commit is known,** ${sha}. It is played now, in this run.`;
  console.log(line); if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${line}\n`); if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `green=${found ? 'yes' : 'no'}\n`);
}
