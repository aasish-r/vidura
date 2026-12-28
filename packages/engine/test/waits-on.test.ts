// Several sentences wait for the AI. One that it never manages must not keep the others waiting for good.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

for (const bad of ['broken', 'late'] as const) test(`a sentence that cannot be read (${bad}) holds up none that was said after it`, async () => {
  let down = true, now = Date.parse('2026-12-28T10:00:00+05:30'); const asked: string[] = [];
  const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (_job, input) => {
    const { said } = input as { said: string }; asked.push(said); if (down) return { ok: false, why: 'offline' }; if (said === 'zephyr quilt') return { ok: false, why: bad }; return { ok: true, out: { acts: [{ do: 'task', what: said, medicine: 'no' }], sure: true } };
  } });
  await e.run({ do: 'connect', source: 'model', on: true }); for (const x of ['zephyr quilt', 'Buy milk', 'Oil the gate']) { await e.say(x); now += 1000; }
  // While nothing can be reached, one question is enough to know it.
  asked.length = 0; now += 120_000; e.tick(); await e.idle(); assert.deepEqual(asked, ['zephyr quilt']); down = false;
  now += 3_600_000; e.tick(); await e.idle(); assert.deepEqual(e.store.things('task').map((t) => t.name).sort(), ['Buy milk', 'Oil the gate']);
  // The one that is left is asked for less and less often.
  asked.length = 0; for (let i = 0; i < 60; i++) { now += 60_000; e.tick(); await e.idle(); } assert.ok(asked.length >= 1 && asked.length < 10, String(asked.length)); assert.ok(asked.every((x) => x === 'zephyr quilt')); e.stop();
});
