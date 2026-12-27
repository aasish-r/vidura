// The engine as the app has it: what lies in a file of its own is not here yet, is fetched when it is needed, and may not come. In Node the tests have all of it at hand (package.json, "imports").
// Each call gives an app of its own, in which nothing was fetched before. `gone` names the files that do not come, as "answers/lab", `asked` those that were asked for.
import { registerHooks } from 'node:module';

export const gone = new Set<string>(), asked: string[] = [];
let n = 0; const OWN = /\?app=\d+$/;
registerHooks({ resolve: (what, c, next) => {
  const app = OWN.exec(c.parentURL ?? '')?.[0]; if (!app) return next(what, c);
  const got = next(what, what.startsWith('#') ? { ...c, conditions: c.conditions.filter((x) => x !== 'node') } : c); if (!/\/packages\/[^/]+\/src\//.test(got.url)) return got;
  const name = /\/src\/(.+)\.ts/.exec(got.url)?.[1] ?? ''; if (!c.parentURL!.endsWith(`/${name}.ts${app}`)) asked.push(name); if (gone.has(name)) throw new TypeError('Failed to fetch'); return { ...got, url: `${got.url.split('?')[0]}${app}` };
} });
/** One app: the files that are named, of one and the same. */
export function fresh() { const app = `?app=${++n}`; return <T>(file: string): Promise<T> => import(`${new URL(`../src/${file}`, import.meta.url).href}${app}`) as Promise<T>; }
