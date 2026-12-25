import { person } from './lib.ts';
const tickOn = !process.env.FROZEN; let k = 0;
async function run(series: boolean) {
  const p = person('2026-12-30T10:00'); if (!series) await p.say('Metformin at 8 am and 8 pm every day'); await p.connect(); if (series) await p.say('Yoga every Friday at 8 am', { do: 'event', what: 'yoga', day: 'fri', time: '08:00', repeat: 'weekly' });
  let m = 0; const next = () => { if (tickOn) p.at(`2027-01-01T09:${String(m++).padStart(2, '0')}`); }; p.at('2027-01-01T09:00');
  const w = series ? 'yoga' : 'Metformin', f = () => p.list('2027-01-01', '2027-01-01').join(' '), out = [f()];
  next(); const a = await p.say(series ? 'Yoga done' : 'Metformin le li', { do: 'done', what: w }); out.push(f()); next(); await p.e.run({ do: 'undo', change: a.change! }); out.push(f());
  next(); const b = await p.say(`No ${w} today`, { do: 'drop', what: w, day: 'today' }); out.push(`${b.line} ${f()}`); next(); if (b.change) await p.e.run({ do: 'undo', change: b.change }); out.push(f()); p.e.stop(); return out;
}
for (let i = 0; i < 6; i++) { const o = await run(false); console.log(o[2] === o[4] ? 'same' : 'DIFFERS', i ? '' : o.join('\n   ')); }
