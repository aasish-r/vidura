// Which packages reach a person's device. The build reads it off the finished files, workers included, and compares it with
// apps/web/shipped.txt. What is not on that list is not shipped: the build stops until somebody puts it there on purpose.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

export const LIST = path.resolve(import.meta.dirname, '../shipped.txt');
const HEAD = `# The packages in the web app, and so in the phone app's page. Made by the build, changed on purpose:
#   npm run shipped --workspace apps/web
# A new line needs a decision record (AGENTS.md, "Least of everything").
`;

/** The folder of the package that a module comes from, or nothing for our own code. The innermost one counts. */
export function folder(id: string): string | undefined {
  const file = id.replace(/^\0/, '').split('?')[0].replaceAll('\\', '/');
  return /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(file)?.[1];
}
/** What differs between the list and the build, in words. */
export function compare(list: string, found: string[]): string[] {
  const listed = list.split('\n').filter((l) => l && !l.startsWith('#'));
  return [
    ...found.filter((f) => !listed.includes(f)).map((f) => `${f} would reach people's devices and is not on the list`),
    ...listed.filter((l) => !found.includes(l)).map((l) => `${l} is on the list and not in the build`),
  ];
}

/** `page` goes to the app's own build and `worker` to the builds of its workers, which are finished before it. */
export function shipped(check: boolean): { page: Plugin; worker: () => Plugin } {
  const found = new Set<string>();
  const collect = (bundle: Record<string, { type: string; modules?: Record<string, unknown> }>) => {
    for (const f of Object.values(bundle)) for (const id of Object.keys(f.modules ?? {})) {
      const at = folder(id); if (!at) continue;
      const { name, version } = JSON.parse(readFileSync(path.join(at, 'package.json'), 'utf8')) as { name: string; version: string };
      found.add(`${name} ${version}`);
    }
  };
  return {
    worker: () => ({ name: 'vidura-shipped-worker', generateBundle(_, bundle) { collect(bundle as never); } }),
    page: {
      name: 'vidura-shipped',
      generateBundle: { order: 'post', handler(_, bundle) {
        collect(bundle as never);
        const now = [...found].sort();
        if (process.env.SHIPPED === 'write') { writeFileSync(LIST, `${HEAD}${now.join('\n')}\n`); return; }
        const wrong = check ? compare(readFileSync(LIST, 'utf8'), now) : [];
        if (wrong.length) this.error(`${wrong.join('\n')}\nIf that is meant: npm run shipped --workspace apps/web`);
      } },
    },
  };
}
