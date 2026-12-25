import { person, trial } from './lib.ts';
const Y: any = ['Yoga every Wednesday at 7', { do: 'event', what: 'yoga', day: 'wed', time: '19:00', repeat: 'weekly' }], D = (w: string, m: any): any => [w, { do: 'drop', what: 'yoga', ...m }], M = (w: string, m: any): any => [w, { do: 'move', what: 'yoga', ...m }];
for (const [w, m] of [["Remove tomorrow's yoga from my calendar", { day: 'tomorrow' }], ['Cancel yoga on 6 January, I am starting a course', { day: '2027-01-06' }], ['No yoga this week, visitors from Pune', { day: 'this-week' }], ["Cancel next week's yoga, I am away from home", { day: 'next-week' }], ['No yoga on Wednesday, Amma comes from Pune', { day: 'wed' }]] as any) await trial('from is no cut', [Y], D(w, m), { to: '2027-01-29' });
await trial('Tuesday tomorrow', [Y], D("Take tomorrow's yoga from the calendar", { day: 'tomorrow' }), { later: '2027-01-05T10:00', from: '2026-12-28' });
// the lapse of a day at four, night of Wed to Thu
await trial('00:30 Thu, tomorrow', [Y], M("Move Wednesday's yoga to Friday", { day: 'fri' }), { later: '2026-12-31T00:30' });
await trial('fr mercredi on wed', [Y], M('Déplace le yoga de mercredi à vendredi', { day: 'fri' }), { later: '2026-12-30T10:00' });
await trial('de mittwoch on wed', [Y], M('Verschiebe Yoga von Mittwoch auf Freitag', { day: 'fri' }), { later: '2026-12-30T10:00' });
await trial('hi budhvar on wed', [Y], M('Budhvar ka yoga shukravar ko karo', { day: 'fri' }), { later: '2026-12-30T10:00' });
await trial('moved twice', [Y, M('Move yoga to Thursday', { day: 'thu' })], M("Move Thursday's yoga to Friday", { day: 'fri' }));
await trial('back', [Y, M('Move yoga to Thursday', { day: 'thu' })], M('Move yoga back to Wednesday', { day: 'wed' }));
await trial('fr negative', [Y], M('Déplace le yoga du 5 janvier au 7 janvier', { day: '2027-01-07' }));
await trial('it', [Y], M('Sposta lo yoga dal 6 gennaio al 7 gennaio', { day: '2027-01-07' }));
await trial('es primero', [Y], M('Mueve el yoga del 6 de enero al primero de febrero', { day: '2027-02-01' }), { to: '2027-02-10' });
await trial('fr 1er', [Y], M('Déplace le yoga du 6 janvier au 1er février', { day: '2027-02-01' }), { to: '2027-02-10' });
await trial('hi से', [Y], M('योग 6 जनवरी से 7 जनवरी को करो', { day: '2027-01-07' }));
await trial('en last', [Y], M('Move yoga on 27 January to Friday the 29th', { day: '2027-01-29' }));
await trial('en first of', [Y], M('Move yoga on 27 January to the first of February', { day: '2027-02-01' }), { to: '2027-02-10' });
await trial('Move + reason date', [Y], M('Move yoga to Thursday 31 December, Wednesday is Arjun\'s birthday', { day: '2026-12-31' }));
