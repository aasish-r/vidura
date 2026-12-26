// Two versions side by side are one version twice when a folder has borrowed its `node_modules` from another: the packages in it are links, and they lead back to where it was borrowed. Then "nothing differs" says nothing.
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';

/** Where the packages of this folder really lie, when that is somewhere else or nowhere. Undefined when all is well. */
export function borrowed(folder: string, name = 'core'): string | undefined {
  const link = path.join(folder, 'node_modules/@vidura', name); if (!existsSync(link)) return 'nowhere';
  const real = realpathSync(link); return real === path.join(realpathSync(folder), 'packages', name) ? undefined : real;
}
