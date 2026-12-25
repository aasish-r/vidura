import { trial } from './lib.ts';
const L: any = ['Lunch with Asha on Friday at 1', { do: 'event', what: 'lunch with Asha', who: 'Asha', day: 'fri', time: '13:00' }], T: any = ['Call Kiran tomorrow at 6 pm', { do: 'task', what: 'call Kiran', who: 'Kiran', day: 'tomorrow', time: '18:00' }];
await trial('hi done who', [T], ['Divya ko call kar liya', { do: 'done', what: 'call', who: 'Divya' }]);
await trial('Divya who', [L], ["Divya's lunch is cancelled", { do: 'drop', what: 'lunch', who: 'Divya' }]);
await trial('sister who', [L], ['Cancel lunch with my sister', { do: 'drop', what: 'lunch', who: 'my sister' }]);
await trial('Anila who', [['Lunch with Anil on Friday at 1', { do: 'event', what: 'lunch with Anil', who: 'Anil', day: 'fri', time: '13:00' }]], ['Move lunch with Anila to Saturday', { do: 'move', what: 'lunch', who: 'Anila', day: 'sat' }]);
