import { life } from './life.ts'; const nu = (o: any = {}) => life({ at: '2026-12-17T10:00', reads: {}, ...o }).start(), c0 = console.log, quiet = async (f: any) => { console.log = () => {}; try { return await f(); } finally { console.log = c0; } }, h = (s: string) => c0(`\n=== ${s}`); let l: any;
const tell = (l: any, said: string, ...acts: any[]) => quiet(() => l.as(said, ...acts)), rem = (l: any, said: string, what: string, who = '') => tell(l, said, { do: 'remember', what, who });
const ask = async (l: any, said: string, o: any = {}) => { const t: any = await quiet(() => l.as(said, { do: 'ask_known', ...o })); c0(`> ${said}   ${JSON.stringify(o)}\n     ${t.line ?? t.state}${t.lists?.length ? '\n     below: ' + t.lists.flatMap((x: any) => x.rows.slice(0, 5).map((r: any) => r.name)).join(' ; ') : ''}`); return t; }, step = () => { l.at(`2026-12-17T${10 + Math.floor(++k / 60)}:${String(k % 60).padStart(2, '0')}`); }; let k = 0;
const last = (x: any) => (x.line ?? x.question?.text ?? x.state);
const kept = (l: any, said: string) => quiet(() => l.as(said, { do: 'unclear' }));
const K = { what: 'allergic', who: 'Kiran' };
h('C the name with its ending'); for (const s of ['Kiranku kadalai othukkadhu', 'Kiranla nuts chalat nahi', 'Kirans Hals schwillt von Nüssen an', "Kiran'ın fıstığa hassasiyeti var", 'Kieran is allergic to nuts', 'Kiraan is allergic to nuts']) { l = await nu(); const t: any = await kept(l, s); c0('--', s, '|', t.state); await ask(l, 'What is Kiran allergic to?', K); }
process.exit(0);
