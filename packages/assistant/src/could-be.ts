// May words that nobody read be a task? The button "Make it a task" stands only where something in them says so. In doubt there is none: the words are kept anyway, and "Who is your father" is nothing to do (#77 c).
// It stands with the first page, so it brings none of the rules for reading along.
import { latinOf } from '@vidura/core';
import { reminds } from './remind.ts';

const bare = (s: string): string => latinOf(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PERSON = '(?:i|you|we|they|he|she|it|this|that|there|the|my|your|our|his|her|vidura)';
/** A question, by its first words or by a word that asks wherever it stands. */
const FIRST = new RegExp(`^(?:(?:so|and|but|ok|okay|hey|hi|hello|vidura|arre|arey|please|pls|bro|yaar|bhai) )*(?:who|whom|whose|whos|what|whats|when|where|wheres|why|how|hows|which|is|are|am|was|were|does|did|do (?:i|you|we|they)|(?:can|could|will|would|shall|should|may|have|has|had) ${PERSON}|quien|quienes|que|cual|cuando|donde|como|cuanto|cuantos|puedes|quem|qual|quando|onde|quanto|voce|qui|quoi|quel|quelle|quand|ou|pourquoi|comment|combien|est ce|peux|wer|wann|wo|warum|wieso|wie|welche[rs]?|ist|sind|kannst|hast|chi|cosa|quale|dove|perche|puoi)(?: |$)`);
const INSIDE = /(?:^| )(?:kya|kyu|kyun|kyon|kyoon|kaun|kon|kab|kahan|kahaan|kaise|kaisa|kaisi|kitna|kitne|kitni|kaunsa|kaunsi|enti|emiti|evaru|eppudu|ekkada|enduku|ela|enna|yaar|yaaru|eppo|eppodhu|enge|enga|epdi|eppadi|yen|enu|yavaga|yelli|hege|por que|est ce que)(?= |$)/, MARK = /[?？؟]/;
const LAUGHS = /(?:^| )(?:(?:ha){2,}h?|(?:he){2,}|(?:ja){2,}|l+o+l+|lmao|rofl|jk|joking|kidding|just a joke|mazaa?k)(?= |$)/, FACES = /[\u{1F600}-\u{1F606}\u{1F609}\u{1F61C}-\u{1F61D}\u{1F923}]/u;
/** Something is to be done: somebody should or must, or a word for doing it, in the languages we answer in. */
const MUST = /(?:^| )(?:should|must|needs?|needed|(?:have|has|had|got|gotta|wants?|ought|remember|supposed) to|todo|to do|let ?s|pending|overdue|due|deadline|hai karna|karna|karni|karne|karo|karenge|jaana|jana|lena|leni|dena|deni|laana|lana|bhejna|milna|bharna|bhar do|kar do|de do|le aana|chahiye|cheyali|cheyyali|kavali|vellali|konali|kattali|pannanum|seiyanum|vanganum|poganum|madbeku|beku|hogbeku|hay que|tengo que|tiene que|tenemos que|debo|debe|necesito|tenho que|tem que|preciso|devo|deve|il faut|je dois|on doit|besoin|muss|mussen|soll|sollte|brauche|devo|bisogna)(?= |$)/;
const DOING = /^(?:(?:please|pls|also|and|then|tomorrow|today|kal|aaj) )*(?:call|ring|phone|text|message|mail|email|write|send|post|reply|ask|tell|inform|invite|meet|visit|see|go|pick|drop|collect|fetch|bring|take|give|return|buy|get|order|book|pay|renew|cancel|check|fix|repair|clean|wash|iron|cook|make|prepare|pack|finish|complete|submit|sign|print|read|learn|study|practi[sc]e|find|look|plan|update|install|download|upload|register|apply|file|fill|water|feed|walk|do|start|stop|set|open|close|lock|charge|refill|change|replace|move|sell|throw|empty|sort|arrange|organi[sz]e|llamar|comprar|pagar|enviar|escribir|hacer|recoger|llevar|ligar|enviar|fazer|buscar|levar|appeler|acheter|payer|envoyer|faire|chercher|anrufen|kaufen|bezahlen|chiamare|comprare|pagare|mandare|fare|prendere) (?=\S)/, NATIVE = /करना|करनी|करने|कर दो|लेना|देना|जाना|लाना|भेजना|चाहिए|చేయాలి|కావాలి|వెళ్ళాలి|వెళ్లాలి|கட்ட வேண்டும்|வேண்டும்|செய்ய|ಮಾಡಬೇಕು|ಬೇಕು|ചെയ്യണം|വേണം|করতে হবে|কিনতে|કરવું|કરવાનું|ਕਰਨਾ|करायचे|करायचं|आणायचे/;
const ASKS_NATIVE = /क्या|कौन|(?<!\p{L})कब(?!\p{L})|कहाँ|कहां|क्यों|कैसे|कितन|ఎవరు|ఎప్పుడు|ఎక్కడ|ఎందుకు|ఎలా|ఏమిటి|யார்|எப்போது|எங்கே|ஏன்|எப்படி|என்ன|ಯಾರು|ಯಾವಾಗ|ಎಲ್ಲಿ|ಏಕೆ|ആര്|എപ്പോൾ|എവിടെ|എന്ത്|কে |কখন|কোথায়|কেন/u;

export function couldBeTask(said: string): boolean {
  const s = bare(said).replace(/['’]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim(); if (LAUGHS.test(s) || FACES.test(said)) return false;
  if (reminds(said) && !/^(?:did|when|what|why|which|how|who) /.test(s)) return true;
  if (MARK.test(said) || FIRST.test(s) || INSIDE.test(s) || ASKS_NATIVE.test(said)) return false;
  return MUST.test(s) || DOING.test(s) || NATIVE.test(said);
}
