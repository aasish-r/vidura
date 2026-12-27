// First sentences as people type them (#178): several things with commas between them, a thing with money that nobody can place, an errand that Vidura cannot run, and something that is only told. On the device alone.
// What is read is filed, and what is not is named. Nothing is guessed: "60k, half paid" stands in the person's words and is counted nowhere.
import { act, type Act } from './acts.ts';
import { cap, plainVoice } from './confirm.ts';
import { placesIn } from './days-said.ts';
import type { Answer, Hands } from './hands.ts';
import type { Voice } from './lines.ts';
import type { Mask } from './mask.ts';
import { shiftIn } from './misread.ts';
import { read } from './reader.ts';
import { seven } from './seven.ts';
import { nothing } from './shared.ts';
import { carryOut, namesOf, withWhen } from './turn.ts';
import { hoursIn } from './which.ts';

// en, hi, es, pt, fr, de, it
const MONEY = ['“{x}” is a note. I counted no money.', '“{x}” Notes mein hai. Paisa kahin nahi gina.', '«{x}» queda como nota. No conté ningún dinero.', '“{x}” fica como nota. Não contei nenhum dinheiro.', '« {x} » est une note. Je n’ai compté aucun argent.', '„{x}“ ist eine Notiz. Geld habe ich keines gezählt.', '«{x}» è una nota. Non ho contato denaro.'];
const LEFT = ['I did not understand “{x}”. It is a note.', '“{x}” samajh nahi aaya. Yeh Notes mein hai.', 'No entendí «{x}». Queda como nota.', 'Não entendi “{x}”. Fica como nota.', 'Je n’ai pas compris « {x} ». C’est une note.', '„{x}“ habe ich nicht verstanden. Es ist eine Notiz.', 'Non ho capito «{x}». È una nota.'];
const TOLD = ['I wrote that down under Notes.', 'Yeh Notes mein likh liya.', 'Lo anoté en Notas.', 'Anotei em Notas.', 'Je l’ai noté dans Notes.', 'Ich habe es unter Notizen aufgeschrieben.', 'L’ho scritto in Note.'];

const UNIT = String.raw`(?:rs\.?|inr|ksh|euros?|dollars?|pounds?|rupees?|bob|₹|€|£|\$)`, SUM = String.raw`(?:${UNIT} ?\d[\d,.]*(?: ?(?:k|l|lakhs?|lacs?|cr|crores?|thousand|hazaar))?|\d[\d,.]* ?(?:k|l|lakhs?|lacs?|cr|crores?|thousand|hazaar|${UNIT})|\d[\d,.]{2,})`, STATE = '(?:(?:half|fully|partly|partially|already|all|not(?: yet)?|deposit|advance|balance|rest|aadha|pura) ?)?(?:paid|unpaid|due|left|pending|owed|to pay|given|advance|deposit|diya|baki|baaki)';
const OF_MONEY = new RegExp(`^(?:${SUM}(?: ${STATE})?|${STATE}(?: ${SUM})?)$`, 'iu');
/** Vidura sends, books and orders nothing, and the answer says so (outward.ts). It is a thing to remember like any other. "Pay" stays out: a payment may be meant that was made. */
const ERRAND = /^(?:please )?(?:text|message|email|whatsapp|write to|reply to|book|order) (?!(?:id|no|number|cancel\p{L}*|status|refund|kiya|kar\p{L}*|is|was|came|has|arriv\p{L}*|from|about|me|you|it|that|them|him|her|book|club|shop|fair)(?!\p{L}))\p{L}[\p{L}\p{M}\p{N}'’ &-]{1,80}$/iu;
/** A piece that turns another one round, or leans on it. Then none of them is filed. */
const LEANS = /^(?:(?:an? )?(?:half|quarter)(?: an?| past| to)? (?:hours?|\p{L}+)$(?<!paid|due|left|pending)|(?:an? )?quarter$|(?:about |around |\p{L}+ |\d+ )(?:hours?|hrs?|minutes?|mins?)(?!\p{L}))|^(?:but|except|not|no|cancel|unless|if|only|instead|then|or|never|don['’]?t|wait|actually|sorry|maybe|because|so|lekin|magar|par|nahi|mat)(?!\p{L})|(?<!\p{L})(?:it|that|this|them|those|these|same|both|either)(?!\p{L})/iu;
/** Hindi, German and the rest begin with the same words and mean something else: "order cancel hua", "Text für die Karte". */
const FOREIGN = /[^ -~’]|(?<!\p{L})(?:k[aeio]|ko|se|mein|hai|hain|hua|hui|gay[aei]|kiya|karn[aei]|kholn[aei]|dena|bhejna|der|die|das|den|dem|schreiben|para|pour|per|una?)(?!\p{L})|\d{5}/iu;
/** How often, in more than the plain ways: the day that is read of it would be one of many (each-day.ts reads them, for a sentence of its own). */
const OFTEN = /(?<!\p{L})(?:weekdays?|weekends?|other|alternate|second|third|month|monthly|quarter|year|yearly|(?:mon|tues|wednes|thurs|fri|satur|sun)days|\d+ (?:days|weeks|months))(?!\p{L})/iu;
/** "Auto 90". A longer one with something behind it that nobody read may be a loan, or a thing that was not bought: "850 ki saree dekhi, li nahi". */
const BARE_SUM = /^\p{L}+ \d[\d,.]*$/u;
const STORY = /^(?:(?:today|yesterday|last (?:week|month|year|summer|autumn|winter|spring)),? )?(?:i|we) (?:planted|sowed|harvested|saw|met|visited|watched|read|baked|cooked|painted|walked|swam|hiked|sang|danced|enjoyed|loved|finished reading|learned|learnt)(?!\p{L})[^?"“”,;:₹€£$\d]{3,200}$/iu;

async function one(piece: string, h: Hands): Promise<Act | undefined> {
  const of = async (s: string) => { const r = await withWhen(read(s, { open: [], today: h.me.today, names: namesOf(h.me) }), s, h); return r && r.tier === 'pattern' && r.acts.length === 1 && !r.lost && !r.could && !r.both && !r.over && !r.dates && !r.doses ? r.acts[0] : undefined; };
  const shift = shiftIn(piece); if (shift && shift.words.length === piece.trim().length) return act('remember', { what: shift.words });
  if (OFTEN.test(piece)) return undefined; const a = await of(piece); if (a) return ['task', 'event', 'spend', 'track', 'note', 'goal'].includes(a.do) ? a : undefined;
  if (!ERRAND.test(piece) || FOREIGN.test(piece)) return undefined; const what = cap(piece.replace(/^please /i, '')), dated = placesIn(piece, h.me.today).places.length || hoursIn(piece).length; if (!dated) return act('task', { what });
  const b = await of(`Remind me to ${piece.replace(/^please /i, '')}`); return b?.do === 'task' ? { ...b, what: cap(b.what.replace(/ (?:for|on|at|by|in)$/i, '')) } : undefined;
}
export async function firstSaid(text: string, h: Hands, mask: Mask, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer | undefined> {
  const s = text.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, ''), quiet = plainVoice(v); if (/[?？\n"“”]/.test(s) || s.length > 300) return undefined;
  if (STORY.test(s)) return { ...nothing(keep), sent, line: seven(TOLD, quiet) };
  const pieces = s.split(/\s*[,;](?!\d)\s*(?:and (?=\p{L}))?/iu).filter(Boolean); if (pieces.length > 6 || pieces.slice(1).some((x) => LEANS.test(x))) return undefined;
  const acts = await Promise.all(pieces.map((x) => one(x, h))), read_ = acts.filter((x): x is Act => !!x), left = pieces.filter((_, i) => !acts[i]); if (!read_.length || !acts[0]) return undefined;
  const money = left.length > 0 && left.every((x) => OF_MONEY.test(x)) && read_.length === 1 && ['task', 'event'].includes(read_[0].do) && pieces.slice(1).length === left.length;
  if (!money && left.some((x) => /\d/.test(x) || x.split(' ').length < 2)) return undefined;   // a figure or a single word belongs to something that was read, and nobody knows to which
  if (left.length && acts.some((x, i) => x?.do === 'spend' && !BARE_SUM.test(pieces[i]))) return undefined;
  const rest = left.join(', '), notes = !left.length ? [] : [act('note', { what: money ? `${cap(read_[0].what)}: ${rest}` : cap(rest) })];
  const a = await carryOut({ acts: [...read_, ...notes], unsure: 'none' as const, tier: 'pattern' } as never, text, h, mask, v, keep, sent); if (!a.change && !a.question) return undefined;
  return left.length ? { ...a, line: [a.line, seven(money ? MONEY : LEFT, quiet, { x: money ? `${cap(read_[0].what)}: ${rest}` : rest })].filter(Boolean).join(' ') } : a;
}
