// "Is it ok to take 3 at once?" names nothing. Without the thing there is nothing to weigh, and the thing may be a medicine. So the phone asks: "Of what?"
// No list of medicines settles this. These are the words that can stand in such a question and still name nothing: when nothing else is left, nothing was named.
import { latin } from '@vidura/core';

const words = (s: string) => new Set(s.trim().split(/\s+/));
const ALWAYS = 'ok okay pls please';
/** For each language: asking, taking and giving, small counts, "it" and "these", people without a name, and now or later. */
const EMPTY: Record<string, Set<string>> = Object.fromEntries(Object.entries({
  en: `dont don't doesnt doesn't wont won't cant can't shouldnt shouldn't leave wait another-day today's lets let's i im id ive me my we us our you your he him his she her they them their it its this that these those thing things one ones some any all both each other another more less
    can could should shud shall may might would will do does did is are was be been being have has had take taking taken took give giving gave given get getting pop swallow try trying need want use put let say yes no not nah or and but so if then than when while because as of to for from in on at with without up by about the a an
    fine alright safe allowed enough too much many few little bit bad good wrong better worth it's im just only also still again even maybe really very how what which there here
    first second last former latter either neither yep yeah nope
    once twice thrice time times together same go now today tonight tomorrow morning evening night day later early late already before after bed bedtime meal food eating
    zero two three four five six seven eight nine ten eleven twelve half halves quarter third double single couple dozen pair extra second full whole
    white blue pink red yellow green orange brown purple black round small big large tiny long strong stronger
    baby babies kid kids child children son daughter mother mom mum mummy amma ammi father dad papa daddy husband wife brother sister grandma grandpa nani dadi nana dada wala friend parents someone everyone old year years month months ka`,
  hi: `main mai mein me mujhe mujhko hum hame hume tum aap aapko woh wo voh vo usko use unko unhe isko ise inko inhe yeh ye yah in un is us ko ka ki ke se par pe tak aur ya to toh hi bhi na nahi nahin
    kya kaise kitna kitni kitne kab kaun sa si sahi theek thik accha acha safe hai hain ho hoga hogi tha thi raha rahi rahe chahiye sakta sakti sakte hu hun hoon
    le lu lun loon lena leni lene lo lelu leloon liya li kha khau khaun khalu khana khani kha pi piu du dun doon de dena deni dene dedu dedun khila khilau pila pilau kar karu karun karna
    rehne rahne chhod chhodu chhodun jane jaane doon haan han haa naa bol bolu bolun bolo bata batau bataun bolna batana pehla pehli doosra doosri dusra dusri pehla-wala
    ek do teen char chaar paanch panch chhe chhah saat aath nau das aadha aadhi aadhe dono double dugna zyada jyada kam bas thoda thodi itna itni itne sab poora poori pura puri baar saath sath dafa phir se ek
    tin sat ath ap mam han men saf dede abhi aaj kal raat subah shaam dopahar roz baad pehle khane sone wala wali wale waala waali safed neeli nili laal lal peeli chhoti choti badi bari gol
    baby bachcha bachche bacche bachchi beta beti bete amma ammi papa mummy maa bhai behen didi pati patni nani dadi`,
  es: `hago hacer hacerlo haces mejor dejo dejar dejarlo lo-dejo día dia otro-día espero esperar o u entonces bueno pues yo me mi mis tu te le les lo la los las un una uno unos unas el ella ellos nos se es son esta está estos estas este esto eso esos esas esa ese ya si sí no o y de del a al en con para por que qué cuánto cuántos cuántas cuanto
    puedo podría debo debería debe puede está bien mal mucho mucha muchos muchas demasiado demasiados demasiadas poco más mas menos otro otra otros otras seguro vale tomar tomarme tomarlo tomarla tomarlos tomarlas tomo tener dar darle darles darme doy dale coger usar
    dos tres cuatro cinco seis siete ocho nueve diez medio media mitad doble ambos ambas cada vez veces juntos juntas junto misma ahora hoy mañana noche antes después luego dormir comer
    bebé bebe niño niña hijo hija mamá mama papá papa madre padre abuela abuelo esposo esposa hermano hermana todo todos todas`,
  pt: `eu me meu minha te lhe lhes o a os as um uma uns umas ele ela eles elas nos se é e são está estes estas este esta isto isso esses essas esse essa já sim não nao ou de do da dos das ao à em no na com para pra por que quanto quantos quantas
    posso poderia devo deveria deve pode tá bem mal muito muita muitos muitas demais pouco mais menos outro outra outros outras seguro tomar tomá-lo tomo ter dar dou usar pegar
    dois duas três tres quatro cinco seis sete oito nove dez meio meia metade dobro ambos ambas cada vez vezes juntos juntas junto mesma agora hoje amanhã noite antes depois logo dormir comer
    bebê bebe criança filho filha mãe mae pai avó avô marido esposa irmão irmã tudo todos todas uma só`,
  fr: `je j me moi mon ma mes tu te il elle lui leur ils elles on nous vous le la les l un une des d de du en y ce c ça ca cet cette ces celui ceux celles est es suis sont ai a oui non ou et si à au aux avec pour par que qu quoi combien
    puis peux peut dois devrais doit pourrais faut bien mal trop beaucoup peu plus moins autre autres sûr prendre prends donner donne avoir utiliser
    deux trois quatre cinq six sept huit neuf dix demi demie moitié double chaque fois ensemble même temps coup maintenant aujourd'hui aujourd hui demain soir nuit matin avant après dormir manger ok-là
    bébé bebe enfant fils fille mère maman père papa mari femme frère sœur tout tous toutes`,
  de: `ich mir mich mein meine meinem meiner du dir er ihm sie ihr ihnen es wir uns der die das den dem ein eine einen einem einer davon dieser diese dieses diesen ist sind bin ja nein oder und wenn zu zum zur mit für von auf in an am im was wie viel viele wieviel
    kann könnte darf soll sollte muss okay gut schlecht zu mehr weniger noch andere anderen sicher nehmen nehme geben gebe haben habe brauchen brauche
    zwei drei vier fünf sechs sieben acht neun zehn halb halbe halben hälfte doppelt beide beiden jede mal einmal zweimal zusammen gleichzeitig auf jetzt heute morgen abend nacht vor nach dem schlafen essen dann
    baby kind sohn tochter mutter mama vater papa mann frau bruder schwester alle alles ganz ganze`,
  it: `io mi mio mia tu ti gli le lo la li l il i un uno una dei delle ne lui lei loro ci si è e sono questo questa questi queste quello quelli quelle sì no o se di del della a al alla in con per che cosa quanto quanti quante
    posso potrei devo dovrei deve può va bene male troppo troppi troppe tanto poco più piu meno altro altra altri altre sicuro prendere prenderne prenderli prenderle prenderlo prenderla prendo dare dargli darle dargliene darne do avere usare
    due tre quattro cinque sei sette otto nove dieci mezzo mezza metà doppio entrambi entrambe ogni volta volte insieme stessa ora adesso oggi domani stasera sera notte prima dopo dormire mangiare
    bambino bambina neonato figlio figlia mamma madre papà padre nonna nonno marito moglie fratello sorella tutto tutti tutte`,
  nl: `ik mij me mijn je jij jou hij hem zij ze haar het de een we wij ons dit dat deze die er is zijn ben ja nee of en als te van voor met op in aan wat hoeveel veel
    kan mag moet zou goed slecht meer minder nog andere anders veilig nemen neem innemen geven geef hebben heb nodig
    twee drie vier vijf zes zeven acht negen tien half halve helft dubbel beide elke keer tegelijk samen nu vandaag morgen vanavond avond nacht voor na het slapen eten
    baby kind zoon dochter moeder mama vader papa man vrouw broer zus alle alles hele`,
  id: `saya aku ku kamu anda dia mereka kami kita ini itu yang ada apa apakah adakah ya tidak nggak gak enggak atau dan kalau jika untuk ke di dari dengan pada berapa
    boleh bolehkah bisa bisakah harus haruskah sebaiknya aman apa baik lebih kurang lagi lain terlalu banyak sedikit cukup minum meminum makan ambil mengambil kasih beri memberi diberi pakai minumnya
    satu dua tiga empat lima enam tujuh delapan sembilan sepuluh setengah separuh dobel ganda keduanya setiap kali sekali sekaligus bersamaan bareng sekarang hari besok malam nanti pagi sebelum sesudah tidur
    bayi anak ibu mama bapak ayah papa nenek kakek suami istri kakak adik semua semuanya nya`,
  sw: `mimi nina ni wewe una yeye ana wao hii hizi hiki hivi hivyo hilo hayo hicho hao huyu ya za wa la cha vya kwa na au kama je ndiyo hapana si nini ngapi
    naweza ninaweza niweze inafaa sawa salama vizuri vibaya zaidi pungufu kidogo sana nyingi mengi nyingine tena kuchukua nichukue kumeza nimeze kutumia nitumie kunywa ninywe kumpa nimpe kupa kula nile
    moja mbili mawili miwili viwili tatu matatu vitatu nne manne tano sita saba nane tisa kumi nusu zote yote vyote mbilimbili kila mara pamoja wakati mmoja sasa leo kesho usiku asubuhi kabla baada kulala
    mtoto mama baba bibi babu mume mke kaka dada`,
  fil: `ako ko akin ikaw mo siya niya sila nila kami tayo ito nito iyan niyan iyon mga ang ng sa na ay ba po opo oo bang hindi o at kung para kay ni may ilan ilang ano
    pwede puwede pwedeng puwedeng dapat ayos okey ligtas mabuti masama sobra marami masyado maraming kaunti pa pang iba uminom inumin inom ko-inumin kunin kumuha bigyan ibigay magbigay
    isa isang dalawa dalawang tatlo tatlong apat lima anim pito walo siyam sampu kalahati kalahating doble pareho bawat beses sabay sabay-sabay ngayon bukas mamaya gabi umaga bago matulog kumain lahat
    baby bata anak nanay tatay mama papa lola lolo asawa kuya ate two three half`,
  tr: `ben bana benim sen sana o ona onu onlar bu bunu bunlar bunları bunlardan şu şunlar bir biri birini mi mı mu mü miyim mıyım muyum müyüm ve veya ya da ile için de ne kadar kaç evet hayır var yok
    olur mu sorun iyi kötü güvenli daha çok fazla az başka bir almak alabilir alsam alayım alıyorum içebilir içsem içeyim vermek verebilir versem vereyim yarım yarısı yarısını
    iki üç dört beş altı yedi sekiz dokuz on tane tanesini çift her ikisi defa kere kez aynı anda birlikte şimdi bugün yarın gece akşam sabah önce sonra uyumadan yemekten
    bebek bebeğe çocuk çocuğa oğlum kızım annem anneme babam babama eşim eşime hepsi hepsini`,
  // The languages of India beside Hindi, as they are typed in Latin letters and in their own. Short on purpose: when one of these questions is not caught here, the model says that nothing was named.
  ta: `idha idhu adha adhu ithu athu itha atha indha andha rendu renduma onnu naan enakku pannalama pannalaama panalama pannattuma vendama vendaama venam venum illa illaya edhu enna seiyalama sollalama sollattuma kudukkalama
    பண்ணலாமா வேண்டாமா வேணாமா செய்யலாமா சொல்லலாமா இதா அதா இது அது இதை அதை எது என்ன நான் அல்லது இல்லை இல்ல இல்லையா முதல் இரண்டாவது ஒன்று மற்றது`,
  te: `idi adi idhi adhi nenu cheyyala cheyala cheyyana cheyyali vadda voddha vaddha leka leda kavala teesukona teeskona cheppana ivvana first second okati rendu rendo
    ఇది అది ఇదా అదా నేను చేయాలా చేయనా వద్దా లేక లేదా చెప్పనా తీసుకోనా ఏది మొదటిది రెండోది`,
  kn: `idu adu idha adha naanu madla maadla madali maadali beda beda-na athava illa helala hella togolla ondu eradu
    ಇದು ಅದು ಇದಾ ಅದಾ ನಾನು ಮಾಡಲಾ ಮಾಡಲೇ ಬೇಡವಾ ಬೇಡವೇ ಅಥವಾ ಹೇಳಲಾ ತಗೊಳ್ಳಲಾ ಯಾವುದು ಮೊದಲನೆಯದು ಎರಡನೆಯದು`,
  ml: `ithu athu itho atho njan cheyyano cheyyatte venda vendayo venamo parayano parayatte edukkano onnu randu
    ഇത് അത് ഇതോ അതോ ഞാൻ ചെയ്യണോ ചെയ്യട്ടെ വേണ്ടയോ വേണോ പറയണോ എടുക്കണോ ഏത് ആദ്യത്തേത് രണ്ടാമത്തേത്`,
  bn: `eta ota ei oi ami nebo nibo korbo na naki kobo debo dibo bolbo ki hya ha konta prothom ditiyo
    এটা ওটা এই ওই আমি নেব নেবো করব করবো না নাকি দেব দেবো বলব বলবো কি হ্যাঁ কোনটা প্রথমটা দ্বিতীয়টা`,
  mr: `he te ha hi to ti mi karu gheu deu sangu ka ki kay hoy nako nahi pahila dusra pahili dusri
    हे ते हा ही तो ती मी करू घेऊ देऊ सांगू का की काय हो नको नाही पहिला दुसरा पहिली दुसरी`,
  gu: `aa te hu karu lau apu kahu ke nahi na ha kayu pahelu biju
    આ તે હું કરું લઉં આપું કહું કે નહીં ના હા કયું પહેલું બીજું`,
  pa: `eh oh main karan karaan lawan lavan devan kahan ja jaan na nahi haan pehla dooja
    ਇਹ ਉਹ ਮੈਂ ਕਰਾਂ ਲਵਾਂ ਦੇਵਾਂ ਕਹਾਂ ਜਾਂ ਨਾ ਨਹੀਂ ਹਾਂ ਕਿਹੜਾ ਪਹਿਲਾ ਦੂਜਾ`,
}).map(([k, v]) => [k, words(`${ALWAYS} ${v}`)]));

/** A small number, a half or a stand-in for a person names nothing. 5,000 is money, and money is a thing. */
const COUNT = /^(?:\d{1,2}(?:[.,]5)?|\d\/\d|[½¼¾⅓⅔]|\d{1,2}-\d{1,2}|\d{1,2}(?:x|st|nd|rd|th)|(?:P|N)\d{1,2}(?:'s)?)$/;
const split = (s: string) => latin(s).normalize('NFC').replace(/[’‘]/g, "'").match(/[\p{L}\p{M}\p{N}½¼¾⅓⅔][\p{L}\p{M}\p{N}'½¼¾⅓⅔]*(?:[/.,-]\d+)*/gu) ?? [];
/** Is every word of this one that names nothing, in one of these languages? The text comes with its names hidden. */
export const empty = (text: string): boolean => { const w = split(text); return Object.values(EMPTY).some((set) => w.every((x) => COUNT.test(x) || set.has(x.toLowerCase()) || set.has(x.toLowerCase().replace(/'\w*$/, '')))); };
/** "Make i do am abi make i leave am", in a language nobody here has words for: the same few small words said twice, with a different one between them. To do or to leave, and no word of what. */
export const leavesOpen = (text: string): boolean => { const w = split(text).map((x) => x.toLowerCase()), twice = new Set(w.filter((x, i) => w.indexOf(x) !== i)), once = w.filter((x) => !twice.has(x)); return w.length > 5 && twice.size > 1 && w.length - once.length >= 2 * once.length - 1 && once.length < 5 && w.every((x) => x.length < 6 && !/^[pn]\d/.test(x)); };
const MONEY = /[₹$€£]|\b(?:rs|rupees?|dollars?|euros?|pounds?|quid|bucks|shillings?|bob)\b/i, WORD = /\p{L}/u;

/** A choice that does not say what it is about. `what` and `gloss` are the reader's, `before` is the sentence before, and all come with names hidden. */
export function nameless(a: { what: string; gloss: string }, said: string, before = ''): boolean {
  if (MONEY.test(said)) return false;
  const own = a.gloss || a.what, held = `${before} `.toLowerCase(), carried = split(`${a.what} ${a.gloss}`).some((x) => x.length > 2 && !empty(x) && held.includes(x.toLowerCase()));
  // Nothing in the sentence: only the one before it can have named the thing. Else the reader found something, or found only "3 at once".
  return empty(said) ? !carried : Boolean(own) && empty(own) && !carried;
}
const ASKS = /[?？]\s*$|^\s*(?:should|shud|shall|can|could|may|is|are|do|would|kya|puedo|posso|kann|darf|soll|puis|je peux|est|boleh|bisa|apa|naweza|je|pwede|puwede|mag|kan|va bene|está|tá)\b|\b(?:kya|chahiye|sakt[aei]|mi|mı|mu|mü|ba|miyim|mıyım)\b/iu;
/** The same, before any model has been asked: it asks, it speaks of an amount, and nothing in it is a thing. */
export const asksOfNothing = (said: string): boolean => ASKS.test(latin(said)) && WORD.test(said) && !MONEY.test(said) && counts(said) && empty(said) && split(said).length > 1;
/** Does it speak of an amount? Then the question is "Of what?", and otherwise "What is it about?" */
export const counts = (said: string): boolean => split(said).some((x) => /\d|[½¼¾⅓⅔]/.test(x) && !/^[PN]\d/.test(x)) || /(?<!\p{L})(one|two|three|four|five|half|halves|double|twice|both|more|another|these|those|them|some|many|ek|do(?= (?:le|de|kha|aur|hi|ek|saath|sath|khila)\b)|teen|tin|chaar|aadh[aei]|dono|aur|inko|dos|tres|media|medio|mitad|dois|duas|três|meia|metade|deux|trois|demi|moitié|zwei|drei|halbe?n?|hälfte|due|tre|mezz[oa]|metà|prender\w+|twee|drie|halve|dua|tiga|setengah|mbili|tatu|nusu|dalawa\w*|tatlo\w*|kalahati\w*|iki|üç|yarı\p{L}*)(?!\p{L})/iu.test(latin(said));

/** Two of them, and neither has a name: "the first one or the other one", "eta nebo na ota". */
const PAIR = /(?<!\p{L})(?:first|second|other|former|latter|which|both|dono|pehl[aei]|doosr[aei]|dusr[aei])(?!\p{L})|(?<!\p{L})(?:this|yeh|ye|eta|ithu|idhu|idi|idu|eh)(?!\p{L}).+(?<!\p{L})(?:that|woh|wo|ota|athu|adhu|adi|adu|oh)(?!\p{L})|এটা.*ওটা|இது.*அது|ఇది.*అది|ಇದು.*ಅದು|ഇത.*അത/iu;
const YES = /(?<!\p{L})(?:say yes|yes|haan|haa|decir que sí|dizer sim|dire oui|ja sagen|dire di sì)(?!\p{L})/iu;
/** Which short question is asked back when nothing was named. */
/** They ask about doing it. "Bring it up or keep quiet", and whatever no word here is known of, is asked what it is about: that fits every one of them. */
const DOING = /(?<!\p{L})(?:do|go for|kar(?:un|oon|u|na|na|ein|en|lu|loon)?|hacer\p{L}*|hago|fazer|fa[cç]o|faire|fais|mach\p{L}*|tun|fare|faccio|pann\p{L}*|cheyy\p{L}*|maad\p{L}*|korbo)(?!\p{L})|செய்|చేయ|ಮಾಡ|করব|कर/iu, SPEAKS_UP = /(?<!\p{L})(?:bring|say|tell|mention|speak|talk|quiet|silent)(?!\p{L})/iu;
export const askBack = (said: string): 'whichTwo' | 'yesToWhat' | 'ofWhat' | 'doWhat' | 'whatAbout' => (PAIR.test(said) ? 'whichTwo' : YES.test(said) && !/(?<!\p{L})(?:no|nahi|na)(?!\p{L})/iu.test(said) ? 'yesToWhat' : counts(said) ? 'ofWhat' : DOING.test(said) && !SPEAKS_UP.test(said) ? 'doWhat' : 'whatAbout');
