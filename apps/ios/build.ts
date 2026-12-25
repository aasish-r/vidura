// Puts the web app's build beside the Xcode project: the files as they are, and the page with its rules inside it. Everything that is the same on both phones is Android's (apps/android/build.ts).
//   npm run build -w @vidura/web && node apps/ios/build.ts
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { page, policy } from '../android/build.ts';
import { site } from '../front/build.ts';
import { iconPng } from '../web/tools/icon.ts';

/** What Capacitor is told. The two plugins that go past the page's rules are off, as on Android, and so is every line that it would write to the phone's log. */
export const CONFIG = {
  appId: 'day.vidura.app', loggingBehavior: 'none', server: { hostname: 'localhost', iosScheme: 'capacitor' },
  ios: { contentInset: 'never', allowsLinkPreview: false, handleApplicationNotifications: false, webContentsDebuggingEnabled: false },
  plugins: { SystemBars: { disabled: true }, CapacitorHttp: { disabled: true }, CapacitorCookies: { disabled: true } },
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const here = import.meta.dirname, from = join(here, '../web/dist'), out = join(here, 'web'), pub = join(out, 'public'), read = (f: string) => readFileSync(join(here, f), 'utf8');
  if (!existsSync(join(from, 'index.html'))) throw new Error('build the web app first');
  const host = site(read('../../workers/vault/wrangler.jsonc'), read('../front/android.json')).hosts[0];
  rmSync(out, { recursive: true, force: true }); mkdirSync(out);
  // The service worker keeps a web page working without a connection. In the app every file is on the phone already.
  cpSync(from, pub, { recursive: true, filter: (f) => !/[\\/](sw\.js|\.vite|app\.webmanifest|apple-touch-icon\.png)$/.test(f) });
  for (const f of ['index.html', 'privacy.html']) writeFileSync(join(pub, f), page(readFileSync(join(from, f), 'utf8'), policy(host)));
  writeFileSync(join(out, 'rules.txt'), policy(host)); writeFileSync(join(out, 'host.txt'), host);       // the shell sends the rules with each file, for the workers
  writeFileSync(join(out, 'capacitor.config.json'), JSON.stringify(CONFIG));
  writeFileSync(join(here, 'Vidura/Assets.xcassets/AppIcon.appiconset/icon.png'), iconPng(1024));
}
