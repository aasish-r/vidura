// Contrast of every pair the design uses, from docs/design/tokens.json. Run: node spikes/r7/contrast.mjs
import fs from 'node:fs';
export const tokens = JSON.parse(fs.readFileSync(new URL('../../docs/design/tokens.json', import.meta.url)));
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// [foreground, background, least]. 4.5 = text (WCAG 1.4.3). 3 = a shape nothing else identifies (1.4.11). 0 = decoration, or words say the same thing.
export const pairs = [
  ...['canvas', 'surface', 'column', 'columnToday', 'track'].map((b) => ['ink', b, 4.5]),
  ...['canvas', 'surface', 'column', 'columnToday'].map((b) => ['ink2', b, 4.5]),
  ...['canvas', 'surface', 'column', 'columnToday'].map((b) => ['plan', b, 4.5]),
  ...['canvas', 'surface', 'column', 'columnToday'].map((b) => ['attention', b, 4.5]),
  ['onAction', 'action', 4.5], ['onSaid', 'said', 4.5], ['onSleep', 'sleep', 4.5], ['onSleepAhead', 'sleepAhead', 4.5],
  ['onBlockDone', 'blockDone', 4.5], ['onAttentionFill', 'attentionFill', 4.5],
  ['field', 'canvas', 3], ['field', 'surface', 3], ['action', 'canvas', 3], ['action', 'surface', 3], ['attentionFill', 'canvas', 3],
  ['ink', 'track', 3],
  ['edgeButton', 'canvas', 0], ['edgeButton', 'surface', 0], ['edge', 'surface', 0], ['rule', 'canvas', 0], ['rule', 'surface', 0], ['blockDone', 'column', 0], ['sleep', 'canvas', 0], ['sleepEdge', 'canvas', 0],
];
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('| Pair | Needs | Light | Dark |\n| --- | --- | --- | --- |');
  for (const [f, b, need] of pairs) {
    const c = ['light', 'dark'].map((t) => { const r = ratio(tokens.color[t][f], tokens.color[t][b]); return (Math.floor(r * 100) / 100).toFixed(2) + (need && r < need ? ' **fails**' : ''); });
    console.log(`| ${f} on ${b} | ${need || 'nothing'} | ${c.join(' | ')} |`);
  }
}
