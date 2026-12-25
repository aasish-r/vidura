import { person } from './lib.ts';
const Y: any = ['Yoga every Wednesday at 7', { do: 'event', what: 'yoga', day: 'wed', time: '19:00', repeat: 'weekly' }], U: any = ['Yoga every Wednesday at 7 until 10 January', { do: 'event', what: 'yoga', day: 'wed', time: '19:00', repeat: 'weekly', until: '2027-01-10' }], MW: any = ['Yoga every Monday and Wednesday at 7 pm', { do: 'event', what: 'yoga', day: 'mon', time: '19:00', repeat: 'weekly' }];
const D = (w: string, day = '', x: any = {}) => ['drop', w, { do: 'drop', what: 'yoga', day, ...x }], M = (w: string, day = '', x: any = {}) => ['move', w, { do: 'move', what: 'yoga', day, ...x }];
const mon = '2026-12-28T12:00', wed = '2026-12-30T10:00', wedLate = '2026-12-30T20:00';
const T: [any, string, any[]][] = [
 [Y, mon, D('Ab Wednesday ko yoga nahi hoga', 'wed')], [Y, mon, D('Ab 6 January ko yoga cancel karo', '2027-01-06')], [Y, mon, D('Ab budhvar ka yoga cancel karo', 'wed')], [Y, mon, D('Ab kal yoga nahi', 'tomorrow')],
 [Y, mon, D('El miércoles se cancela el yoga', 'wed')], [Y, mon, D('No, el miércoles se suspende el yoga', 'wed')], [Y, mon, D('Yoga nahi is week, Wednesday se exam hai', 'this-week')], [Y, mon, D('Wednesday se pehle yoga nahi', 'wed')], [Y, mon, D('Wednesday se Friday tak yoga nahi', 'wed')],
 [Y, mon, D('No yoga on Wednesday, I need a break from Monday', 'wed')], [Y, mon, D('No, take yoga off from Wednesday', 'wed')], [Y, mon, D('No yoga from Wednesday to Friday', 'wed')], [Y, mon, D('No yoga from 1 January to 10 January', '2027-01-01', { until: '2027-01-10' })], [Y, mon, D('No yoga from 1 to 20 January', '2027-01-01')], [Y, mon, D('No yoga from 4 to 20 January', '2027-01-04')], [Y, mon, D('No yoga from 1 January to 20 January', '2027-01-01')], [Y, mon, D('Kein Yoga vom 1. bis 10. Januar', '2027-01-01')], [Y, mon, D('Pas de yoga du 1 au 10 janvier', '2027-01-01')],
 [Y, mon, D('No yoga till next week', 'next-week')], [Y, mon, D('No yoga until 10 January', '2027-01-10')], [Y, mon, D('No yoga until February', '2027-02')], [Y, mon, D('Yoga 10 January tak nahi', '2027-01-10')], [Y, mon, D('Kein Yoga bis 10. Januar', '2027-01-10')], [Y, mon, D('No yoga before 10 January', '2027-01-10')],
 [Y, mon, M('Move yoga to Friday', 'fri')], [Y, mon, M('Wednesday ka yoga Friday ko karo', 'fri')], [Y, mon, M('Yoga Wednesday se Friday kar do', 'fri')], [Y, mon, M('Verschiebe Yoga von Mittwoch auf Freitag', 'fri')], [Y, mon, D('Sag das Yoga am Mittwoch ab', 'wed')], [Y, mon, D('Annule le yoga de mercredi', 'wed')], [Y, mon, D('Annulla lo yoga di mercoledì', 'wed')], [Y, mon, D('Cancela el yoga del 6 de enero', '2027-01-06')],
];
const DW: any = ['Walk every day at 7 pm', { do: 'event', what: 'yoga', day: '', time: '19:00', repeat: 'daily' }]; T.push([DW, mon, D('Cancel yoga on Wednesday to meet Amma Friday', 'wed')], [DW, mon, D('No yoga on 6 January, a dinner on 8 January', '2027-01-06')]);
for (const [setup, now, [, w, a]] of T) {
  let keys: (string | undefined)[] = [undefined], first = true, lines: string[] = [];
  for (let i = 0; i < keys.length; i++) {
    const p = person(mon); await p.connect(); await p.say(...setup as [string, any]); p.at(now); const f = () => p.list('2026-12-28', '2027-03-31'), b = f(), t: any = await p.say(w, a); let ch = t.change, lab = '';
    if (first) { lines.push(`${setup === Y ? 'W ' : setup === U ? 'U ' : 'MW'} ${now.slice(8)} "${w}" {${a.day}${a.time ? ' ' + a.time : ''}${a.until ? ' until ' + a.until : ''}} -> ${t.line ?? ''}${t.question ? ` ?${t.question.text}` : ''}`); if (t.question) keys = [undefined, ...t.question.options.map((o: any) => o.key)]; first = false; if (t.question && !t.change) { p.e.stop(); continue; } }
    if (keys[i]) { lab = t.question.options.find((o: any) => o.key === keys[i])?.label; const r: any = await p.e.run({ do: 'choose', turn: t.id, key: keys[i] } as any), q: any = await p.e.once('turn', { id: t.id } as any); ch = r.change ?? q?.change; lab = `[${lab}] ${q?.line ?? ''}`; }
    const c = f(), gone = b.filter((x: string) => !c.includes(x)), neu = c.filter((x: string) => !b.includes(x) && !x.endsWith('skipped')), s = (z: string[]) => z.slice(0, 5).map((x) => x.replace('Yoga@', '')).join(' ') + (z.length > 5 ? ` ..(${z.length})` : '');
    let un = ''; if (ch) { await p.e.run({ do: 'undo', change: ch }); if (f().join() !== b.join()) un = ' UNDO DIFFERS'; } else if (gone.length) un = ' no change id'; lines.push(`     ${lab} -${s(gone) || 'none'}${neu.length ? ' +' + s(neu) : ''}${un}`); p.e.stop();
  }
  console.log(lines.join('\n'));
}
