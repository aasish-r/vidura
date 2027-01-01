// Writes the sound of a reminder for the phone, out of the same arithmetic that an open page uses (packages/phone/src/tone.ts). Needs ffmpeg, and is run only when the tone changes:
//   node apps/android/tone.ts
// The name of the file is for ever: Android's channels know the sound by it, and another file under this name is the new sound for everybody (docs/decisions/253).
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { LASTS, type Phrase, round, swell, TONE } from '../../packages/phone/src/tone.ts';

/** The whole minute, for the file. */
export function whole(p: Phrase, rate: number): Float32Array<ArrayBuffer> { const one = round(p, rate), out = new Float32Array(LASTS * rate); for (let i = 0; i < out.length; i++) out[i] = one[i % one.length] * swell(i / rate); return out; }

if (import.meta.main) {
  const RATE = 32_000, RAW = join(import.meta.dirname, 'app/src/main/res/raw'); mkdirSync(RAW, { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'libvorbis', '-q:a', '1', join(RAW, 'reminder.ogg')], { input: Buffer.from(whole(TONE, RATE).buffer) });
}
