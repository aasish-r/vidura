// The icon, drawn twice from one list of shapes: as SVG for a tab, and as PNG for the Home Screen of an iPhone, which takes no SVG.
import { deflateSync, crc32 } from 'node:zlib';
import tokens from '../../../docs/design/tokens.json' with { type: 'json' };

const SIDE = 64, C = tokens.color.light;
interface Bar { x: number; y: number; w: number; h: number; r: number; fill: string }
/** A day between two sleeps, with now across it. */
const BARS: Bar[] = [
  { x: 12, y: 13, w: 40, h: 10, r: 4, fill: C.sleep }, { x: 12, y: 41, w: 40, h: 10, r: 4, fill: C.sleep }, { x: 12, y: 30.5, w: 40, h: 3, r: 1.5, fill: C.plan },
];
export const icon = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIDE} ${SIDE}"><rect width="${SIDE}" height="${SIDE}" rx="14" fill="${C.canvas}"/>${BARS.map((b) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${b.r}" fill="${b.fill}"/>`).join('')}</svg>\n`;

const inside = (b: Bar, x: number, y: number) => {
  const dx = Math.max(b.x + b.r - x, x - (b.x + b.w - b.r), 0), dy = Math.max(b.y + b.r - y, y - (b.y + b.h - b.r), 0);
  return dx * dx + dy * dy <= b.r * b.r;
};
const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

/** A whole square with nothing see-through in it: iOS rounds the corners itself, and would show black behind ours. */
export function iconPng(size = 180): Buffer {
  const FINE = 4, paper = rgb(C.canvas), bars = BARS.map((b) => ({ b, ink: rgb(b.fill) })), raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sum = [0, 0, 0];
    for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) {
      const at = [x + (i + 0.5) / FINE, y + (j + 0.5) / FINE].map((n) => (n * SIDE) / size), ink = bars.find(({ b }) => inside(b, at[0], at[1]))?.ink ?? paper;
      for (const k of [0, 1, 2]) sum[k] += ink[k];
    }
    for (const k of [0, 1, 2]) raw[y * (size * 3 + 1) + 1 + x * 3 + k] = Math.round(sum[k] / FINE ** 2);
  }
  const part = (name: string, data: Buffer) => { const body = Buffer.concat([Buffer.from(name, 'latin1'), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(size); head.writeUInt32BE(size, 4); head.set([8, 2], 8);          // eight bits each of red, green and blue, and no fourth for what is see-through
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw, { level: 9 })), part('IEND', Buffer.alloc(0))]);
}
