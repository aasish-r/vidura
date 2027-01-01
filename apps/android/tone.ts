// Writes the sound of a reminder for the phone, out of the same arithmetic that an open page uses (packages/phone/src/tone.ts). Needs ffmpeg, and is run only when the tone changes:
//   node apps/android/tone.ts                  the tone that rings, into the app
//   node apps/android/tone.ts <folder>         all three, to be heard and compared
// The name of the file is for ever: Android's channels know the sound by it, and another file under this name is the new sound for everybody (docs/decisions/253).
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { LASTS, type Phrase, round, swell, TONE } from '../../packages/phone/src/tone.ts';

/** A singing bowl, struck softly every two seconds. */
export const BOWL: Phrase = { seconds: 8, rises: 0.012, parts: [[1, 1, 1], [1.004, 0.5, 1], [2.71, 0.45, 1.8], [5.15, 0.16, 3.5]], notes: [[0, 523.25, 1], [2, 659.26, 0.8], [4, 523.25, 1], [6, 783.99, 0.8]].map(([at, hz, loud]) => ({ at, hz, loud, long: 1.3 })) };
/** Two long notes that swell like breath. */
export const BREATH: Phrase = { seconds: 6, rises: 0.5, parts: [[1, 1, 1], [1.003, 0.6, 1], [2, 0.35, 1.2], [3, 0.14, 1.5]], notes: [[0, 659.26, 1], [0.9, 987.77, 0.8], [3, 587.33, 1], [3.9, 880, 0.8]].map(([at, hz, loud]) => ({ at, hz, loud, long: 0.9 })) };
/** The whole minute, for the file. */
export function whole(p: Phrase, rate: number): Float32Array<ArrayBuffer> { const one = round(p, rate), out = new Float32Array(LASTS * rate); for (let i = 0; i < out.length; i++) out[i] = one[i % one.length] * swell(i / rate); return out; }

const RATE = 32_000, RAW = join(import.meta.dirname, 'app/src/main/res/raw'), to = process.argv[2];
const write = (p: Phrase, file: string, ...how: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', ...how, file], { input: Buffer.from(whole(p, RATE).buffer) });
if (import.meta.main && to) { mkdirSync(to, { recursive: true }); for (const [name, p] of Object.entries({ bowl: BOWL, steps: TONE, breath: BREATH })) write(p, join(to, `${name}.mp3`), '-c:a', 'libmp3lame', '-b:a', '48k'); }
else if (import.meta.main) { mkdirSync(RAW, { recursive: true }); write(TONE, join(RAW, 'reminder.ogg'), '-c:a', 'libvorbis', '-q:a', '1'); }
