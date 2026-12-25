// The three finds that hold up step 9, shortest form. OLD=1: the version that is online.
import { person } from './lib.ts';
const go = async (now: string, said: string, read: object, until?: string) => { const p = person('2026-12-28T10:00'); await p.connect(); await p.say('Yoga every Wednesday at 7 pm', { do: 'event', what: 'yoga', day: 'wed', time: '19:00', repeat: 'weekly', ...(until ? { until } : {}) }); p.at(now); const a = await p.say(said, read); console.log(`${now} "${said}" -> ${a.line ?? a.question?.text}\n   ${p.list('2026-12-28', '2027-02-10').join(' | ')}`); p.e.stop(); };
await go('2026-12-28T12:00', "Remove Wednesday's yoga from my calendar", { do: 'drop', what: 'yoga', day: 'wed' });
await go('2026-12-30T10:00', "Move Wednesday's yoga to Thursday", { do: 'move', what: 'yoga', day: 'thu' });
await go('2026-12-28T12:00', 'No yoga from February', { do: 'drop', what: 'yoga', day: '2027-02' }, '2027-01-10');
