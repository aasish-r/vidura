// node talk.mjs <folder> <file>: each line is one life, steps split by " > ", "@16:00 words" moves the clock, "#key" taps a button by its place. Shows what is said and what rings.
import { readFileSync } from 'node:fs'; const { createEngine } = await import(process.argv[2] + '/packages/engine/src/host.ts');
const wall = (ms) => new Date((typeof ms === 'number' ? ms : Date.parse(ms)) + 5.5 * 36e5).toISOString().slice(5, 16).replace('T', ' ');
for (const l of readFileSync(process.argv[3], 'utf8').split('\n').filter(Boolean)) {
  let now = Date.parse('2026-12-23T15:26:00+05:30'), t; const out = [], e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone', ring: 'yes' }), relay: async () => { throw new Error('off'); } });
  try { await e.run({ do: 'connect', source: 'model', on: false });
    for (let s of l.split(' > ')) { const m = /^@(\d\d:\d\d) /.exec(s); if (m) { now = Date.parse(`2026-12-23T${m[1]}:00+05:30`); e.tick(); s = s.slice(7); }
      if (s[0] === '#') { await e.run({ do: 'choose', turn: t.id, key: t.question.options[+s.slice(1)].key }); t = await e.once('turn', { id: t.id }); } else t = await e.say(s); await e.idle(); t = await e.once('turn', { id: t.id });
      out.push(`   "${s}" [${t.state}] ${t.line ?? ''}${t.question ? ` ?${t.question.text} [${t.question.options.map((o) => o.label).join('/')}]` : ''}`); }
    let a; const stop = e.agenda((x) => { a = x; }); await new Promise((r) => setTimeout(r, 4)); stop?.();
    out.push('   RINGS ' + (a.entries.filter((x) => !x.after).slice(0, 5).map((x) => `${wall(x.at)} ${x.title}${/^(open|hour)/.test(x.id) ? ' (question)' : ''}`).join(' | ') || 'nothing'));
  } catch (x) { out.push('   CRASH ' + String(x).slice(0, 150)); } console.log(out.join('\n')); e.stop?.(); }
process.exit(0);
