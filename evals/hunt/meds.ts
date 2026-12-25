import { life } from './life.ts'; const nu = (at = '2026-12-22T09:40') => life({ at, no: true }).start(), h = (s: string) => console.log(`\n=== ${s}`); let l: any, t: any;
h('1'); l = await nu(); await l.say('Take my tablet at 1:30 pm'); await l.rings(2); h('2'); l = await nu(); await l.say('Methotrexate tablet every two weeks at 9 pm'); await l.rings(6);
h('3'); l = await nu(); await l.say('Take Dolo at 9 pm for 10 nights'); await l.rings(6); h('3 by hand'); l = await life({ at: '2026-12-22T09:40', reads: {} }).start(); await l.as('Take Dolo at 9 pm for 10 nights', { do: 'track', what: 'Dolo', amount: '', day: 'today', time: '21:00', until: '2026-12-31', repeat: 'daily' }); await l.rings(4);
h('4'); l = await nu('2026-12-23T00:10'); await l.say('Take my tablet at 9 pm tonight'); await l.rings(3); h('4b'); l = await nu('2026-12-23T00:10'); await l.say('Remind me to call Asha at 9 am today'); await l.rings(3);
h('5'); l = await nu(); await l.say('Take my tablet at 1.30 pm'); h('6'); l = await nu(); await l.say('Take tablet at 9 pm in 3 days'); await l.rings(8);
h('7'); l = await nu(); await l.say('Take my BP tablet at 8 pm every day'); l.at('2026-12-22T20:10'); await l.say('I took my BP tablet'); await l.rings(2);
h('8'); l = await nu(); await l.say('Take Thyronorm at 8 pm every day'); l.at('2026-12-23T20:10'); await l.say('Take Thyronorm at 9 pm every day'); await l.rings(4);
h('9'); l = await nu(); await l.say('Take antibiotic at 9 am for 3 days'); l.at('2027-01-05T10:00'); await l.view('health'); await l.rings(2); h('10'); await l.say('Which medicines do I take?');
process.exit(0);
