// Three questions about Vidura itself that got "You have not told me that" (#182): does somebody else see what I write, how do you know that, and who has not paid me.
// Each is known here by its whole sentence, and answered on the device. A sentence with anything more in it goes its usual way.
import { flat } from './guard.ts';
import { later } from './later.ts';
import { spoken, type Voice } from './lines.ts';
import type { Row } from './abroad.ts';
import { abroad } from './abroad.ts';

/** NOBODY WHO GREW UP WITH THESE LANGUAGES HAS READ THEM YET. Never "nobody sees it" alone: whoever holds the open device does, and what leaves it stands on the page that opens. */
export const OF_ME_LINES = {
  onlyYou: { en: 'Only you see what you write here, and whoever holds your device while it is open. What leaves this device, and when, stands here.', hi: 'Yahan likha hua sirf aap dekhte hain, aur woh jiske haath mein aapka khula device ho. Is device se kya aur kab bahar jaata hai, yahan likha hai.' },
  /** For somebody who shares something. */
  andGroups: { en: 'What you put into a group, its people see too.', hi: 'Jo aap kisi group mein daalte hain, use us group ke log bhi dekhte hain.' },
  fromYou: { en: 'I know only what you told me, handed me or let me read. What I know about you stands here, and where it came from.', hi: 'Mujhe sirf wahi pata hai jo aapne bataya, diya ya padhne diya. Aapke baare mein jo pata hai woh yahan hai, aur kahan se aaya, yeh bhi.' },
} as const satisfies Record<string, { en: string; hi: string }>;
export const OF_ME_FIVE: Record<keyof typeof OF_ME_LINES, Row> = {
  onlyYou: ['Lo que escribes aquí solo lo ves tú, y quien tenga tu dispositivo abierto en la mano. Aquí está qué sale de este dispositivo y cuándo.', 'O que você escreve aqui só você vê, e quem estiver com o seu aparelho aberto na mão. Aqui está o que sai deste aparelho e quando.', "Ce que vous écrivez ici, vous seul le voyez, avec quiconque tient votre appareil ouvert. Ce qui quitte cet appareil, et quand, se trouve ici.", 'Was du hier schreibst, siehst nur du, und wer dein Gerät offen in der Hand hat. Was dieses Gerät verlässt und wann, steht hier.', 'Quello che scrivi qui lo vedi solo tu, e chi ha in mano il tuo dispositivo aperto. Che cosa esce da questo dispositivo, e quando, è scritto qui.'],
  andGroups: ['Lo que pones en un grupo lo ve también su gente.', 'O que você põe em um grupo, as pessoas dele também veem.', 'Ce que vous mettez dans un groupe, ses membres le voient aussi.', 'Was du in eine Gruppe legst, sehen auch ihre Leute.', 'Quello che metti in un gruppo lo vedono anche le sue persone.'],
  fromYou: ['Solo sé lo que me has contado, me has dado o me has dejado leer. Lo que sé de ti está aquí, y de dónde viene.', 'Só sei o que você me contou, me deu ou me deixou ler. O que sei sobre você está aqui, e de onde veio.', "Je ne sais que ce que vous m'avez dit, donné ou laissé lire. Ce que je sais de vous se trouve ici, et d'où cela vient.", 'Ich weiß nur, was du mir erzählt, gegeben oder zu lesen erlaubt hast. Was ich über dich weiß, steht hier, und woher es kommt.', 'So solo quello che mi hai detto, dato o lasciato leggere. Quello che so di te è qui, e da dove viene.'],
};
export const sayOfMe = (key: keyof typeof OF_ME_LINES, v: Voice): string => spoken(abroad(OF_ME_FIVE, key, v.other) ?? OF_ME_LINES[key][v.lang === 'hi' && !v.other ? 'hi' : 'en'], {}, v);

const WHO = "(?:[\\p{L}'-]+ ){1,3}?", MINE = '(?:notes|words|records|things|entries|sentences|answers)';
/** `ask`: only with a question mark, because without one it tells something: "Julio ve esto". */
const SEES: [string, 'ask'?][] = [
  [`(?:so |and |but )?(?:does|do|can|could|will|would|is|are) ${WHO}(?:also |else |able to |going to |ever )*(?:see|sees|read|reads|know|look at|get) (?:what|everything|anything|all|the things|all that)(?: that)? i(?:'m| am|'ve| have)? (?:write|writing|written|wrote|type|typed|say|said|tell you|told you|put|enter|keep|note)(?: down)?(?: (?:in )?(?:here|this app|the app|vidura|to you|in this app|in the app))?`],
  [`(?:does|do|can|could|will) (?:any(?:one|body)|some(?:one|body)|other people|others|${WHO.slice(0, -1)})(?: else)? (?:see|read) (?:this|it|my ${MINE})(?: here)?`, 'ask'],
  [`who (?:else )?(?:can |could |will )?(?:sees?|reads?) (?:this|it|what i (?:write|say|type)(?: here)?|my ${MINE})(?: here)?`], ['is (?:this|it|what i (?:write|say)(?: here)?) (?:really )?private'],
  [`(?:kya )?${WHO}(?:bhi )?(?:dekh|padh|parh) (?:saka?t[aei]|leta|leti) (?:hai|hain) (?:jo|ki) (?:main|mai|me) (?:yahan |yaha )?(?:likhat[aei]|likhte|likht[ai]|kahat[ai]|kaht[ai]) (?:hu|hun|hoon)`], ["(?:main |mai )?(?:jo )?(?:main |mai )?(?:yahan |yaha )?(?:jo )?(?:likhta|likhti|likhati|likhata) (?:hu|hun|hoon) (?:woh |vo |use |usko )?(?:kaun|koi aur) (?:dekh|padh)(?:ata|ati|ta|ti)?(?: saka?t[ai])? (?:hai|hain)"], ['(?:kya )?(?:yeh |ye |yah |ise |isko )?(?:kaun|koi aur)(?: yeh| ye| yah| ise| isko)? (?:dekh|padh) saka?t[ai] (?:hai|hain)'],
  [`(?:${WHO})?(?:puede ver|puede leer|ve|lee|podra ver) (?:todo )?lo que (?:yo )?(?:escribo|digo|pongo|anoto|te cuento|te digo)(?: aqui)?`, 'ask'], ['quien (?:mas )?(?:puede ver|puede leer|ve|lee) (?:esto|lo que (?:yo )?escribo|mis notas)(?: aqui)?'], ['(?:alguien|nadie) (?:mas )?(?:puede ver|puede leer|ve|lee) esto(?: aqui)?', 'ask'],
  [`(?:${WHO})?(?:pode ver|pode ler|consegue ver|consegue ler|ve|le) (?:tudo )?o que (?:eu )?(?:escrevo|digo|falo|anoto|coloco|te conto)(?: aqui)?`, 'ask'], ['quem (?:mais )?(?:pode ver|pode ler|consegue ver|ve|le) (?:isso|isto|o que (?:eu )?escrevo|minhas notas)(?: aqui)?'], ['(?:alguem|mais alguem|ninguem) (?:mais )?(?:pode ver|pode ler|ve|le) (?:isso|isto)(?: aqui)?', 'ask'],
  [`(?:est-ce que )?${WHO}(?:voit|lit|peut voir|peut lire|peut-(?:il|elle) (?:voir|lire)|voit-(?:il|elle)) (?:tout )?ce que j'(?:ecris|note)(?: ici)?`, 'ask'], ["qui (?:d'autre )?(?:voit|lit|peut voir|peut lire) (?:ca|cela|ce que j'ecris)(?: ici)?"],
  [`(?:sieht|liest) ${WHO}was ich(?: hier)? (?:schreibe|sage|eintrage)`, 'ask'], [`(?:kann|darf) ${WHO}(?:sehen|lesen) was ich(?: hier)? (?:schreibe|sage|eintrage)`], [`kann ${WHO}(?:das|es)(?: hier)? (?:sehen|lesen)`, 'ask'], ['wer (?:sonst )?(?:sieht|liest|kann sehen|kann lesen) (?:das|was ich(?: hier)? schreibe)(?: hier)?'], ['wer (?:sonst )?kann das(?: hier)? (?:sehen|lesen)'],
  [`(?:${WHO})?(?:vede|legge|puo vedere|puo leggere) (?:tutto )?(?:quello che|cio che|cosa) (?:scrivo|dico)(?: qui)?`, 'ask'], ['chi (?:altro )?(?:vede|legge|puo vedere|puo leggere) (?:questo|quello che scrivo|cio che scrivo|cosa scrivo)(?: qui)?'],
];
const HOW: string[] = [
  '(?:and |but |wait )?how (?:do|did|could|can|would) you (?:even )?know(?: (?:that|this|it|all that|all this|about (?:that|this|it|me)))?', 'where (?:did|do) you (?:get|have|know) (?:that|this|it) from', 'where (?:does|did) (?:that|this|it) come from', 'who told you(?: (?:that|this|it|about (?:that|this|it)))?',
  '(?:yeh |ye |yah )?(?:tumhen?|tuma?ko|aa?pa?ko|aa?p ko|tujhe|vidura ko) (?:yeh |ye |yah )?kaise (?:pata|maloom|malum)(?: (?:hai|hua|chala|chal gaya))?', '(?:yeh |ye |yah )?(?:tum|aa?p) kaise jana?te (?:ho|hain)',
  '(?:y )?como (?:sabes|lo sabes|sabe|lo sabe)(?: (?:eso|esto|todo eso))?', 'de donde (?:sacas|has sacado|sacaste) (?:eso|esto)', 'quien te (?:lo )?(?:ha dicho|dijo|ha contado|conto)(?: eso| esto)?',
  '(?:e )?como (?:e que )?(?:voce |vc |tu )?(?:sabe|sabes|soube)(?: (?:disso|isso|disto|isto|de tudo isso))?', 'de onde (?:voce |vc )?tirou (?:isso|isto)', 'quem te (?:contou|disse)(?: isso)?',
  "comment (?:le savez-vous|savez-vous (?:ca|cela)|sais-tu ca|tu sais ca|vous savez ca|tu le sais|vous le savez)", "d'ou (?:sais-tu|savez-vous|tenez-vous|tiens-tu) (?:ca|cela)",
  '(?:und )?woher (?:weisst du|wissen sie|hast du|haben sie) (?:das|es)', 'wer hat dir das (?:gesagt|erzahlt)', '(?:e )?come (?:lo sai|fai a saperlo|sai questo|fai a sapere questo|lo sa)', 'chi te l\'ha detto',
];
const UNPAID: string[] = [
  "who (?:all )?(?:still )?(?:has|have|had|did|hasn't|haven't|didn't)(?: (?:still|not|yet))*(?: (?:paid|pay|payed))(?: me)?(?: back)?(?: yet| so far)?", 'who (?:all )?(?:still )?(?:has|have|needs|is yet) (?:yet )?to pay(?: me)?(?: back)?', 'who (?:all )?(?:still )?owes? me(?: (?:any |some )?money| anything| what| how much)?',
  '(?:mujhe |mere )?(?:kis|kin)(?:ne|hone|honne)? (?:mujhe |mere |abhi tak |ab tak )*(?:paise |paisa )?nahin? (?:diye|diya|lautaye|chukaye)(?: (?:hai|hain))?', '(?:mujhe )?(?:kisse|kis se|kinse|kin se) (?:mujhe )?(?:paise |paisa )(?:lene|lena) (?:hai|hain)', 'mere paise kis(?:ke|ne|ko)? (?:paas |dene |baki |baaki )+(?:hai|hain)',
  'quien(?:es)? (?:todavia |aun )?no me (?:ha|han) pagado(?: todavia| aun)?', 'quien(?:es)? me deben?(?: (?:dinero|plata|algo))?', '(?:a )?quien(?:es)? (?:me )?faltan? (?:por )?pagar(?:me)?',
  'quem (?:ainda )?nao (?:me )?pagou(?: ainda)?', 'quem (?:ainda )?me deve(?: (?:dinheiro|algo))?', 'quem (?:ainda )?falta (?:me )?pagar',
  "qui ne m'a (?:pas encore|pas|toujours pas) (?:paye|rembourse)", "qui me doit(?: (?:de l'argent|quelque chose))?", 'wer hat (?:mich |mir |noch )*nicht (?:be|ge|zuruckge)zahlt', 'wer schuldet mir(?: noch)?(?: (?:geld|etwas|was))?', 'chi (?:ancora )?non mi ha (?:ancora )?(?:pagato|rimborsato)', 'chi mi deve(?: ancora)?(?: (?:dei )?soldi| qualcosa)?',
];
const whole = (all: string[]) => new RegExp(`^(?:${all.join('|')})$`, 'u'), RULES = later(() => ({ said: whole(SEES.flatMap(([s, ask]) => (ask ? [] : [s]))), asked: whole(SEES.map(([s]) => s)), how: whole(HOW), unpaid: whole(UNPAID) }));
export function asksOfMe(raw: string): 'sees' | 'how' | 'unpaid' | undefined {
  if (raw.length > 120) return undefined; const r = RULES(), s = flat(raw).replace(/^(?:hey |ok |okay )?vidura,? /, '').replace(/[.!?,;:¿¡]+/g, ' ').replace(/ +/g, ' ').trim();
  return (/[?？]\s*$/.test(raw) ? r.asked : r.said).test(s) ? 'sees' : r.how.test(s) ? 'how' : r.unpaid.test(s) ? 'unpaid' : undefined;
}
