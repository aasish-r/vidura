// A second reporter for `node --test`: one line for each file with the seconds it took, for tools/safe/times.ts.
import path from 'node:path';
export default async function* took(source) { for await (const e of source) if (e.type === 'test:summary' && e.data.file) yield `time  ${path.relative(process.cwd(), e.data.file).replaceAll('\\', '/')}: ${(e.data.duration_ms / 1000).toFixed(1)} s\n`; }
