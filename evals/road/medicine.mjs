// A medicine is a repeating task, and its acts are those of any task with `medicine` beside them (docs/decisions/255). The sets were written when they had names of their own: this gives an act the name that its set knows it by. It judges nothing.
const NAMES = { task: () => 'med_set', move: () => 'med_set', drop: (a) => (a.kind === 'missed' ? 'med_missed' : a.day || a.until ? 'med_skip' : 'med_stop'), done: (a) => (a.kind === 'doubt' ? 'med_doubt' : 'med_taken') };
export const asJudged = (acts) => acts.map((a) => (a.medicine === 'yes' && NAMES[a.do] ? { ...a, do: NAMES[a.do](a) } : a));
