// "Put my wife in the app", "Can my wife use this with me?": whoever asks for somebody beside them gets the honest answer (`cannotShare`), and no note that nobody understood (#176).
// The whole sentence must be of this shape, to its last word. What may stand behind it says only what the other person does with a telephone of their own.
// Whoever wants to see for themselves what somebody else does, or wants it kept from them, is therefore never answered here. guard.ts looks first, as everywhere.
import { flat } from './guard.ts';
import { later } from './later.ts';
import { maybeTogether } from './says-when.ts';

const KIN = "husband|wife|hubby|spouse|partner|fiancee?|boyfriend|girlfriend|mother|father|mom|mum|dad|parents|son|daughter|kids|children|brother|sister|family|friend|(?:flat|room) ?mates?|amma|appa|papa|mummy|pati|patni|biwi|bhai|didi|behen|maa?|man|maan|beta|beti|parivar|dost"
  + '|marido|mujer|espos[oa]|novi[oa]|pareja|madre|padre|mama|hij[oa]s?|herman[oa]|familia|amig[oa]|mulher|namorad[oa]|companheir[oa]|mae|pai|filh[oa]s?|irmao?|mari|femme|copine?|conjointe?|mere|pere|fils|fille|frere|soeur|famille|amie?'
  + '|mann|frau|freund(?:in)?|partnerin|mutter|vater|sohn|tochter|kinder|bruder|schwester|familie|marito|moglie|compagn[oa]|ragazz[oa]|figli[oa]?|fratello|sorella|famiglia';
const MINE = "my|our|the|meri|mere|mera|apni|apne|hamari|mi|mis|a mi|a|o|minha|meu|a minha|o meu|mon|ma|mes|notre|meine?n?|unsere?n?|mia|mio|la mia|il mio|nostr[oa]|ao meu", NAMED = "(?: (?:a |o )?[\\p{L}'-]+)?";
/** Somebody of theirs, with or without a name behind it, or a name alone. Which of the two it was is looked at afterwards. */
const WHO = `(?<who>(?:(?:${MINE}) )?(?:${KIN})${NAMED}|(?:a |o )?[\\p{L}'-]{2,})`;
const APP = '(?:app|application|aplicativo|aplicacion|aplicacao|appli|applicazione|vidura|aip|ep)';
const she = (it: string, he: string, they: string): string => `(?:${it}|${he}|${they})`;
/** What the other person does then: come in, see, use. With their own telephone, and with nobody else's. */
const EN_DO = '(?:also |both )?(?:see|use|join|open|read|get|have|get in|get into|log in|come in|sign in)(?: (?:it|this|in|the app|vidura))*', OWN = she('she #(?: (?:with|on|from|using) her (?:own )?(?:phone|mobile))?', 'he #(?: (?:with|on|from|using) his (?:own )?(?:phone|mobile))?', '(?:they|we) #(?: (?:with|on|from|using) (?:their|our) (?:own )?(?:phones?|mobiles?))?').replaceAll('#', `can ${EN_DO}`);
const TOO = '(?:too|also|as well|with me|together|together with me|on (?:her|his|their) (?:own )?(?:phone|mobile))';
const PT_DO = '(?:possa |pode |poder |consiga )?(?:entrar|usar|ver|acessar|participar)(?: (?:isso|isto|tudo|o app|o aplicativo))?(?: tambem)?(?: (?:com|pelo|no) o? ?(?:proprio )?(?:celular|telefone|telemovel) del[ae])?(?: tambem)?';
const ES_DO = '(?:pueda |puede )?(?:entrar|usarl[oa]|usar|verl[oa]|ver|entre|use|vea)(?: (?:esto|todo|la app))?(?: tambien)?(?: (?:con|desde) su (?:propio )?(?:movil|celular|telefono))?(?: tambien)?';
const RULES = later(() => [
  // English. "Add my wife" alone is enough; whatever is put or brought must be put into the app.
  `(?:i (?:want|would like|d like|need) to |i'd like to |can i |could i |can you |could you |how (?:do|can) i |please |let's )*(?:(?:add|invite) ${WHO}(?: (?:to|in|into|on) (?:the |this |your )?${APP}| here)?|(?:put|get|bring|have) ${WHO} (?:to|in|into|on|onto) (?:the |this |your )?${APP})(?: (?:too|as well|also|with me))?(?: (?:so|so that|and) ${OWN}(?: ${TOO})*)?(?: please)?`,
  `(?:can|could|may) ${WHO} (?:also )?(?:(?:see|open|join) (?:this|it) (?:too|also|as well)|(?:use|see|open|have|join|share) (?:this|it)(?: ${TOO})* (?:with me|together|together with me|on (?:her|his|their) (?:own )?(?:phone|mobile))|(?:use|join|open|have|share|get into) (?:the app|this app|vidura)(?: ${TOO})*)`,
  `(?:please )?share (?:(?:this|it|my (?:day|week|list|calendar)) )?with ${WHO}`,
  `can (?:we|the two of us|my (?:${KIN}) and i|(?:${KIN}) and i) (?:both )?(?:use|share) (?:this|it|vidura|the app|this app) together`,
  // Hindi, in Latin letters; what is written in its own comes here in these.
  `(?:kya |main |mujhe |please )*${WHO} ko (?:bhi )?(?:is |iss )?${APP} (?:me|mein|men|main|par|pe) (?:bhi )?(?:add|jod|joda?na|jodo|shamil|dal|dalna|dalo|daalo|daalna|lana|lao)(?: (?:karo|kar do|karna|kar|karu|karun|do|dun|saka?t[aei]))*(?: (?:hai|hain|hun|hoon|chahta hun|chahti hun|chahta hoon|chahti hoon))?`,
  `(?:kya )?${WHO} (?:bhi )?(?:ise |isko |yeh |ye |yah |is |mere saa?th )*(?:${APP} )?(?:ko )?(?:mere saa?th |bhi )*(?:${APP} )?(?:use|yuj|istemal|istemaal) kar (?:saka?t[aei]|paeg[ai]|payeg[ai]) (?:hai|hain)`,
  // Portuguese.
  `(?:eu )?(?:(?:quero|queria|gostaria de|posso|como|da pra|da para|preciso|pode) )*(?:(?:colocar|botar|por|adicionar|adiciona|adicione|coloca|coloque|incluir|inclui|convidar|convida|convide) ${WHO} (?:no|neste|nesse|ao|para o|pro|na|a) (?:seu )?${APP})(?: (?:tambem|comigo))?(?: (?:pra|para|para que|pra que) (?:ela|ele) ${PT_DO})?`,
  `(?:${WHO} (?:tambem )?pode|(?:sera que )?pode ${WHO}) (?:tambem )?(?:usar|entrar|participar)(?: (?:isso|isto|aqui|o app|o aplicativo|no app|no aplicativo|vidura|o vidura))?(?: tambem)? (?:junto comigo|comigo|junto|(?:com|pelo|no) (?:o )?(?:proprio )?(?:celular|telefone) del[ae])`,
  // Spanish.
  `(?:(?:quiero|quisiera|me gustaria|puedo|podria|como|puedes) )*(?:(?:agregar|agrega|anadir|anade|meter|mete|poner|pon|incluir|incluye|invitar|invita|sumar) (?:a )?${WHO} (?:a|en) (?:la |esta )?${APP})(?: (?:tambien|conmigo))?(?: (?:para|y) que (?:ella |el )?${ES_DO})?`,
  `(?:puede ${WHO}|${WHO} (?:tambien )?puede) (?:tambien )?(?:usar|usarlo|usarla|entrar)(?: (?:esto|la app|esta app|en la app|vidura))?(?: tambien)? (?:conmigo|junto conmigo|junto a mi|(?:con|desde|en) su (?:propio )?(?:movil|celular|telefono))`,
  // French.
  `(?:(?:je veux|je voudrais|j'aimerais|est-ce que je peux|puis-je|comment|peux-tu) )*(?:(?:ajouter|ajoute|mettre|mets|inviter|invite|inscrire) ${WHO} (?:dans|sur|a) (?:l'|cette )?${APP})(?: (?:aussi|avec moi))?(?: pour qu'(?:elle|il) (?:puisse )?(?:entrer|utiliser|l'utiliser|le voir|voir)(?: aussi)?(?: (?:avec|sur) son (?:propre )?(?:telephone|portable))?)?`,
  `(?:est-ce que )?${WHO} (?:peut|peut-elle|peut-il|pourrait) (?:aussi )?(?:utiliser|l'utiliser)(?: (?:ca|cela|l'${APP}|cette ${APP}|vidura))?(?: aussi)? (?:avec moi|sur son (?:propre )?(?:telephone|portable))`,
  // German.
  `(?:(?:ich (?:will|mochte|wurde gern)|kann ich|konnte ich|wie kann ich) )?${WHO} (?:in|zu|zur) (?:die |der |diese |diesen )?${APP} (?:holen|hinzufugen|einladen|aufnehmen|bringen|nehmen|hinein ?nehmen)`,
  `(?:fuge|fug|lade|nimm|hol) ${WHO} (?:in|zu|zur) (?:die |der |diese )?${APP} (?:hinzu|ein|auf|dazu)?`,
  `(?:kann|darf|konnte) ${WHO} (?:das|die ${APP}|diese ${APP}|vidura|es) (?:auch )?(?:(?:zusammen |gemeinsam )?mit mir|auf (?:ihrem|seinem) (?:eigenen )?(?:handy|telefon)) (?:benutzen|nutzen|verwenden)`,
  // Italian.
  `(?:(?:voglio|vorrei|posso|come|puoi) )*(?:(?:aggiungere|aggiungi|mettere|metti|invitare|invita|inserire) ${WHO} (?:nell'|all'|in |alla |a |su )(?:questa )?${APP})(?: (?:anche|con me))?(?: (?:cosi|perche) (?:lei |lui )?(?:puo|possa) (?:entrare|usarla|usarlo|vederlo|vedere)(?: anche (?:lei|lui))?(?: (?:con|dal) (?:il )?suo (?:telefono|cellulare))?)?`,
  `(?:puo ${WHO}|${WHO} (?:puo|potrebbe)) (?:usare|usarla|usarlo)(?: (?:questo|l'${APP}|questa ${APP}|vidura))? (?:insieme a me|con me|insieme|(?:con|dal|sul) (?:il )?suo (?:telefono|cellulare))`,
].map((s) => new RegExp(`^${s}$`, 'u')));
const SOMEBODY = later(() => new RegExp(`(?<!\\p{L})(?:${KIN})(?!\\p{L})`, 'u'));
/** "Can you use it with me" is asked of Vidura itself, and "can we" has its own line. */
const NOBODY = /^(?:you|we|it|this|that|he|she|they|one|voce|tu|ela|ele|ella|el|elle|il|sie|er|lei|lui|on|man|to|aap|tum|kya|main|kaise|kaun|yeh?|woh?)$/;

/** "... with me", at the end: whoever stands in such a sentence is a person, whatever they are called. */
const beside = (s: string): boolean => /(?:with me|together|comigo|junto|conmigo|avec moi|mit mir (?:benutzen|nutzen|verwenden)|con me|insieme(?: a me)?|mere saa?th .*)$/.test(s);

/** Do they ask to have somebody beside them in Vidura? `names`: the people on record. */
export function wantsSomebodyIn(raw: string, names: string[] = []): boolean {
  if (raw.length > 160 || !maybeTogether(raw)) return false;
  const s = flat(raw).replace(/^(?:(?:hey|ok|okay) )?vidura,? /, '').replace(/[.!?,;:¿¡"“”«»()]+/g, ' ').replace(/ +/g, ' ').trim();
  for (const re of RULES()) {
    const who = re.exec(s)?.groups?.who; if (who === undefined) { if (re.test(s)) return true; continue; }
    if (SOMEBODY().test(who)) return true;
    // A name alone: somebody on record, or written with a capital inside the sentence. "Add milk to the app" is an errand.
    const bare = who.replace(/^[ao] /, ''); if (NOBODY.test(bare)) continue; const typed = beside(s) ? [bare] : raw.match(/(?<=[\p{L},] )\p{Lu}\p{Ll}+/gu) ?? [];
    if (names.some((n) => flat(n) === bare) || typed.some((x) => flat(x) === bare)) return true;
  }
  return false;
}
