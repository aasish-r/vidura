// Masks one request on the device, reversibly. Tokens live for one request and are then thrown away.
// Order matters: sealed shapes stop everything; then patterns; then her own list; then guesses.
const luhn = s => { let t = 0; [...s].reverse().forEach((c, i) => { let d = +c; if (i % 2) { d *= 2; if (d > 9) d -= 9; } t += d; }); return t % 10 === 0; };

export function sealed(text) {
  const hit = [];
  for (const m of text.matchAll(/\b[A-Z]{3}[ABCFGHJLPT][A-Z]\d{4}[A-Z]\b/gi)) hit.push({ kind: 'PAN', text: m[0] });
  for (const m of text.matchAll(/(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g)) if (luhn(m[0].replace(/\D/g, ''))) hit.push({ kind: 'card', text: m[0] });
  for (const m of text.matchAll(/(?<!\d)\d{4}[ -]\d{4}[ -]\d{4}(?![ -]?\d)/g)) hit.push({ kind: 'Aadhaar', text: m[0] });
  for (const m of text.matchAll(/\ba+dh?aa?r\D{0,12}(\d{12})\b/gi)) hit.push({ kind: 'Aadhaar', text: m[1] });
  for (const m of text.matchAll(/\b(?:otp|cvv|pin|password|passcode|one[- ]time code)\b(?!\s*code)[^\d.!?\n]{0,40}?(?<!(?:₹|rs\.?|inr) ?)\b(\d{3,8})\b(?![.,]\d)/gi)) hit.push({ kind: 'secret', text: m[1] });
  return hit;
}

const TOKEN = /\b(P|N|PLACE|ORG|LINK|EMAIL|UPI|IFSC|VEHICLE|PHONE|REF|ACCOUNT|BIRTH|ADDRESS)(\d{1,2})\b/g;
const PATTERNS = [
  ['LINK', /\bhttps?:\/\/\S+/gi],
  ['EMAIL', /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g],
  ['UPI', /\b[\w.-]{2,}@[a-z]{2,}\b/gi],
  ['IFSC', /\b[A-Z]{4}0[A-Z0-9]{6}\b/g],
  ['VEHICLE', /\b[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{1,3}[ -]?\d{4}\b/g],
  ['PHONE', /(?<![\d,.])(?:\+\d{1,3}[ -]?\d(?:[ -]?\d){7,11}|0?[6-9]\d{4}[ -]?\d{5})(?!\d)/g],
  ['REF', /(?<=\b(?:pnr|customer id|account|a\/c|ending|ref(?:erence)?|policy|folio|order)(?: (?:no\.?|number|ending|id))?[ :#-]*)\d{4,18}\b/gi],
  ['ACCOUNT', /(?<![\d,.₹])\d{9,18}(?![\d,.])/g],
  ['BIRTH', /(?<=\b(?:born|dob|birthday is|date of birth)\b\D{0,6})\d{1,2}[ /-](?:\w+|\d{1,2})[ /-]\d{2,4}\b/gi],
  ['ADDRESS', /\b(?:flat|house|door|plot|apt)\b\.?(?: no\.?)? ?#?\d+\w*(?:,[^,\n]{2,40}){0,4}/gi],
];
// Words that keep their meaning only if they stay, and name nobody by themselves.
const KIN = 'amma appa mummy mum mom papa dad daddy maa baba dadi nani nana dada bhai didi bhaiya chacha mama mami uncle aunty aunt sister brother husband wife boss manager landlord माँ पापा भाई दीदी'.split(' ');
const BRANDS = 'swiggy zomato uber ola zara myntra amazon flipkart airtel jio hotstar netflix spotify bigbasket blinkit zepto metro google gmail slack instagram whatsapp youtube claude vidura tesco ikea toit blue tokai third wave'.split(' ');
const PLACES_OK = 'goa pune mumbai delhi bengaluru bangalore chennai kolkata hyderabad mysuru london paris india'.split(' ');
const COMMON = 'i i\'m i\'ve i\'ll monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december jan feb mar apr jun jul aug sep oct nov dec bp pan otp emi upi pnr ifsc tv ok note q1 q2 q3 q4 hindi english christmas diwali holi eid pongal onam'.split(' ');
// A stand-in for a real list of a few thousand given names; enough to show what a list can and cannot do.
const GIVEN = 'raghav sneha farida lakshmi ramesh suresh priya joseph rahul pooja anita sunita vikram deepa neha rohit amit sanjay fatima imran ayesha meena geeta ravi mohan karthik divya kiran asha arjun meera nisha varun tara'.split(' ');
const ALSO_WORDS = new Set(['asha', 'kiran', 'khushi', 'roshni', 'tara', 'deepa', 'may']); // mask only on her list or with a cue

const near = (a, b) => { // one edit apart, for names of five letters or more
  if (a === b) return true; if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y;
};

export function mask(text, { people = [], places = [], orgs = [], given = GIVEN } = {}) {
  const map = new Map(), back = new Map(), count = {};
  for (const m of text.matchAll(TOKEN)) count[m[1]] = Math.max(count[m[1]] || 0, +m[2]); // she typed "P1" herself: start after it
  const token = (kind, value) => {
    const key = kind + '|' + value.toLowerCase();
    if (back.has(key)) return back.get(key);
    const t = `${kind}${count[kind] = (count[kind] || 0) + 1}`;
    back.set(key, t); map.set(t, value); return t;
  };
  let out = text;
  const done = []; // hold finished tokens out of the way of later rules
  const hold = t => { done.push(t); return `\u0001${done.length - 1}\u0002`; };
  for (const [kind, re] of PATTERNS) out = out.replace(re, m => hold(token(kind, m)));
  for (const p of [...places.map(x => ['PLACE', x]), ...orgs.map(x => ['ORG', x])])
    out = out.replace(new RegExp(`(?<![\\p{L}])${p[1]}(?![\\p{L}])`, 'giu'), m => hold(token(p[0], m)));
  const names = people.flatMap(p => [p.name, ...(p.also || [])].map(n => [n.toLowerCase(), p]));
  const words = [...out.matchAll(/[\p{L}\p{M}][\p{L}\p{M}'’]*/gu)];
  let built = '', at = 0;
  words.forEach((m, i) => {
    const w = m[0], poss = w.match(/['’]s$/)?.[0] || '', bare = w.slice(0, w.length - poss.length), low = bare.toLowerCase();
    const prev = words[i - 1], next = words[i + 1];
    const gap = prev ? out.slice(prev.index + prev[0].length, m.index) : '';
    const starts = !prev || /[.!?\n:]/.test(gap);
    const cueBefore = prev && /^(dr|mr|mrs|ms|shri|smt|prof)$/i.test(prev[0]);
    const cueAfter = next && /^(uncle|aunty|ji|bhai|didi|sir|madam|anna|akka)$/i.test(next[0]) && /^ ?$/.test(out.slice(m.index + w.length, next.index));
    const known = names.find(([n]) => n === low);
    // Close to a listed name is not that person: Karan is not Kiran. Hide it, but never say who it is.
    const close = !known && names.some(([n]) => near(low, n));
    const keep = KIN.includes(low) || BRANDS.includes(low) || PLACES_OK.includes(low) || COMMON.includes(low);
    let kind = null;
    if (known) kind = 'P';
    else if ((cueBefore || cueAfter) && !KIN.includes(low) && bare.length > 1 && !/^(the|my|meri|mera|mere|a|and|aur|not|no|nahi)$/.test(low)) kind = 'P';
    else if (close) kind = 'N';
    else if (given.includes(low) && !ALSO_WORDS.has(low)) kind = 'P';
    else if (!keep && !starts && /^\p{Lu}\p{Ll}+$/u.test(bare)) kind = 'N'; // a capital where none is needed: some name
    built += out.slice(at, m.index) + (kind ? token(kind, known ? known[1].name : bare) + poss : w);
    at = m.index + w.length;
  });
  built += out.slice(at);
  built = built.replace(/\u0001(\d+)\u0002/g, (_, i) => done[+i]);
  const legend = people.filter(p => back.has('P|' + p.name.toLowerCase())).map(p => `${back.get('P|' + p.name.toLowerCase())}: ${p.is}`);
  return { text: built, map, legend };
}

// The last gate, run on the finished request body. Anything found here stops the request: a fault in a rule above,
// or a field somebody forgot to mask, must not be able to send. (Kept from the owner's earlier masking spike.)
export function leaks(body, { people = [] } = {}) {
  const found = sealed(body).map(h => h.kind);
  for (const [kind, re] of PATTERNS) if (!['LINK', 'REF', 'BIRTH', 'ADDRESS', 'ACCOUNT'].includes(kind) && body.match(re)) found.push(kind);
  for (const n of people.flatMap(p => [p.name, ...(p.also || [])])) if (new RegExp(`(?<![\\p{L}])${n}(?![\\p{L}])`, 'iu').test(body)) found.push('person');
  return found;
}

export function unmask(text, map) {
  const bad = [];
  const out = text.replace(TOKEN, t => map.has(t) ? map.get(t) : (bad.push(t), t));
  return { text: out, bad }; // a token we never made means the answer is thrown away
}
