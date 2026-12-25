// node evals/hunt/prepare.ts <commit> <folder> [hunt-2]   Sets the stage for a hunt and starts nobody: a clean tree of that commit, a folder and a task for each agent, and the
// replays of every find so far, pointed at that tree. Then: node <folder>/again/all.ts
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [commit, to, name = 'hunt-2'] = process.argv.slice(2), here = import.meta.dirname; if (!commit || !to) { console.log('node evals/hunt/prepare.ts <commit> <folder> [hunt-2]'); process.exit(1); }
const folder = path.resolve(to), tree = path.join(folder, 'tree'), git = (...a: string[]) => execFileSync('git', a, { cwd: here, encoding: 'utf8' }).trim();
if (existsSync(folder) && readdirSync(folder).length) { console.log(`${folder} is not empty. Nothing was changed.`); process.exit(1); }
const at = git('rev-parse', '--short', `${commit}^{commit}`); mkdirSync(folder, { recursive: true }); git('worktree', 'add', '--quiet', '--detach', tree, at); execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: tree, stdio: 'ignore' });
const { task, parts } = JSON.parse(readFileSync(path.join(here, `${name}.json`), 'utf8')) as { task: string; parts: Record<string, string> }, rules = path.join(folder, 'rules.md'); writeFileSync(rules, readFileSync(path.join(here, 'rules.md'), 'utf8').replaceAll('{TREE}', tree));
for (const [part, about] of Object.entries(parts)) { const own = path.join(folder, part); mkdirSync(own); writeFileSync(path.join(folder, `${part}.task.md`), `${task}\n\nYour part of life: ${about}.\n\nFirst read the working rules in ${rules} and keep to them. Your folder for scripts: ${own}\n`); }
const again = path.join(folder, 'again'); mkdirSync(again);
for (const f of readdirSync(here).filter((f) => f.endsWith('.ts') && f !== 'prepare.ts')) writeFileSync(path.join(again, f), readFileSync(path.join(here, f), 'utf8').replaceAll('../../packages', path.join(tree, 'packages')));
console.log(`${at} stands in ${tree}, with ${Object.keys(parts).length} tasks: ${Object.keys(parts).join(', ')}\nFirst: node ${path.join(again, 'all.ts')}`);
