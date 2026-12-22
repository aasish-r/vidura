import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = new URL('../app/src/main/', import.meta.url), read = (name: string) => readFileSync(new URL(name, app), 'utf8');
test("what Capacitor brings and the page does not need is off", () => {
  const { plugins, server, android } = JSON.parse(read('assets/capacitor.config.json')) as { plugins: Record<string, { disabled?: boolean }>; server: object; android: object };
  assert.equal(plugins.CapacitorHttp.disabled, true); assert.equal(plugins.CapacitorCookies.disabled, true);
  assert.deepEqual(Object.keys(server), ['errorPath'], 'no other address may be opened inside the app'); assert.deepEqual(Object.keys(android), ['minWebViewVersion'], 'no mixed content, no door for debugging');
  assert.match(read('java/day/vidura/app/MainActivity.kt'), /registerPlugins\(listOf\(NoWebView::class\.java/);
});
