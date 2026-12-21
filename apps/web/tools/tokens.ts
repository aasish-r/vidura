// docs/design/tokens.json becomes CSS variables. One name for one job: --ink, --type-body, --radius-card.
import tokens from '../../../docs/design/tokens.json' with { type: 'json' };

export type Tokens = typeof tokens;
const dashed = (name: string) => name.replace(/[A-Z0-9]+/g, (x) => `-${x.toLowerCase()}`);
const each = (values: Record<string, string | number>, line: (name: string, value: string | number) => string) => Object.entries(values).map(([k, v]) => line(k, v)).join('');
const colours = (theme: Record<string, string>) => each(theme, (k, v) => `--${dashed(k)}:${v};`);

/** Sizes are rem and line heights are ratios, so text follows the size a person has set on their phone. */
function type(t: Tokens): string {
  return Object.entries(t.type.styles).map(([name, s]) => {
    const slant = s.family === 'voice' ? 'italic ' : '';
    return `--type-${dashed(name)}:${slant}${s.weight} ${s.size / 16}rem/${+(s.line / s.size).toFixed(4)} var(--font-${s.family});`;
  }).join('');
}

export function css(t: Tokens = tokens): string {
  const px = (group: string, values: Record<string, unknown>) => Object.entries(values).filter(([, v]) => typeof v === 'number').map(([k, v]) => `--${group}-${dashed(k)}:${v}px;`).join('');
  const shared = [
    `--font-voice:${t.type.families.voice};--font-text:${t.type.families.text};`, type(t),
    px('radius', t.radius), `--radius-said:${t.radius.said.map((r) => `${r}px`).join(' ')};`, px('size', t.size), px('stroke', t.stroke),
    px('gutter', { card: t.layout.gutterCard, text: t.layout.gutterText, wide: t.layout.wideGutter }),
    `--quick:${t.motion.quick}ms;--settle:${t.motion.settle}ms;--draw:${t.motion.draw}ms;--stagger:${t.motion.stagger}ms;--ease:${t.motion.ease};`,
  ].join('');
  return `:root{color-scheme:light dark;${colours(t.color.light)}${shared}}\n@media (prefers-color-scheme:dark){:root{${colours(t.color.dark)}}}\n`;
}

/** The colour a phone paints round the page, in both themes. */
export const themeColours = (t: Tokens = tokens) => [
  { media: '(prefers-color-scheme: light)', content: t.color.light.canvas },
  { media: '(prefers-color-scheme: dark)', content: t.color.dark.canvas },
];

/** A day between two sleeps, with now across it. */
export function icon(t: Tokens = tokens): string {
  const c = t.color.light;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${c.canvas}"/><g fill="${c.sleep}"><rect x="12" y="13" width="40" height="10" rx="4"/><rect x="12" y="41" width="40" height="10" rx="4"/></g><rect x="12" y="30.5" width="40" height="3" rx="1.5" fill="${c.plan}"/></svg>\n`;
}

export const webManifest = (t: Tokens = tokens) => JSON.stringify({
  name: 'Vidura', short_name: 'Vidura', start_url: './', scope: './', display: 'standalone',
  background_color: t.color.light.canvas, theme_color: t.color.light.canvas,
  icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }],
});
