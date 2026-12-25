import { person } from './lib.ts';
async function run(moving: boolean, log = false) {
  const p = person('2026-12-30T10:00'); await p.say('Metformin at 8 am and 8 pm every day'); await p.connect(); let m = 0; const next = () => p.at(`2027-01-01T09:${String(moving ? m++ : 0).padStart(2, '0')}`); next();
  const f = () => p.list('2027-01-01', '2027-01-01').join(' ');
  const a = await p.say('Metformin le li', { do: 'done', what: 'Metformin' }); next(); await p.e.run({ do: 'undo', change: a.change! }); const b = f(); next();
  const d = await p.say('No Metformin next week', { do: 'drop', what: 'Metformin', day: 'next-week' }), c = f(); next(); await p.e.run({ do: 'undo', change: d.change! }); const z = f(); p.e.stop(); if (log) console.log(b, '|', d.line, '|', c, '|', z); return b === z;
}
for (const mv of [false, true]) { await run(mv, true); let bad = 0; for (let i = 0; i < 20; i++) if (!await run(mv)) bad++; console.log(mv ? 'moving clock' : 'one minute', 'undo wrong', bad, 'of 20'); }
