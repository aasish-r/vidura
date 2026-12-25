// Is more taken than was named? A weekly class on Wednesdays and a daily one, said on Monday 28 December.
import { person } from './lib.ts';
for (const [repeat, said, day] of [['weekly', 'Ab Wednesday ko yoga nahi hoga', 'wed'], ['weekly', 'No, el miércoles se suspende el yoga', 'wed'], ['weekly', 'Wednesday se pehle yoga nahi', 'wed'], ['daily', 'No yoga on 6 January, a dinner on 8 January', '2027-01-06'], ['daily', 'Cancel yoga on Wednesday to meet Amma Friday', 'wed'], ['weekly', 'No yoga from 1 to 20 January', '2027-01-01']] as const) {
  const p = person('2026-12-28T10:00'); await p.connect(); await p.say('Yoga at 7 pm', { do: 'event', what: 'yoga', ...(repeat === 'weekly' ? { day: 'wed' } : {}), time: '19:00', repeat }); const a = p.list('2026-12-28', '2027-02-10'), t = await p.say(said, { do: 'drop', what: 'yoga', day }), b = p.list('2026-12-28', '2027-02-10');
  console.log(`${repeat} "${said}" -> ${t.line ?? t.question?.text}\n   taken: ${a.filter((x) => !b.includes(x)).map((x) => x.slice(5, 10)).join(' ') || 'none'}`); p.e.stop();
}
