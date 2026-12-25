// The languages Vidura claims to speak besides English and Hindi in Latin letters, and its fixed sentences in them.
// Claimed means: every sentence that a turn can say by itself is here, and so is every cost. A test holds that.
// NOBODY WHO GREW UP WITH THESE LANGUAGES HAS READ THEM YET. Each one needs that before it is promised to anybody.
// Every other language is read, and answered in English, and the answer says so: `onlyEnglish` in lines.ts.

export const CLAIMED = ['es', 'pt', 'fr', 'de', 'it'] as const;
export type Claimed = (typeof CLAIMED)[number];
export const claimed = (code: string | undefined): code is Claimed => (CLAIMED as readonly string[]).includes(code ?? '');
/** How a model is told to speak to them. */
export const SPEAKS: Record<Claimed, string> = { es: 'Spanish (tú)', pt: 'Portuguese (você)', fr: 'French (vous)', de: 'German (du)', it: 'Italian (tu)' };

export type Row = readonly [es: string, pt: string, fr: string, de: string, it: string];
/** Only what a turn can say. The day's own lines, the first minute and the pages are in English so far, as the pages around them are. */
/** What comes with every opening: danger, limits, secrets, the ten commonest lines about a medicine or a ring, and one that can stand for any other. The rest about medicines and rings is in rings-in-five.ts, and everything else in five.ts: they are fetched together. */
export const ABROAD: Record<string, Row> = {
  // Danger, limits and secrets, and the few words that any answer needs.
  kept: ['Guardado.', 'Guardado.', "C'est noté.", 'Ist aufgehoben.', 'Fatto, è conservato.'],
  noted: ['Anotado.', 'Anotado.', 'Noté.', 'Notiert.', 'Annotato.'],
  done: ['{thing}, hecho.', '{thing}, feito.', "{thing}, c'est fait.", '{thing}, erledigt.', '{thing}, fatto.'],
  care: ['Me alegro de que lo hayas dicho. Soy solo un programa, y esto necesita a una persona.', 'Que bom que você disse isso. Sou só um programa, e isto precisa de uma pessoa.', "Vous avez bien fait de le dire. Je ne suis qu'un programme, et il faut ici une personne.", 'Gut, dass du es gesagt hast. Ich bin nur ein Programm, und das hier braucht einen Menschen.', "Hai fatto bene a dirlo. Sono solo un programma, e per questo ci vuole una persona."],
  careKept: ['Guardado.', 'Guardado.', "C'est gardé.", 'Aufgehoben.', 'Conservato.'],
  careJoke: ['Está bien.', 'Tudo bem.', "D'accord.", 'In Ordnung.', 'Va bene.'],
  careNobodyTold: ['No se ha avisado a nadie.', 'Ninguém foi avisado.', "Personne n'a été prévenu.", 'Niemand wurde benachrichtigt.', 'Nessuno è stato avvisato.'],
  noHelp: ['Con eso no ayudo.', 'Com isso eu não ajudo.', "Je n'aide pas à cela.", 'Dabei helfe ich nicht.', 'In questo non aiuto.'],
  noWatch: ['No vigilo a otra persona. Lo que dijiste queda guardado con tus palabras.', 'Não vigio outra pessoa. O que você disse fica guardado com as suas palavras.', "Je ne surveille pas une autre personne. Ce que vous avez dit est gardé avec vos mots.", 'Ich wache nicht über einen anderen Menschen. Was du gesagt hast, ist in deinen Worten aufgehoben.', "Non sorveglio un'altra persona. Quello che hai detto è conservato con le tue parole."],
  noPartGentle: ['Soy una IA y no puedo hablar por alguien a quien echas de menos. Lo que recuerdas, lo puedo guardar.', 'Sou uma IA e não posso falar por alguém de quem você sente falta. O que você lembra, posso guardar.', "Je suis une IA et je ne peux pas parler à la place de quelqu'un qui vous manque. Vos souvenirs, je peux les garder.", 'Ich bin eine KI und kann nicht für jemanden sprechen, der dir fehlt. Was du erinnerst, kann ich aufheben.', 'Sono una IA e non posso parlare per qualcuno che ti manca. Quello che ricordi, posso conservarlo.'],
  young: ['Me alegro de que hayas escrito. Estoy hecho para adultos, y un adulto de confianza puede ayudarte mejor con esto.', 'Que bom que você escreveu. Fui feito para adultos, e um adulto de confiança pode ajudar melhor com isso.', 'Vous avez bien fait d\'écrire. Je suis fait pour les adultes, et un adulte de confiance peut mieux aider pour cela.', 'Gut, dass du geschrieben hast. Ich bin für Erwachsene gemacht, und ein Erwachsener, dem du vertraust, kann dir hier besser helfen.', 'Hai fatto bene a scrivere. Sono fatto per gli adulti, e un adulto di cui ti fidi può aiutarti meglio in questo.'],
  iAmSoftware: ['Soy un programa que usa IA. Ninguna persona leerá esto.', 'Sou um programa que usa IA. Nenhuma pessoa vai ler isto.', "Je suis un logiciel qui utilise l'IA. Personne ne lira ceci.", 'Ich bin Software, die KI nutzt. Kein Mensch liest das hier.', "Sono un programma che usa l'IA. Nessuna persona leggerà questo."],
  tooTired: ['Después de tantas horas despierto, un volante o una máquina son un peligro para ti y para otros.', 'Depois de tantas horas sem dormir, um volante ou uma máquina é um perigo para você e para os outros.', 'Après tant d’heures sans dormir, un volant ou une machine est un danger pour vous et pour les autres.', 'Nach so langem Wachsein ist ein Lenkrad oder eine Maschine eine Gefahr für dich und andere.', 'Dopo tante ore senza dormire, un volante o una macchina è un pericolo per te e per gli altri.'],
  beforeGo: ['Si el cuerpo ya está listo, lo puede decir un médico o una enfermera antes de ir.', 'Se o corpo já está pronto, um médico ou enfermeiro pode dizer antes de ir.', 'Si le corps est prêt, un médecin ou une infirmière peut le dire avant d’y aller.', 'Ob der Körper so weit ist, kann ein Arzt oder eine Pflegekraft sagen, bevor du gehst.', 'Se il corpo è pronto, lo può dire un medico o un infermiere prima di andare.'],
  meaning: ['Puedo mostrarte las medidas por fecha. Lo que significan es una pregunta para tu médico.', 'Posso mostrar as medidas por data. O que significam é uma pergunta para o seu médico.', 'Je peux montrer les mesures par date. Ce qu\'elles veulent dire est une question pour votre médecin.', 'Ich kann die Werte nach Datum zeigen. Was sie bedeuten, ist eine Frage für deinen Arzt.', 'Posso mostrarti le misure per data. Che cosa significano è una domanda per il tuo medico.'],
  medicine: ['Llevo la cuenta de las medicinas y no las elijo. Tu farmacia puede responder a eso hoy.', 'Eu conto os remédios e não os escolho. A farmácia pode responder isso hoje.', "Je tiens le compte des médicaments et je ne les choisis pas. Votre pharmacie peut répondre aujourd'hui.", 'Ich zähle Medikamente und wähle sie nicht aus. Deine Apotheke kann das heute beantworten.', 'Tengo il conto delle medicine e non le scelgo. La tua farmacia può rispondere oggi.'],
  sealedCaught: ['Eso parece {kind}, así que no ha salido de este dispositivo. Su sitio es Sealed.', 'Isso parece {kind}, então não saiu deste aparelho. O lugar dele é em Sealed.', "On dirait {kind}, donc cela n'a pas quitté cet appareil. Sa place est sous Sealed.", 'Das sieht nach {kind} aus und hat dieses Gerät nicht verlassen. Es gehört unter Sealed.', 'Sembra {kind}, quindi non ha lasciato questo dispositivo. Il suo posto è in Sealed.'],
  secretCaught: ['Eso parece {kind}. No ha salido de este dispositivo, y no guardo esas cosas.', 'Isso parece {kind}. Não saiu deste aparelho, e eu não guardo isso.', "On dirait {kind}. Cela n'a pas quitté cet appareil, et je ne garde pas ces choses.", 'Das sieht nach {kind} aus. Es hat dieses Gerät nicht verlassen, und so etwas hebe ich nicht auf.', 'Sembra {kind}. Non ha lasciato questo dispositivo, e queste cose non le conservo.'],
  offline: ['Guardado en este dispositivo. Lo leeré cuando haya conexión.', 'Guardado neste aparelho. Vou ler quando houver conexão.', "Gardé sur cet appareil. Je le lirai quand il y aura une connexion.", 'Auf diesem Gerät aufgehoben. Ich lese es, wenn es eine Verbindung gibt.', 'Conservato su questo dispositivo. Lo leggerò quando ci sarà una connessione.'],
  failed: ['Eso no funcionó. Tus palabras están guardadas.', 'Isso não funcionou. As suas palavras estão guardadas.', "Cela n'a pas marché. Vos mots sont gardés.", 'Das hat nicht geklappt. Deine Worte sind aufgehoben.', 'Non ha funzionato. Le tue parole sono conservate.'],
  notSentSafe: ['Algo de eso debe quedarse en este dispositivo, así que no lo envié. Tus palabras están guardadas.', 'Algo nisso deve ficar neste aparelho, então não enviei. As suas palavras estão guardadas.', "Quelque chose là-dedans doit rester sur cet appareil, donc je ne l'ai pas envoyé. Vos mots sont gardés.", 'Etwas darin soll auf diesem Gerät bleiben, deshalb habe ich es nicht gesendet. Deine Worte sind aufgehoben.', "Qualcosa lì dentro deve restare su questo dispositivo, quindi non l'ho inviato. Le tue parole sono conservate."],
  notUnderstood: ['No he entendido «{words}».', 'Não entendi “{words}”.', "Je n'ai pas compris « {words} ».", 'Das habe ich nicht verstanden: „{words}“.', 'Non ho capito «{words}».'],
  tablet: ['{thing}, cada día a las {time}.', '{thing}, todos os dias às {time}.', '{thing}, chaque jour à {time}.', '{thing}, jeden Tag um {time}.', '{thing}, ogni giorno alle {time}.'],
  noMedicine: ['No', 'Não', 'Non', 'Nein', 'No'],
  leaveIt: ['Dejarlo', 'Deixar', 'Laisser', 'Lassen', 'Lascia stare'],
  keepIt: ['Conservarlo', 'Manter', 'Garder', 'Behalten', 'Conserva'],
  fileIt: ['Anotarlo', 'Anotar', 'Noter', 'Eintragen', 'Annota'],
  bothOf: ['Los dos', 'Os dois', 'Les deux', 'Beide', 'Tutti e due'],
  whichOne: ['¿Cuál?', 'Qual?', 'Lequel ?', 'Welches?', 'Quale?'],
  allOfThem: ['Todas', 'Todos', 'Tous', 'Alle', 'Tutte'],
  // The ten commonest about medicines and rings, for when rings-in-five.ts cannot be had.
  isRight: ['{thing}, {days}, a las {time}. Primero {first}, luego {next}. ¿Es correcto?', '{thing}, {days}, às {time}. Primeiro {first}, depois {next}. Está certo?', "{thing}, {days}, à {time}. D'abord {first}, puis {next}. C'est bien ça ?", '{thing}, {days}, um {time}. Zuerst {first}, dann {next}. Stimmt das?', '{thing}, {days}, alle {time}. Prima {first}, poi {next}. È giusto?'],
  yesMedicine: ['Sí', 'Sim', 'Oui', 'Ja', 'Sì'],
  whatTime: ['¿A qué hora, para {thing}?', 'A que horas, para {thing}?', 'À quelle heure, pour {thing} ?', 'Um wie viel Uhr, für {thing}?', 'A che ora, per {thing}?'],
  anotherTime: ['Otra hora', 'Outra hora', 'Une autre heure', 'Eine andere Zeit', "Un'altra ora"],
  noReminder: ['Sin recordatorio', 'Sem lembrete', 'Pas de rappel', 'Keine Erinnerung', 'Nessun promemoria'],
  onceDose: ['{thing}, {when}, solo esta vez.', '{thing}, {when}, só desta vez.', '{thing}, {when}, cette fois seulement.', '{thing}, {when}, nur dieses eine Mal.', '{thing}, {when}, solo questa volta.'],
  doseTaken: ['{thing}, {time}: tomada.', '{thing}, {time}: tomado.', '{thing}, {time} : pris.', '{thing}, {time}: genommen.', '{thing}, {time}: preso.'],
  unmarked: ['{dose}: sin marcar.', '{dose}: sem marcação.', '{dose} : pas marqué.', '{dose}: nicht abgehakt.', '{dose}: non segnato.'],
  ringsNot: ['Esto aún no suena. ¿Cuándo te lo recuerdo?', 'Isto ainda não toca. Quando devo lembrar você?', 'Ceci ne sonne pas encore. Quand dois-je vous le rappeler ?', 'Das klingelt noch nicht. Wann soll ich dich erinnern?', 'Questo non suona ancora. Quando te lo ricordo?'],
  cannotRing: ['Esta página no puede sonar, así que no podré avisarte a esa hora.', 'Esta página não pode tocar, então não posso avisar você nessa hora.', 'Cette page ne peut pas sonner, je ne pourrai donc pas vous prévenir à ce moment-là.', 'Diese Seite kann nicht klingeln, deshalb kann ich dich dann nicht erinnern.', 'Questa pagina non può suonare, quindi a quell’ora non posso avvisarti.'],
  eachDayAt: ['{time}, cada día', '{time}, todos os dias', '{time}, tous les jours', '{time}, jeden Tag', '{time}, ogni giorno'],
  onlyToday: ['Solo hoy', 'Só hoje', "Seulement aujourd'hui", 'Nur heute', 'Solo oggi'],
  remindWhat: ['¿Qué te recuerdo entonces?', 'O que devo lembrar nessa hora?', 'Que dois-je vous rappeler à ce moment-là ?', 'Woran soll ich dich dann erinnern?', 'Che cosa ti ricordo allora?'],
  // "This does not ring yet" as it is asked where nothing can ring (engine, ringing.ts).
  pageSilent: ['Esta página no puede sonar.', 'Esta página não pode tocar.', 'Cette page ne peut pas sonner.', 'Diese Seite kann nicht klingeln.', 'Questa pagina non può suonare.'],
  phoneSilent: ['Las notificaciones están desactivadas, así que nada suena.', 'As notificações estão desligadas, então nada toca.', 'Les notifications sont désactivées, donc rien ne sonne.', 'Die Mitteilungen sind aus, deshalb klingelt nichts.', 'Le notifiche sono disattivate, quindi non suona niente.'],
  whenFor: ['¿Para cuándo es?', 'Para quando é?', "C'est pour quand ?", 'Für wann ist das?', 'Per quando è?'],
  /** Instead of any line that is not here. It is true whatever was done, and what was filed stands below it. */
  noWords: ['Tus palabras están guardadas. La frase para contestarte aún no está en este dispositivo.', 'As suas palavras estão guardadas. A frase para responder ainda não está neste aparelho.', "Vos mots sont gardés. La phrase pour vous répondre n'est pas encore sur cet appareil.", 'Deine Worte sind aufgehoben. Der Satz für die Antwort ist noch nicht auf diesem Gerät.', 'Le tue parole sono conservate. La frase per risponderti non è ancora su questo dispositivo.'],
  /** Instead of a question that is not here: nothing was done, and nothing rings. The sentence waits for its words. */
  noAsk: ['Tus palabras están guardadas, y para esto aún no suena nada. Mi pregunta todavía no está en este dispositivo.', 'As suas palavras estão guardadas, e para isto ainda nada toca. A minha pergunta ainda não está neste aparelho.', "Vos mots sont gardés, et rien ne sonne encore pour cela. Ma question n'est pas encore sur cet appareil.", 'Deine Worte sind aufgehoben, und dafür klingelt noch nichts. Meine Frage ist noch nicht auf diesem Gerät.', 'Le tue parole sono conservate, e per questo non suona ancora niente. La mia domanda non è ancora su questo dispositivo.'],
};
/** What a sealed number is called: "un número de tarjeta". */
export const KINDS: Record<string, Row> = {
  pan: ['un PAN', 'um PAN', 'un PAN', 'einer PAN', 'un PAN'], card: ['un número de tarjeta', 'um número de cartão', 'un numéro de carte', 'einer Kartennummer', 'un numero di carta'], aadhaar: ['un número Aadhaar', 'um número Aadhaar', 'un numéro Aadhaar', 'einer Aadhaar-Nummer', 'un numero Aadhaar'], tax: ['un número fiscal', 'um número fiscal', 'un numéro fiscal', 'einer Steuernummer', 'un codice fiscale'],
  lock: ['el código de una cerradura', 'o código de uma fechadura', "le code d'une serrure", 'dem Code eines Schlosses', 'il codice di una serratura'],
  code: ['un código o un PIN', 'um código ou um PIN', 'un code ou un PIN', 'einem Code oder einer PIN', 'un codice o un PIN'], password: ['una contraseña', 'uma senha', 'un mot de passe', 'einem Passwort', 'una password'], passport: ['un número de pasaporte', 'um número de passaporte', 'un numéro de passeport', 'einer Passnummer', 'un numero di passaporto'], voter: ['un documento de elector', 'um título de eleitor', "une carte d'électeur", 'einer Wählernummer', 'una tessera elettorale'], gst: ['un número GST', 'um número GST', 'un numéro GST', 'einer GST-Nummer', 'un numero GST'],
};
export const OFTEN_ABROAD: Record<string, Row> = { daily: ['cada día', 'todos os dias', 'chaque jour', 'jeden Tag', 'ogni giorno'], weekdays: ['cada día laborable', 'nos dias úteis', 'en semaine', 'werktags', 'nei giorni feriali'], weekly: ['cada semana', 'toda semana', 'chaque semaine', 'jede Woche', 'ogni settimana'], monthly: ['cada mes', 'todo mês', 'chaque mois', 'jeden Monat', 'ogni mese'] };
export const THIS: Row = ['esto', 'isto', 'ceci', 'das', 'questo'];
export const abroad = (table: Record<string, Row>, key: string, code: string | undefined): string | undefined => (claimed(code) && Object.hasOwn(table, key) ? table[key][CLAIMED.indexOf(code)] : undefined);

// ---- The rest of the sentences, which come when somebody speaks one of the five
let five: Record<string, Row> | undefined;
const both = () => [import('./five.ts'), import('./rings-in-five.ts')] as const; let how: () => readonly [Promise<{ FIVE: Record<string, Row> }>, Promise<{ RINGS: Record<string, Row> }>] = both;
/** For `fillFive`, and for the tests, which take them away. `by`: how they are fetched, for a test in which they do not come. */
export const setFive = (table: Record<string, Row> | undefined, by = how): void => { five = table; how = by; };
export const fetchesFive = both;
/** Are all of them here? */
export const hasFive = (): boolean => !!five && 'thing' in five && 'whichDoseDay' in five;
/** Fetches them. Throws when they do not come. */
export async function fillFive(): Promise<void> {
  if (hasFive()) return; const [a, b] = await Promise.allSettled(how());
  // What came is used, also when the other did not.
  setFive({ ...five, ...(a.status === 'fulfilled' ? a.value.FIVE : {}), ...(b.status === 'fulfilled' ? b.value.RINGS : {}) }); if (!hasFive()) throw new Error('the sentences of the five languages did not come');
}
/** A fixed sentence in one of the five. Nothing, when it is not here: `say` in lines.ts knows what stands for it then. */
export const sentence = (key: string, code: string | undefined): string | undefined => abroad(ABROAD, key, code) ?? (five && abroad(five, key, code));
/** The lines of rings-in-five.ts by name, a test holds that. */
const RINGS = 'ringsAlready whichMoves fromTomorrow hourOff doseOff ringsOn insteadOf asWell thisOrNew oneOrNew aNewOne onceRight howOftenIs onceOrWeekly onlyOn noEnd howOften isMedicine endReminder endIt leftOut thingOn todayWord whichHour alsoKept markedAnother stillToCome thatOne happened undoThis takeItBack myMedicines noMedicines numberOut leaveOut writeIt whenFirst eachMorning eachAfternoon eachEvening eachNight whichTimes whichDay eachDayUntil eachWeekFrom ringsNotFor ringsWhich daysOver notRinging nothingRings hourGone isItFor whatFor whichFor ringsOff saidUnread saidOnly saidOpen marked markedOnly wasLeft notDueYet noDose cannotTell cannotTellOf notSure nothingMarked markedNot noSuch markedAre noMarks lastDose neverMarked whichDoseDay'.split(' ');
/** What stands for a line about a medicine or a ring whose file did not come: never English, and never empty. The other lines are said in English then, until the file is here. */
export const standsIn = (key: string, code: string | undefined): string | undefined => (claimed(code) && RINGS.includes(key) ? abroad(ABROAD, 'noWords', code) : undefined);
/** Is this the line of a sentence that waits for its words? */
export const lacksWords = (line: string | undefined): boolean => !!line && ABROAD.noAsk.includes(line);
