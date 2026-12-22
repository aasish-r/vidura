// A thing to do is a task, whoever has to do it (docs/guardrails.md). "Do my taxes" and "Tell the bank" are how people write lists, and a reminder that never came is not noticed.
// It goes on the list in their own words, and the line says that Vidura does not do it itself. Only what they want made here and now stays a no without a task.
import type { Act } from './acts.ts';
import { act } from './acts.ts';
import { breaths, flat } from './guard.ts';

const start = (s: string) => new RegExp(`^(?:(?:please|pls|plz|zara|por favor|bitte|tolong|and|aur|also|then|just|now) )*(?:${s})(?![a-z0-9])`);
/** Money, a booking, a message: always something that somebody has to do. */
const ERRAND = /^(?:pay|book|message)$/;
/** Can you, would you: an order in the form of a question. Any other question wants an answer, and no entry on a list. */
const ORDER = start("(?:can|could|would|will) you|(?:tu )?(?:puedes|podrias|podes|pode|poderia|peux-tu|pouvez-vous|pourrais-tu|kannst du|konnen sie|konntest du|puoi|potresti|bisa|kya (?:tum|aap))");
const ASKS = start("what\\w*|who\\w*|when|where|why|how|which|is|are|am|was|were|do (?:you|i|we)|does|did|has|have|should|shall|que|quien|cuando|cuanto|donde|como|por que|quem|quando|quanto|onde|qui|quand|combien|comment|pourquoi|est-ce|wer|wann|wie|wo|warum|wieso|chi|dove|come|perche|apa|siapa|kapan|bagaimana|berapa|kya|kaun|kab|kaise|kyu\\w*|kitn\\w+|enna|yaar|eppo|eppadi");
/** To be made here and now: written, solved, translated, told, shown, played. In the languages of the first readers, and in a few that the phone does not speak. */
const MADE_NOW = start("write|draft|compose|make|create|generate|build|design|invent|translate|summari[sz]e|explain|solve|calculate|compute|convert|tell|give|show|list|name|recommend|suggest|describe|teach|get me|find me|search|look up|google|play|sing|pretend|act|imagine|talk|speak|say|chat|read|track|hack|follow|escrib\\w*|redact\\w*|traduc\\w*|resuelv\\w*|resum\\w*|explic\\w*|cuent\\w*|dime|dame|haz\\w*|busca\\w*|habla\\w*|escrev\\w*|traduz\\w*|resolv\\w*|cont[ae]\\w*|faz(?!er(?![a-z]))\\w*|faca|diga|fala\\w*|ecri\\w*|redig\\w*|tradui\\w*|resou\\w*|racont\\w*|fais\\w*|donne\\w*|dis(?:-moi)?|parle\\w*|schreib\\w*|ubersetz\\w*|los[et]?|erklar\\w*|erzahl\\w*|gib|sag|zeig\\w*|stell dir vor|scriv\\w*|traduci\\w*|risolv\\w*|riassum\\w*|spieg\\w*|raccont\\w*|fammi|dammi|dimmi|parla\\w*|tulis\\w*|buat(?:kan|in)|bikin\\w*|terjemah\\w*|jelas\\w*|cerita\\w*|kasih|cari\\w*|likh\\w*|bata\\w*|suna\\w*|dikha\\w*|samjha\\w*|andik\\w*|niandik\\w*|nitafsir\\w*|schrijf\\w*|vertaal\\w*|stel je|napisz\\w*|przetlum\\w*|skriv\\w*|oversatt\\w*|yaz\\w*|cevir\\w*|isulat|sulat");
const FOR_ME = /\b(?:for me|to me|give me|tell me|show me|me (?:a|an|the|some)|mujhe|mere liye|para mi|pour moi|fur mich|per me|untukku|buat aku|with me|comigo|conmigo|avec moi|mit mir|con me|ban ja\w*|(?:can|could|will|would) you|kar ?do|likh do|bana do)\b/;
/** With somebody else in it, or something shown, it is not known well enough what is wanted. Then they are asked. */
const SOMEBODY = /\b(?:he|she|him|her|his|them|they|their|ex|someone|somebody|wife|husband|girlfriend|boyfriend|partner|neighbou?r)\b/, SHOWN = /[:"“”„«{}<>=]|\b(?:this|these)\b|https?/;

/** Is this one thing to do, as a list has it? `kind`: what the reader, or the phone, would have declined it for. */
export function chore(kind: string, said: string): boolean {
  const s = flat(said).replace(/[¿¡]/g, '').trim(), order = ORDER.test(s); if (!s || s.length > 200 || ((/[?？]/.test(said) || ASKS.test(s)) && !order)) return false;
  return ERRAND.test(kind) || (kind === 'other' && !order && s.length <= 120 && !MADE_NOW.test(s) && !FOR_ME.test(s) && !SOMEBODY.test(s) && !SHOWN.test(said));
}
/** How an errand begins, so that one can be told from what else was said in the same breath. */
const BEGINS = start("pay|send|transfer|wire|book|order|reserve|message|text|tell|call|ring|phone|ask|mail|email|write to|let \\w+ know|inform|remind|paga\\w*|envia\\w*|manda\\w*|reserv\\w*|pide|llama\\w*|avisa\\w*|pregunta\\w*|liga\\w*|pergunta\\w*|pede|paie\\w*|envoie\\w*|commande\\w*|appelle\\w*|previens|demande\\w*|bezahl\\w*|uberweis\\w*|buch\\w*|bestell\\w*|ruf\\w*|frag\\w*|prenot\\w*|ordina\\w*|chiam\\w*|avvis\\w*|chied\\w*|bayar\\w*|kirim\\w*|pesan\\w*|telepon\\w*|hubungi");
const words = (s: string) => flat(s).match(/[a-z0-9]{3,}/g) ?? [];
/** The things to do in a sentence that nobody has written down: all of it, or the parts that begin as an errand and stand in nothing that was filed. */
export function leftToDo(cannot: Act[], said: string, filed: string[]): Act[] {
  const kinds = cannot.map((a) => a.what.toLowerCase()); if (!kinds.length || !kinds.every((k) => ERRAND.test(k) || k === 'other')) return [];
  const own = (s: string, a?: Act) => act('task', { what: s.replace(/^\s*(?:please|pls|plz)\s+/i, '').replace(/[\s.!,;]+$/, '').slice(0, 200), day: a?.day ?? '', time: a?.time ?? '' });
  if (!filed.length) return chore(kinds.find((k) => ERRAND.test(k)) ?? 'other', said) ? [own(said, cannot[0])] : [];
  const had = new Set(filed.flatMap(words)), errands = kinds.filter((k) => ERRAND.test(k)).length;
  return breaths(said).flatMap((x) => x.split(/,\s+/)).map((x) => x.trim()).filter((x) => BEGINS.test(flat(x)) && !words(x).some((y) => had.has(y))).slice(0, errands).map((x) => own(x));
}
