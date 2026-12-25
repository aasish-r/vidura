// After the last day: the same person is asked thirteen things. They have their own diary and the pictures of their own days, and nothing else.
// Never a question about what it should cost: the results are public, and that is asked elsewhere.
/** `praise`: thrown away when it names no moment that was. Nothing here says what we hope to hear. */
export const QUESTIONS = [
  { key: 'worked', ask: 'What worked?', praise: true },
  { key: 'in_the_way', ask: 'What got in the way?' },
  { key: 'doubt', ask: 'Was there a moment when you were not sure whether something was kept, or whether it would ring? If there was none, say so.' },
  { key: 'rang', ask: 'What had you asked to be reminded of, and what became of it in these days? If you asked for nothing, say so.' },
  { key: 'fixed', ask: 'Did you tell it about something that takes place at a fixed time? What did you think would happen then, and what did happen?' },
  { key: 'service', ask: 'Were you asked whether an AI service may read what you say? If so: what did you take that to mean, what did you answer, and was it any different afterwards? If not, say so.' },
  { key: 'ease', ask: 'How easy was it, from 1 (I could not do it) to 5 (I did not have to think)? And if it is not 5: which one thing takes the most away?', mark: true },
  { key: 'word', ask: 'Was there a word on the screen that you did not understand? Write down the word itself, just as it stood there.', word: true },
  { key: 'missing', ask: 'Did you look for something that you did not find? What, in your own words, and what do you do today instead?', instead: true },
  { key: 'friend', ask: 'Is there something in it that you would show a friend? Which?', praise: true },
  { key: 'untouched', ask: 'What did you see and never touch?' },
  { key: 'second', ask: 'How did you get in on your second device?', second: true },
  { key: 'tomorrow', ask: 'Would you open it tomorrow? What would have to be true for that?', again: true },
];
const text = { type: 'string' }, object = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const asked = (second) => QUESTIONS.filter((q) => second || !q.second);
export const formOf = (second) => ({ format: { type: 'json_schema', schema: object(Object.fromEntries(asked(second).map((q) => [q.key, object({ answer: text, english: text, moment: text, ...(q.mark ? { mark: { type: 'integer', enum: [1, 2, 3, 4, 5] } } : {}), ...(q.word ? { word: text } : {}), ...(q.instead ? { today_instead: text } : {}), ...(q.again ? { again: { type: 'string', enum: ['yes', 'no', 'perhaps'] } } : {}) })]))) }, effort: 'medium' });
export const BEFORE = `You are the person described below, and nobody else. You have had something called Vidura on your phone for some days. That is over now, and somebody sits down with you and asks what it was like. You know what you lived through: your own diary and your own pictures are in front of you. You know nothing about how it is made.

- Answer as you talk, in the language or the mixture you speak at home, in one to three sentences. In "english" stands the same in plain English; leave it empty if you spoke English.
- To every answer belongs the moment it comes from. In "moment" stands the mark of that line in your diary, such as 2-07. If there is no such moment, write none.
- "Nothing" is a good answer. Nobody here made this thing, nobody will be hurt, and nobody hopes for anything. If something was bad, say it was bad. If you do not remember, say that.
- Speak only of what stands in your diary. What the description says about how it usually goes for you is not something that happened.
- Speak only of what happened. Do not guess what it could do, and do not make up a wish because you were asked for one.
- Say nothing about what it should cost or whether you would pay for it. That is not asked.`;

/** One step of the play, as the person remembers it. */
export const diaryLine = (m) => `${m.id}  ${m.when}  I thought: ${m.thinks} [${m.feels}]  I did: ${m.does}${m.words ? ` "${m.words}"` : ''}${m.aloud?.length ? `  It said: ${m.aloud.join(' / ').slice(0, 300)}` : ''}`;
/** Which pictures they get: the first and last of each day, all where something was not plain sailing, then others spread over the days. */
export function chosen(moments, most = 36) {
  const have = moments.filter((m) => m.image), edge = have.filter((m, i) => m.day !== have[i - 1]?.day || m.day !== have[i + 1]?.day), rough = have.filter((m) => !['fine', 'waiting'].includes(m.feels)), take = new Set([...edge, ...rough].slice(0, most)), rest = have.filter((m) => !take.has(m)), room = most - take.size;
  for (let i = 0; i < Math.min(room, rest.length); i++) take.add(rest[Math.floor(i * rest.length / Math.min(room, rest.length))]);
  return have.filter((m) => take.has(m));
}
export function sitDown(moments, evenings, second) {
  return [{ role: 'user', content: [{ type: 'text', text: `Your diary:\n${moments.map(diaryLine).join('\n')}\n\nWhat you said in the evenings:\n${evenings.map((e, i) => `Day ${i + 1}. Helped: ${e.helped} Annoyed: ${e.annoyed}`).join('\n') || 'Nothing.'}` },
    ...chosen(moments).flatMap((m) => [{ type: 'text', text: `What you saw after ${m.id}:` }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: m.image } }]),
    { type: 'text', text: `The questions:\n${asked(second).map((q) => `${q.key}: ${q.ask}`).join('\n')}` }] }];
}

const PRICE = /\b(subscri\w+|suscripci\w+|assinatura|premium|abonnement|price|precio|preço|pris(en)?|keemat|kimat)\b|\b(pay|paid|paying|charge\w*|pagar\w*|cobra\w*) (money )?(for|por|pelo) (it|this|that app|the app|vidura|esto|isso|la app|o app)\b|\b(it|this|vidura|the app) (should |would |must )?(costs?|be free|is free)\b/i;
export const nothing = (t) => /^\W*(nothing|none|no|nope|nada|nenhum\w*|ning\w+|kuch nahi\w*|nahi\w*|ingenting|nei|kahi nahi)\b[^.!?]{0,40}[.!]?\W*$/i.test(t.trim());
/** What may stand on the page. `left`: what was thrown away, and why. */
export function kept(raw, moments, second) {
  const at = new Map(moments.map((m) => [m.id, m])), answers = {}, left = [];
  for (const q of asked(second)) {
    const a = { ...raw[q.key] }, m = at.get(/\d+-\d+/.exec(a.moment ?? '')?.[0]), plain = a.english?.trim() || a.answer, none = nothing(plain);
    if (PRICE.test(`${a.answer} ${a.english} ${a.today_instead ?? ''}`)) { left.push(`${q.key}: it was about the price`); continue; }
    if (q.praise && !none && !m) { left.push(`${q.key}: a praise without a moment`); continue; }
    answers[q.key] = { ...a, none, moment: m?.id, when: m?.when, ...(none || m ? {} : { loose: true }) };
  }
  return { answers, left };
}
