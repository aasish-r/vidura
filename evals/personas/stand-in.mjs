// Nobody at the other end: what the one reader would answer to a few sentences, written down by hand. For rehearsals, which cost nothing. Everything else becomes one task called "Something".
import http from 'node:http';

const on = (day, n) => new Date(Date.parse(`${day}T00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const KNOWN = {
  'Paid 340 at the canteen': () => ({ do: 'spend', sum: '340', what: 'Canteen' }), 'Paid 20 for tea': () => ({ do: 'spend', sum: '20', what: 'Tea' }),
  'Remind me to water the plants every day at 07:30': () => ({ do: 'task', what: 'Water the plants', every: 'day', time: '07:30' }), 'Remind me to water the plants tomorrow at 09:00': (d) => ({ do: 'task', what: 'Water the plants', day: on(d, 1), time: '09:00' }),
  'Remind me to ring the plumber tomorrow': (d) => ({ do: 'task', what: 'Ring the plumber', day: on(d, 1) }), 'Remind me to pay the rent': () => ({ do: 'task', what: 'Pay the rent' }),
  'Add milk to our list': () => ({ do: 'task', what: 'Buy milk', shared: { how: 'put', with: 'our', things: ['Milk'] } }), 'Add bulbs to our list': () => ({ do: 'task', what: 'Buy bulbs', shared: { how: 'put', with: 'our', things: ['Bulbs'] } }), 'Add garbage bags to our list': () => ({ do: 'task', what: 'Buy garbage bags', shared: { how: 'put', with: 'our', things: ['Garbage bags'] } }),
};
/** `body`: what the relay asks. Back comes a whole answer, as the service gives it. */
export function answers(body) {
  const asked = body.messages.map((m) => (typeof m.content === 'string' ? m.content : m.content.map((c) => c.text ?? '').join('\n'))).join('\n'), said = /(?:^|\n)said: (.*)/.exec(asked)?.[1].trim() ?? '', today = /\d{4}-\d\d-\d\d/.exec(asked)?.[0] ?? '2027-01-01', act = Object.hasOwn(KNOWN, said) ? KNOWN[said](today) : { do: 'task', what: 'Something' };
  return { id: 'msg_stand_in', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', stop_sequence: null, content: [{ type: 'text', text: JSON.stringify({ acts: [{ medicine: 'no', ...act }], sure: true }) }], usage: { input_tokens: 500, output_tokens: 60, cache_read_input_tokens: 2000, cache_creation_input_tokens: 0 } };
}
/** The same behind an address, for `stage.mjs --model`. */
export const serve = () => new Promise((yes) => { const s = http.createServer((q, r) => { let t = ''; q.on('data', (d) => { t += d; }); q.on('end', () => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(answers(JSON.parse(t)))); }); }); s.listen(0, '127.0.0.1', () => yes({ at: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() })); });
