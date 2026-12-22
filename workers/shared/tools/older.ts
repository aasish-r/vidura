// Writes down what a version keeps of three made-up people, for test/going-online.unit.test.ts: `node workers/shared/tools/older.ts <commit>`. By hand, with that
// commit here: once for each version that went online and brought a new step for the tables.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { live, takeDown, write } from '../test/lives.ts';
import { app, folder, HERE, service, tidy, tree } from '../test/service.ts';

const commit = execFileSync('git', ['rev-parse', '--verify', `${process.argv[2]}^{commit}`], { cwd: HERE, encoding: 'utf8' }).trim(), root = tree(commit), disk = folder('disk'), s = await service(root, { disk });
try { const lives = await live(await app(root), s); await s.stop(); writeFileSync(path.join(import.meta.dirname, '../test/older', `${commit.slice(0, 7)}.json`), write({ commit, steps: readFileSync(path.join(root, 'workers/vault/src/tables.ts'), 'utf8'), tables: takeDown(disk), lives })); } finally { tidy(); }
process.exit(0);
