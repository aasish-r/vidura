// Fails when a component names a colour itself. Colours live in docs/design/tokens.json and are used by role: var(--ink).
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const NAMED = 'black|white|red|green|blue|gray|grey|orange|yellow|purple|pink|brown|silver|gold|navy|teal|olive|maroon|lime|aqua|cyan|magenta|beige|ivory|tomato|crimson|salmon|coral|khaki|indigo|violet';
const RAW = [
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b(?![\w-])/i,
  /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i,
  new RegExp(`(?:color|background|fill|stroke|border|outline|shadow)[\\w-]*['"]?\\s*[:=]\\s*[^;,}]*\\b(?:${NAMED})\\b(?!-)`, 'i'),
];

export function rawColours(source: string): { line: number; text: string }[] {
  const bare = source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|\s)\/\/.*$/gm, '$1');
  return bare.split('\n').flatMap((text, i) => (RAW.some((r) => r.test(text)) ? [{ line: i + 1, text: text.trim() }] : []));
}

if (import.meta.main) {
  const root = path.resolve(import.meta.dirname, '../src');
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(tsx?|css|html)$/.test(f));
  const bad = files.flatMap((f) => rawColours(readFileSync(path.join(root, f), 'utf8')).map((b) => `apps/web/src/${f}:${b.line}  ${b.text}`));
  if (bad.length) {
    console.error(`A raw colour in a component. Use a role from docs/design/tokens.json.\n${bad.join('\n')}`);
    process.exit(1);
  }
}
