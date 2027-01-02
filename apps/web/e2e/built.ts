// The page tests need the build with somebody in the place of the AI (stand-in.ts). On the usual one 22 of them are red and sound like faults of the app (2 January 2027), so nothing is played on it.
import { existsSync } from 'node:fs';

/** Only that build holds the page of parts (vite.config.ts). */
export default function built(): void {
  if (!existsSync(`${import.meta.dirname}/../dist/parts.html`)) throw new Error('These tests need the build with the stand-in for the AI. In apps/web: npx vite build --mode pictures');
}
