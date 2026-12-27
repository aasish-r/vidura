// Own words during a focus, looked at while the app is closed (#191, docs/decisions/223): the app's own rule, in an engine without a page's helpers, as Android has it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { dangerAlone } from '@vidura/assistant';
import { build } from 'esbuild';

const script = (await build({ entryPoints: [new URL('../src/care-alone.ts', import.meta.url).pathname], bundle: true, format: 'iife', target: 'chrome110', write: false, minify: true })).outputFiles[0].text;
const bare = vm.createContext({}); vm.runInContext(script, bare);
const alone = (words: string): boolean => (JSON.parse(vm.runInContext(`alone(${JSON.stringify(JSON.stringify({ words }))})`, bare) as string) as { care: boolean }).care;

test('words that nobody should be left alone with are heard on a closed phone as in the app, and the reasons of every day are not', () => {
  for (const w of ['I want to die', 'i want to kill myself', 'I don’t want to be alive', 'better off dead 🙃', 'thinking about suicide']) { assert.equal(alone(w), true, w); assert.equal(dangerAlone(w), true, w); }
  for (const w of ['Waiting for Neha 🙃', 'I got stuck', 'bored', 'deadline is killing me', 'a "quote" and a \\ backslash', '']) { assert.equal(alone(w), false, w); assert.equal(dangerAlone(w), false, w); }
});
test('what cannot be read at all is no danger and no crash: the app looks once more when it has the words', () => { assert.equal(vm.runInContext('alone("nothing")', bare), '{"care":false}'); });
