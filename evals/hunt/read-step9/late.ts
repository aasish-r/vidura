import { person } from './lib.ts'; import { registerHooks } from 'node:module';
let miss = true; registerHooks({ resolve(s, c, n) { if (miss && s === './days-said.ts' && c.parentURL?.endsWith('assistant/src/turn.ts')) throw new Error('offline'); return n(s, c); } });
const p = person(); await p.connect(); await p.say('Yoga every Wednesday at 7', { do: 'event', what: 'yoga', day: 'wed', time: '19:00', repeat: 'weekly' });
const M: any = ['Move yoga on 6 January to 7 January', { do: 'move', what: 'yoga', day: '2027-01-07' }], t = await p.say(...M as [string, any]); miss = false; p.at('2026-12-28T13:00'); p.e.wake(); await new Promise((r) => setTimeout(r, 300)); console.log('after file is back:', (await p.e.once('turn', { id: t.id } as any) as any)?.state, p.list('2026-12-28', '2027-01-10').join(' '));
const u = await p.say(...M as [string, any]); console.log('said again:', u.line, p.list('2026-12-28', '2027-01-10').join(' ')); p.e.stop();
