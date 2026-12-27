// A name for the records that are open in this browser, for the extension that counts websites: it hands what it has only to those it was connected with. Made by chance, it says nothing about anybody, and it goes with everything else of this browser.
import { keep, read } from './keep.ts';

const NAME = 'computer';
export async function whose(): Promise<string | undefined> {
  const had = await read<string>(NAME); if (had) return had;
  await keep(NAME, crypto.randomUUID()); return read<string>(NAME);      // what another window wrote meanwhile counts, and nothing where nothing is kept
}
