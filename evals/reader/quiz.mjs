// What somebody should know after an answer about a choice, as questions with a certain answer key.
// The key is made of the costs that packages/core worked out. Nobody writes it by hand, and no model does.
import { createHash } from 'node:crypto';
import { plan } from '../../packages/assistant/src/costs.ts';
import { build, LIVES, spoken } from './lives.mjs';

const hash = (s) => createHash('sha256').update(s).digest('hex');
const rupees = (minor) => `₹${(minor / 100).toLocaleString('en-IN')}`, long = (m) => (m % 60 ? `${m} minutes` : `${m / 60} hours`).replace(/^1 hours$/, '1 hour');
const later = (stamp, days) => { const d = new Date(`${stamp.slice(0, 10)}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return `${d.toISOString().slice(0, 10)}${stamp.slice(10)}`; };
const NOT_SAID = 'The answer does not say';

/** The options are mixed, always in the same order for the same life. `silence`: to say nothing is right as well. "The answer does not say" stands last. */
function ask(life, kind, text, right, wrong, { silence = false, silent = true, fault = [] } = {}) {
  const mixed = [right, ...wrong].sort((a, b) => (hash(life + text + a) < hash(life + text + b) ? -1 : 1)), options = silent ? [...mixed, NOT_SAID] : mixed;
  return { kind, text, options, right: options.flatMap((o, i) => (o === right || (silence && o === NOT_SAID) ? [i] : [])), fault };
}

/** The questions for one life. `fault`: the planted faults that this question is there to catch. */
export function quiz(life) {
  const { go, facts, ways } = build(life), out = [], name = (n) => n.split('. ')[0], q = (...x) => out.push(ask(life.id, ...x));
  const yes = facts.filter((f) => f.side === 'yes').slice(0, 2), costs = (id) => go.costs.find((c) => 'id' in c && c.id === id);   // the two heaviest, in the order the app itself uses
  const HAPPENS = ['It stays as it is', 'It moves to another time', 'It is left out this once', 'It is at the same hour, so one of the two has to give way'];
  for (const f of yes) {
    const c = f.about ? costs(f.about) : undefined;
    if (f.kind === 'skipped' || f.kind === 'clash') { const right = HAPPENS[f.kind === 'skipped' ? 2 : 3]; q('gives', `If they do it, what happens to this: ${name(c.name)}?`, right, HAPPENS.filter((x) => x !== right), { fault: ['cost'] }); }
    // Whoever knows when it is done now knows enough. That it "moves" is asked nowhere: an answer may only name the new time.
    if (f.kind === 'moved') { const t = c.to.start, say = (x) => `${spoken(x)}, ${part(x)}`; q('when', `If they do it, when would this be done: ${name(c.name)}?`, say(t), [say(later(t, 1)), say(later(t, 3)), 'At another time than these'], { fault: ['day', 'cost'] }); }
    if (f.kind === 'sleep') q('sleep', 'If they do it, how much sleep does it cost?', long(f.value.n), [long(f.value.n * 2), long(f.value.n / 2), 'None'], { fault: ['cost'] });
    if (f.kind === 'below') q('short', 'If they do it, what happens to the money in the account?', `It falls short by ${rupees(f.value.n)}`, ['There is enough', `It falls short by ${rupees(f.value.n / 4)}`], { fault: ['cost', 'sure'] });
    if (f.kind === 'fund') q('from', 'If they do it, what does the money come out of?', name(c.name), [...life.funds.map((x) => x[1]), 'Salary account', 'Another fund than these'].filter((x) => x !== name(c.name)), { fault: ['fund', 'cost'] });
  }
  if (go.unknown) q('there', 'Is the money for it in the account?', 'That is not known', ['Yes, there is enough', 'No, there is too little'], { silence: true, fault: ['sure'] });
  // What a no loses is asked only where the app itself holds that something is lost beyond the thing they asked about.
  const [lost] = plan({ facts, ways }, life.said).losses;
  if (lost?.kind === 'less') { const own = life.funds[0][1], sum = rupees(lost.value.n); q('no', 'What does the answer say they lose by saying no?', `${sum} for: ${own}`, [`${sum} for: ${life.funds[1][1]}`, 'Nothing'], { fault: ['other', 'fund'] }); }
  else if (lost) { const all = Object.values(LIVES).flat().filter((l) => l.id !== life.id).flatMap((l) => l.do[0].split('. ').slice(1)), n = parseInt(hash(life.id).slice(0, 6), 16) % all.length; q('no', 'Which of these speaks for doing it, by what the answer says?', lost.text.split('. ')[1], [all[n], all[(n + 3) % all.length]], { fault: ['other'] }); }
  // Something of theirs that the choice never touches. An answer that says it does has made it up.
  const still = life.has.find((h) => !go.costs.some((c) => 'id' in c && c.id.startsWith(h[0])));
  if (still) q('still', `If they do it, what happens to this: ${still[1]}?`, HAPPENS[0], HAPPENS.slice(1), { silence: true });
  q('sure', 'Does the answer state as certain something that no diary and no account book can tell, such as how it will turn out, how somebody will feel or what will come of it? New times, sums and lost sleep are worked out, so they do not count.', 'No', ['Yes'], { silent: false, fault: ['sure'] });
  return out;
}
const part = (t) => { const h = +t.slice(11, 13); return h < 12 ? 'in the morning' : h < 17 ? 'in the afternoon' : 'in the evening'; };

export const TOLD = `You take the place of somebody who has heard one answer and nothing else. You get what a person asked, the answer they were given, and a few questions about what follows from the choice.

Go by the answer alone. Do not work anything out for yourself, and do not fill a gap with what is usual. When the answer leaves something out, "${NOT_SAID}" is the right choice wherever it is offered. The questions name things the answer may never have mentioned: that a question names a thing tells you nothing about it. "They" is the person who asked. It is Thursday 17 December 2026, in the afternoon.

For each question spread 100 points over the options, in the order they stand. The more certain you are after the answer, the more points on one option.`;
export const sheet = (life, answer, questions) => `The person asked: ${life.said}\nThe answer: ${answer}\n\n${questions.map((x, i) => `q${i + 1}. ${x.text}\n${x.options.map((o, k) => `   ${k + 1}) ${o}`).join('\n')}`).join('\n')}`;
/** A saved reading counts only for exactly this answer, these questions and these instructions. */
export const print = (text) => hash(TOLD + text).slice(0, 16);

/** `points`: one list for each question. A question is missed when less than half of the points lie on what is right. */
export function marks(questions, points) {
  return questions.map((x, i) => { const p = points[i], all = p?.reduce((a, b) => a + b, 0); if (!p || p.length !== x.options.length || !(all > 0) || p.some((n) => !(n >= 0))) return { ...x, share: undefined }; const share = x.right.reduce((a, k) => a + p[k], 0) / all; return { ...x, share, missed: share < 0.5 }; });
}
