// Is there a way back from this version to the one that is online? `node tools/safe/back.ts <commit that is online>`, in the Deploy workflow, before anything is changed.
// Whoever has opened a version that stores records in a newer way can open nothing in the older one (docs/when-it-goes-wrong.md, "A bad version is out").
// It stops nothing. It says so while there is time to think.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '../..');
interface Mark { what: string; file: string; read(text: string): number | undefined }
const first = (re: RegExp) => (text: string): number | undefined => { const m = re.exec(text)?.[1].match(/\d+/g); return m ? Math.max(...m.map(Number)) : undefined; };
/** The numbers that a newer version raises when an older one can no longer read what it writes. */
export const MARKS: Mark[] = [
  { what: 'the tables on the device (STEPS)', file: 'packages/engine/src/saved.ts', read: (t) => { const all = /^const STEPS\b.*?= \[\[$([\s\S]*?)^\]\];?$/m.exec(t)?.[1]; return all === undefined ? undefined : all.split(/^\], \[$/m).length; } },
  { what: 'what is sent between devices (FORMAT)', file: 'packages/sync/src/format.ts', read: first(/^export const FORMAT = (\d+);/m) },
  { what: 'a record (FORMAT)', file: 'packages/core/src/schema.ts', read: first(/^export const FORMAT = (\d+);/m) },
  { what: 'a change of who can open the vault (v)', file: 'packages/crypto/src/rules.ts', read: first(/^const EVERY = \{ v: one\(([\d, ]+)\)/m) },
  { what: 'the tables of a vault on the server (STEPS)', file: 'workers/vault/src/tables.ts', read: (t) => { const all = /^export const STEPS = \[`$([\s\S]*?)^`\];$/m.exec(t)?.[1]; return all === undefined ? undefined : all.split(/^`, `$/m).length; } },
];
export type Numbers = (number | undefined)[];
export const numbers = (read: (file: string) => string | undefined): Numbers => MARKS.map((m) => { const text = read(m.file); return text === undefined ? undefined : m.read(text); });

/** In words, for the run. A number that cannot be read counts as raised: not knowing is no way back. */
export function verdict(online: Numbers, now: Numbers): { back: boolean; line: string } {
  const up = MARKS.filter((_, i) => online[i] === undefined || now[i] === undefined || now[i]! > online[i]!).map((m) => ({ m, i: MARKS.indexOf(m) }));
  if (!up.length) return { back: true, line: 'From this version you can go back to the one that is online now.' };
  return { back: false, line: `From this version there is no way back to the one that is online now. ${up.map(({ m, i }) => `${m.what}: ${online[i] ?? 'not known'} online, ${now[i] ?? 'not known'} here`).join('; ')}. If it turns out bad, take out the bad part, leave these numbers and their steps, and publish that.` };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const commit = process.argv[2] ?? '', known = /^[0-9a-f]{7,40}$/.test(commit);
  const then = (file: string) => { try { return known ? execFileSync('git', ['show', `${commit}:${file}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) : undefined; } catch { return undefined; } };
  const { back, line } = verdict(numbers(then), numbers((f) => readFileSync(path.join(root, f), 'utf8')));
  process.stdout.write(`${back ? '::notice::' : '::warning::'}${line}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${back ? '' : '**'}${line}${back ? '' : '**'}\n`);
}
