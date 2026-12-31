// The way in, as the phone's own app has it (decision 247): Google's page asks in the phone's browser, and the phone does what is to be done in the folder. The leave never comes to this page.
// In a file of its own: no browser needs it, except the one line at the end.
import { COPY } from './copy.ts';
import type { How } from './google-flow.ts';
import { site } from './google-on.ts';
import { afresh, type Asked, now, through } from './google-way.ts';
import { phone } from './phone.ts';

const G = COPY.keys.google;
export async function byBrowser(asked: Asked): Promise<void> {
  const g = (await phone).google, { is } = await g?.ask().catch(() => undefined) ?? { is: 'cannot' as const }; if (is === 'link') { askForLink(asked.how); return; }
  if (!g || is !== 'yes') { afresh({ ok: false, line: is === 'no' ? G.no : is === 'failed' ? G.noAnswer : 'This phone has no browser that could ask Google. Nothing was changed.', ...(is === 'no' ? { other: true as const } : {}) }, asked.from, asked.how); return; }
  await through(asked, { all: async () => { const out: { id: string; words: string }[] = []; for (const id of (await g.list()).reverse()) out.push({ id, words: await g.read(id) }); return out; }, put: (words) => g.write(words), drop: (id) => g.remove(id) }, Promise.resolve());
}
/** The phone would give Google's answer to the browser, so nobody is sent there: what is said, and the way to the setting. */
function askForLink(how: How): void {
  now.value = {
    is: 'say', line: `Your phone does not bring Google’s answer to this app yet. In the settings that open from here, let links open in the app. Then tap “Add link” and tick ${site.replace('https://', '')}. Come back after that.`,
    other: how, first: ['Open the settings', () => { void phone.then((p) => p.settings('links')).catch(() => {}); }, 'It is switched on'],
  };
}
/** In a browser, at /ga. Nothing of the answer was kept, and here nothing can be done with it. */
export function forTheApp(): void { now.value = { is: 'say', line: 'Google’s answer was for the Vidura app on this phone, and the phone opened it here. I have kept nothing of it. Open the app and tap Continue with Google: it says which setting is missing.' }; }
