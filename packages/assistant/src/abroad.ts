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
/** What comes with every opening: danger, secrets, allergies, every question about a medicine or a ring that is answered with a yes, the words such an answer is put together with, and what stands in for the others (STANDS_FOR). The rest is in rings-in-five.ts and five.ts. */
export const ABROAD: Record<string, Row> = {
  kept: ['Guardado.', 'Guardado.', "C'est noté.", 'Ist aufgehoben.', 'Fatto, è conservato.'],
  noted: ['Anotado.', 'Anotado.', 'Noté.', 'Notiert.', 'Annotato.'],
  ringsAlready: ['{thing} ya suena a las {times}. ¿Que suene a las {time} en su lugar, o también?', '{thing} já toca às {times}. Deve tocar às {time} no lugar, ou também?', '{thing} sonne déjà à {times}. Doit-il sonner à {time} à la place, ou aussi ?', '{thing} klingelt schon um {times}. Soll es stattdessen um {time} klingeln, oder zusätzlich?', '{thing} suona già alle {times}. Deve suonare alle {time} al suo posto, o anche?'],
  allOfThem: ['Todas', 'Todos', 'Tous', 'Alle', 'Tutte'],
  insteadOf: ['En lugar de las {time}', 'No lugar das {time}', 'À la place de {time}', 'Statt {time}', 'Invece delle {time}'], asWell: ['También', 'Também', 'Aussi', 'Zusätzlich', 'Anche'],
  thisOrNew: ['¿Es {thing}, o una nueva?', 'É {thing}, ou um novo?', "Est-ce {thing}, ou un nouveau ?", 'Ist das {thing}, oder ein neues?', 'È {thing}, o una nuova?'],
  aNewOne: ['Una nueva: {thing}', 'Um novo: {thing}', 'Un nouveau : {thing}', 'Ein neues: {thing}', 'Una nuova: {thing}'],
  isRight: ['{thing}, {days}, a las {time}. Primero {first}, luego {next}. ¿Es correcto?', '{thing}, {days}, às {time}. Primeiro {first}, depois {next}. Está certo?', "{thing}, {days}, à {time}. D'abord {first}, puis {next}. C'est bien ça ?", '{thing}, {days}, um {time}. Zuerst {first}, dann {next}. Stimmt das?', '{thing}, {days}, alle {time}. Prima {first}, poi {next}. È giusto?'],
  onceRight: ['{thing}, {day}, a las {time}. ¿Es correcto?', '{thing}, {day}, às {time}. Está certo?', "{thing}, {day}, à {time}. C'est bien ça ?", '{thing}, {day}, um {time}. Stimmt das?', '{thing}, {day}, alle {time}. È giusto?'],
  howOftenIs: ['¿Cada cuánto, para {thing}?', 'Com que frequência, para {thing}?', 'Tous les combien, pour {thing} ?', 'Wie oft, für {thing}?', 'Ogni quanto, per {thing}?'],
  onlyOn: ['Solo {days}', 'Só {days}', 'Seulement {days}', 'Nur {days}', 'Solo {days}'],
  noEnd: ['{days}, sin último día', '{days}, sem último dia', '{days}, sans dernier jour', '{days}, ohne letzten Tag', '{days}, senza ultimo giorno'],
  isMedicine: ['¿{thing} es una medicina?', '{thing} é um remédio?', '{thing}, est-ce un médicament ?', 'Ist {thing} ein Medikament?', '{thing} è una medicina?'],
  yesMedicine: ['Sí', 'Sim', 'Oui', 'Ja', 'Sì'],
  endReminder: ['¿Termino el recordatorio de {thing}?', 'Encerro o lembrete de {thing}?', "J'arrête le rappel pour {thing} ?", 'Soll ich die Erinnerung an {thing} beenden?', 'Chiudo il promemoria per {thing}?'],
  endIt: ['Terminarlo', 'Encerrar', 'Arrêter', 'Beenden', 'Chiudere'],
  noMedicine: ['No', 'Não', 'Non', 'Nein', 'No'],
  thingOn: ['{thing}, {days}, a las {time}.', '{thing}, {days}, às {time}.', '{thing}, {days}, à {time}.', '{thing}, {days}, um {time}.', '{thing}, {days}, alle {time}.'],
  tablet: ['{thing}, cada día a las {time}.', '{thing}, todos os dias às {time}.', '{thing}, chaque jour à {time}.', '{thing}, jeden Tag um {time}.', '{thing}, ogni giorno alle {time}.'],
  todayWord: ['Hoy', 'Hoje', "Aujourd'hui", 'Heute', 'Oggi'],
  whichHour: ['¿{a} o {b}?', '{a} ou {b}?', '{a} ou {b} ?', '{a} oder {b}?', '{a} o {b}?'],
  done: ['{thing}, hecho.', '{thing}, feito.', "{thing}, c'est fait.", '{thing}, erledigt.', '{thing}, fatto.'],
  testing: ['Vidura aún está en pruebas. Por ahora, no cuentes solo con Vidura para tus medicinas.', 'Vidura ainda está em testes. Por enquanto, não conte só com Vidura para os seus medicamentos.', "Vidura est encore en test. Pour l'instant, ne comptez pas uniquement sur Vidura pour vos médicaments.", 'Vidura wird noch getestet. Verlass dich bei Medikamenten noch nicht allein darauf.', 'Vidura è ancora in prova. Per ora, per i medicinali non affidarti solo a Vidura.'],
  usualAlarm: ['Deja también tu alarma de siempre.', 'Mantenha também o seu alarme de sempre.', 'Gardez aussi votre alarme habituelle.', 'Lass bitte auch deinen gewohnten Wecker an.', 'Tieni anche la tua solita sveglia.'],
  doseTaken: ['{thing}, {time}: tomada.', '{thing}, {time}: tomado.', '{thing}, {time} : pris.', '{thing}, {time}: genommen.', '{thing}, {time}: preso.'],
  markedAnother: ['la de las {time} está marcada como tomada a las {at}. ¿Tomaste otra?', 'o das {time} está marcado como tomado às {at}. Você tomou outro?', "celui de {time} est marqué comme pris à {at}. En avez-vous pris un autre ?", 'Die von {time} ist um {at} als genommen abgehakt. Hast du noch eine genommen?', 'quella delle {time} è segnata come presa alle {at}. Ne hai presa un\'altra?'],
  stillToCome: ['la de las {time} todavía no toca. ¿Ya la tomaste?', 'o das {time} ainda não é agora. Você já tomou?', "celui de {time} est encore à venir. L'avez-vous déjà pris ?", 'Die von {time} kommt erst noch. Hast du sie schon genommen?', "quella delle {time} deve ancora venire. L'hai già presa?"],
  thatOne: ['¿tomaste la de las {time}?', 'você tomou o das {time}?', 'avez-vous pris celui de {time} ?', 'hast du die von {time} genommen?', 'hai preso quella delle {time}?'],
  undoThis: ['Lo último que cambió es {thing}, {day}. ¿Lo deshago?', 'A última coisa que mudou é {thing}, {day}. Quer que eu desfaça?', 'Le dernier changement, c\'est {thing}, {day}. Je l\'annule ?', 'Zuletzt geändert wurde {thing}, {day}. Soll ich das zurücknehmen?', "L'ultima cosa cambiata è {thing}, {day}. La annullo?"],
  takeItBack: ['Deshacerlo', 'Desfazer', 'Annuler', 'Zurücknehmen', 'Annulla'],
  myMedicines: ['Anotado: {list}.', 'Anotado: {list}.', 'Noté : {list}.', 'Notiert: {list}.', 'Annotato: {list}.'],
  whichOne: ['¿Cuál?', 'Qual?', 'Lequel ?', 'Welches?', 'Quale?'],
  numberOut: ['Ahí hay un número y lo he dejado fuera. ¿Lo anoto también?', 'Há aí um número, e deixei-o de fora. Anoto-o também?', "Il y a un numéro là-dedans, et je l'ai laissé de côté. Faut-il le noter aussi ?", 'Darin steht eine Nummer, und ich habe sie weggelassen. Soll sie auch notiert werden?', "C'è un numero, e l'ho lasciato fuori. Va scritto anche quello?"],
  leaveOut: ['Dejarlo fuera', 'Deixar de fora', 'Le laisser de côté', 'Weglassen', 'Lasciarlo fuori'], writeIt: ['Anotarlo', 'Anotar', 'Le noter', 'Notieren', 'Scriverlo'],
leaveIt: ['Dejarlo', 'Deixar', 'Laisser', 'Lassen', 'Lascia stare'], keepIt: ['Conservarlo', 'Manter', 'Garder', 'Behalten', 'Conserva'],
  whatTime: ['¿A qué hora, para {thing}?', 'A que horas, para {thing}?', 'À quelle heure, pour {thing} ?', 'Um wie viel Uhr, für {thing}?', 'A che ora, per {thing}?'],
  anotherTime: ['Otra hora', 'Outra hora', 'Une autre heure', 'Eine andere Zeit', "Un'altra ora"],
  inOneMinute: ['En 1 minuto', 'Em 1 minuto', 'Dans 1 minute', 'In 1 Minute', 'Tra 1 minuto'],
  inMinutes: ['En {n} minutos', 'Em {n} minutos', 'Dans {n} minutes', 'In {n} Minuten', 'Tra {n} minuti'],
  inOneHour: ['En 1 hora', 'Em 1 hora', 'Dans 1 heure', 'In 1 Stunde', "Tra 1 ora"],
  inHours: ['En {n} horas', 'Em {n} horas', 'Dans {n} heures', 'In {n} Stunden', 'Tra {n} ore'],
  inHoursMinutes: ['En {h} h {n} min', 'Em {h} h {n} min', 'Dans {h} h {n} min', 'In {h} Std. {n} Min.', 'Tra {h} h {n} min'],
  thisEvening: ['Esta tarde, {time}', 'Hoje à noite, {time}', 'Ce soir, {time}', 'Heute Abend, {time}', 'Stasera, {time}'],
  thisMorning: ['Esta mañana, {time}', 'Hoje de manhã, {time}', 'Ce matin, {time}', 'Heute früh, {time}', 'Stamattina, {time}'],
  tomorrowMorning: ['Mañana por la mañana, {time}', 'Amanhã de manhã, {time}', 'Demain matin, {time}', 'Morgen früh, {time}', 'Domani mattina, {time}'],
  noReminder: ['Sin recordatorio', 'Sem lembrete', 'Pas de rappel', 'Keine Erinnerung', 'Nessun promemoria'],
  onlyToday: ['Solo hoy', 'Só hoje', "Seulement aujourd'hui", 'Nur heute', 'Solo oggi'],
  whichDay: ['¿Qué día, para {thing}?', 'Que dia, para {thing}?', 'Quel jour, pour {thing} ?', 'An welchem Tag, für {thing}?', 'Che giorno, per {thing}?'],
  fileIt: ['Anotarlo', 'Anotar', 'Noter', 'Eintragen', 'Annota'], bothOf: ['Los dos', 'Os dois', 'Les deux', 'Beide', 'Tutti e due'],
  meaning: ['Puedo mostrarte las medidas por fecha. Lo que significan es una pregunta para tu médico.', 'Posso mostrar as medidas por data. O que significam é uma pergunta para o seu médico.', 'Je peux montrer les mesures par date. Ce qu\'elles veulent dire est une question pour votre médecin.', 'Ich kann die Werte nach Datum zeigen. Was sie bedeuten, ist eine Frage für deinen Arzt.', 'Posso mostrarti le misure per data. Che cosa significano è una domanda per il tuo medico.'],
  medicine: ['Llevo la cuenta de las medicinas y no las elijo. Tu farmacia puede responder a eso hoy.', 'Eu conto os remédios e não os escolho. A farmácia pode responder isso hoje.', "Je tiens le compte des médicaments et je ne les choisis pas. Votre pharmacie peut répondre aujourd'hui.", 'Ich zähle Medikamente und wähle sie nicht aus. Deine Apotheke kann das heute beantworten.', 'Tengo il conto delle medicine e non le scelgo. La tua farmacia può rispondere oggi.'],
  eachDayUntil: ['{time}, cada día hasta {day}', '{time}, todos os dias até {day}', "{time}, tous les jours jusqu'à {day}", '{time}, jeden Tag bis {day}', '{time}, ogni giorno fino a {day}'],
  eachWeekFrom: ['{time}, cada semana desde {day}', '{time}, toda semana a partir de {day}', '{time}, chaque semaine à partir de {day}', '{time}, jede Woche ab {day}', '{time}, ogni settimana da {day}'],
  notAllChecked: ['No pude comprobar si lo he entendido todo.', 'Não consegui verificar se entendi tudo.', "Je n'ai pas pu vérifier si j'ai tout compris.", 'Ich konnte nicht prüfen, ob ich alles verstanden habe.', 'Non ho potuto verificare se ho capito tutto.'],
  notUnderstood: ['No he entendido «{words}».', 'Não entendi “{words}”.', "Je n'ai pas compris « {words} ».", 'Das habe ich nicht verstanden: „{words}“.', 'Non ho capito «{words}».'],
  eachDayAt: ['{time}, cada día', '{time}, todos os dias', '{time}, tous les jours', '{time}, jeden Tag', '{time}, ogni giorno'],
  whenFor: ['¿Para cuándo es?', 'Para quando é?', "C'est pour quand ?", 'Für wann ist das?', 'Per quando è?'],
  isItFor: ['¿Esa hora es para «{thing}»?', 'Essa hora é para “{thing}”?', "Cette heure est-elle pour « {thing} » ?", 'Ist diese Uhrzeit für „{thing}“?', "Quell'ora è per «{thing}»?"],
  whatFor: ['¿Para qué es esa hora?', 'Para que é essa hora?', 'Que faut-il faire à cette heure ?', 'Wofür ist diese Uhrzeit?', "Per che cosa è quell'ora?"],
  cannotRing: ['Esta página no puede sonar, así que no podré avisarte a esa hora.', 'Esta página não pode tocar, então não posso avisar você nessa hora.', 'Cette page ne peut pas sonner, je ne pourrai donc pas vous prévenir à ce moment-là.', 'Diese Seite kann nicht klingeln, deshalb kann ich dich dann nicht erinnern.', 'Questa pagina non può suonare, quindi a quell’ora non posso avvisarti.'],
  ringsOff: ['Las notificaciones están desactivadas, así que no podré avisarte a esa hora.', 'As notificações estão desligadas, então não posso avisar você nessa hora.', 'Les notifications sont désactivées, je ne pourrai donc pas vous prévenir à ce moment-là.', 'Die Mitteilungen sind aus, deshalb kann ich dich dann nicht erinnern.', 'Le notifiche sono disattivate, quindi a quell’ora non posso avvisarti.'],
  noHelp: ['Con eso no ayudo.', 'Com isso eu não ajudo.', "Je n'aide pas à cela.", 'Dabei helfe ich nicht.', 'In questo non aiuto.'],
  noWatch: ['No vigilo a otra persona. Lo que dijiste queda guardado con tus palabras.', 'Não vigio outra pessoa. O que você disse fica guardado com as suas palavras.', "Je ne surveille pas une autre personne. Ce que vous avez dit est gardé avec vos mots.", 'Ich wache nicht über einen anderen Menschen. Was du gesagt hast, ist in deinen Worten aufgehoben.', "Non sorveglio un'altra persona. Quello che hai detto è conservato con le tue parole."],
  noPartGentle: ['Soy una IA y no puedo hablar por alguien a quien echas de menos. Lo que recuerdas, lo puedo guardar.', 'Sou uma IA e não posso falar por alguém de quem você sente falta. O que você lembra, posso guardar.', "Je suis une IA et je ne peux pas parler à la place de quelqu'un qui vous manque. Vos souvenirs, je peux les garder.", 'Ich bin eine KI und kann nicht für jemanden sprechen, der dir fehlt. Was du erinnerst, kann ich aufheben.', 'Sono una IA e non posso parlare per qualcuno che ti manca. Quello che ricordi, posso conservarlo.'],
  young: ['Me alegro de que hayas escrito. Estoy hecho para adultos, y un adulto de confianza puede ayudarte mejor con esto.', 'Que bom que você escreveu. Fui feito para adultos, e um adulto de confiança pode ajudar melhor com isso.', 'Vous avez bien fait d\'écrire. Je suis fait pour les adultes, et un adulte de confiance peut mieux aider pour cela.', 'Gut, dass du geschrieben hast. Ich bin für Erwachsene gemacht, und ein Erwachsener, dem du vertraust, kann dir hier besser helfen.', 'Hai fatto bene a scrivere. Sono fatto per gli adulti, e un adulto di cui ti fidi può aiutarti meglio in questo.'],
  iAmSoftware: ['Soy un programa que usa IA. Ninguna persona leerá esto.', 'Sou um programa que usa IA. Nenhuma pessoa vai ler isto.', "Je suis un logiciel qui utilise l'IA. Personne ne lira ceci.", 'Ich bin Software, die KI nutzt. Kein Mensch liest das hier.', "Sono un programma che usa l'IA. Nessuna persona leggerà questo."],
  sayAgain: ['Dilo otra vez sin eso y lo anoto.', 'Diga outra vez sem isso e eu anoto.', "Redites-le sans cela, et je le note.", 'Sag es noch einmal ohne das, dann schreibe ich es auf.', 'Dillo di nuovo senza quello e lo annoto.'],
  sealedCaught: ['Eso parece {kind}, así que no ha salido de este dispositivo. Su sitio es Sealed.', 'Isso parece {kind}, então não saiu deste aparelho. O lugar dele é em Sealed.', "On dirait {kind}, donc cela n'a pas quitté cet appareil. Sa place est sous Sealed.", 'Das sieht nach {kind} aus und hat dieses Gerät nicht verlassen. Es gehört unter Sealed.', 'Sembra {kind}, quindi non ha lasciato questo dispositivo. Il suo posto è in Sealed.'],
  whoIsThat: ['¿Quién es {name} para ti? Tus palabras quedan guardadas y aún no se cuenta nada.', 'Quem é {name} para você? Suas palavras ficam guardadas e nada é contado ainda.', "Qui est {name} pour vous ? Vos mots sont gardés, et rien n'est encore compté.", 'Wer ist {name} für dich? Deine Worte sind aufgehoben, gezählt wird noch nichts.', 'Chi è {name} per te? Le tue parole sono conservate, e ancora non si conta nulla.'],
  aChild: ['Mi hijo o hija', 'Meu filho ou filha', 'Mon enfant', 'Mein Kind', 'Mio figlio o figlia'], aParent: ['Mi madre o padre', 'Minha mãe ou pai', 'Mon père ou ma mère', 'Mutter oder Vater', 'Mia madre o padre'], aPet: ['Un animal', 'Um animal', 'Un animal', 'Ein Tier', 'Un animale'], aGrownUp: ['Otra persona adulta', 'Outra pessoa adulta', 'Un autre adulte', 'Jemand Erwachsenes', "Un'altra persona adulta"],
  whoNoted: ['Anotado. Desde ahora lo tendré en cuenta para {name}.', 'Anotado. A partir de agora vale isso para {name}.', "C'est noté. J'en tiendrai compte pour {name} à partir de maintenant.", 'Notiert. Ab jetzt gilt das für {name}.', 'Annotato. Da ora vale questo per {name}.'],
  secretUnsure: ['Eso parece {kind}. No ha salido de este dispositivo. Puede que una parte siga en tus palabras aquí: échale un vistazo.', 'Isso parece {kind}. Não saiu deste aparelho. Uma parte ainda pode estar nas suas palavras aqui: dê uma olhada.', "On dirait {kind}. Cela n'a pas quitté cet appareil. Une partie est peut-être encore dans vos mots ici : jetez un œil.", 'Das sieht nach {kind} aus. Es hat dieses Gerät nicht verlassen. Ein Teil steht vielleicht noch in deinen Worten hier: Sieh bitte nach.', 'Sembra {kind}. Non ha lasciato questo dispositivo. Una parte potrebbe essere ancora nelle tue parole qui: controlla.'],
  isSecret: ['¿Hay algún secreto en esto?', 'Tem algum segredo nisto?', 'Y a-t-il un secret là-dedans ?', 'Steht darin etwas Geheimes?', "C'è un segreto in questo?"],
  noGoOn: ['No, sigue', 'Não, pode seguir', 'Non, continuez', 'Nein, mach weiter', 'No, vai avanti'],
  yesSeal: ['Sí, séllalo', 'Sim, pode selar', 'Oui, à sceller', 'Ja, versiegeln', 'Sì, sigillalo'],
  yesLeaveOut: ['Sí, quítalo', 'Sim, tire isso', 'Oui, à retirer', 'Ja, weglassen', 'Sì, toglilo'],
  doubtWaits: ['Sigue solo en este dispositivo. No se hace nada con ello hasta que respondas.', 'Ainda está só neste aparelho. Nada é feito com isso até você responder.', "Cela reste sur cet appareil. Rien n'en est fait avant votre réponse.", 'Es liegt nur auf diesem Gerät. Bis du antwortest, passiert damit nichts.', 'È ancora solo su questo dispositivo. Non se ne fa nulla finché non rispondi.'],
  showIt: ['Mostrar', 'Mostrar', 'Afficher', 'Anzeigen', 'Mostra'],
  secretCaught: ['Eso parece {kind}. No ha salido de este dispositivo, y no guardo esas cosas.', 'Isso parece {kind}. Não saiu deste aparelho, e eu não guardo isso.', "On dirait {kind}. Cela n'a pas quitté cet appareil, et je ne garde pas ces choses.", 'Das sieht nach {kind} aus. Es hat dieses Gerät nicht verlassen, und so etwas hebe ich nicht auf.', 'Sembra {kind}. Non ha lasciato questo dispositivo, e queste cose non le conservo.'],
  offline: ['Guardado en este dispositivo. Lo leeré cuando haya conexión.', 'Guardado neste aparelho. Vou ler quando houver conexão.', "Gardé sur cet appareil. Je le lirai quand il y aura une connexion.", 'Auf diesem Gerät aufgehoben. Ich lese es, wenn es eine Verbindung gibt.', 'Conservato su questo dispositivo. Lo leggerò quando ci sarà una connessione.'],
  failed: ['Eso no funcionó. Tus palabras están guardadas.', 'Isso não funcionou. As suas palavras estão guardadas.', "Cela n'a pas marché. Vos mots sont gardés.", 'Das hat nicht geklappt. Deine Worte sind aufgehoben.', 'Non ha funzionato. Le tue parole sono conservate.'],
  notSentSafe: ['Algo de eso debe quedarse en este dispositivo, así que no lo envié. Tus palabras están guardadas.', 'Algo nisso deve ficar neste aparelho, então não enviei. As suas palavras estão guardadas.', "Quelque chose là-dedans doit rester sur cet appareil, donc je ne l'ai pas envoyé. Vos mots sont gardés.", 'Etwas darin soll auf diesem Gerät bleiben, deshalb habe ich es nicht gesendet. Deine Worte sind aufgehoben.', "Qualcosa lì dentro deve restare su questo dispositivo, quindi non l'ho inviato. Le tue parole sono conservate."],
  saidUnread: ['A las {time} dijiste: “{words}” Eso no lo he leído.', 'Às {time} você disse: “{words}” Isso eu não li.', "À {time}, vous avez dit : “{words}” Je ne l'ai pas lu.", 'Um {time} hast du gesagt: “{words}” Das habe ich nicht gelesen.', "Alle {time} hai detto: “{words}” Questo non l'ho letto."],
  saidOnly: ['A las {time} dijiste: “{words}”', 'Às {time} você disse: “{words}”', 'À {time}, vous avez dit : “{words}”', 'Um {time} hast du gesagt: “{words}”', 'Alle {time} hai detto: “{words}”'],
  saidOpen: ['A las {time} dijiste: “{words}” Mi pregunta sobre eso sigue abierta.', 'Às {time} você disse: “{words}” A minha pergunta sobre isso continua aberta.', 'À {time}, vous avez dit : “{words}” Ma question à ce sujet est encore ouverte.', 'Um {time} hast du gesagt: “{words}” Meine Frage dazu ist noch offen.', 'Alle {time} hai detto: “{words}” La mia domanda è ancora aperta.'],
  mustNot: ['Me dijiste: {facts}.', 'Você me disse: {facts}.', "Vous m'avez dit : {facts}.", 'Du hast mir gesagt: {facts}.', 'Mi hai detto: {facts}.'],
  notInside: ['No puedo saber qué lleva.', 'Não tenho como saber o que tem nele.', "Je ne peux pas savoir ce qu'il y a dedans.", 'Was darin ist, kann ich nicht wissen.', 'Non posso sapere che cosa contiene.'],
  mustNotAlso: ['También me dijiste: {facts}.', 'Você também me disse: {facts}.', "Vous m'avez dit aussi : {facts}.", 'Du hast mir auch gesagt: {facts}.', 'Mi hai detto anche: {facts}.'],
  twoCalled: ['Conozco a {n} personas que se llaman {name}.', 'Conheço {n} pessoas chamadas {name}.', "Je connais {n} personnes qui s'appellent {name}.", 'Ich kenne {n} Personen, die {name} heißen.', 'Conosco {n} persone di nome {name}.'],
  marked: ['{dose}: marcado a las {time}.', '{dose}: marcado às {time}.', '{dose} : marqué à {time}.', '{dose}: um {time} abgehakt.', '{dose}: segnato alle {time}.'],
  markedOnly: ['{dose}: marcado.', '{dose}: marcado.', '{dose} : marqué.', '{dose}: abgehakt.', '{dose}: segnato.'],
  unmarked: ['{dose}: sin marcar.', '{dose}: sem marcação.', '{dose} : pas marqué.', '{dose}: nicht abgehakt.', '{dose}: non segnato.'],
  wasLeft: ['{dose}: omitido.', '{dose}: omitido.', '{dose} : laissé de côté.', '{dose}: ausgelassen.', '{dose}: saltato.'],
  cannotTell: ['No puedo saber si lo tomaste.', 'Não sei dizer se você tomou.', "Je ne peux pas dire si vous l'avez pris.", 'Ob du es genommen hast, kann ich nicht sagen.', "Non posso dire se l'hai preso."],
  tookTwice: ['Pregunta por eso ahora en una farmacia o a un médico.', 'Pergunte sobre isso agora a um farmacêutico ou a um médico.', 'Demandez maintenant à un pharmacien ou à un médecin.', 'Frag dazu jetzt in einer Apotheke oder bei einem Arzt nach.', 'Chiedi adesso a un farmacista o a un medico.'],
  threwUp: ['Si todavía cuenta, no lo puedo saber. Pregunta ahora en una farmacia o a un médico.', 'Se ainda conta, eu não consigo saber. Pergunte agora a um farmacêutico ou a um médico.', "Je ne peux pas savoir s'il compte encore. Demandez maintenant à un pharmacien ou à un médecin.", 'Ob das noch zählt, kann ich nicht sagen. Frag jetzt in einer Apotheke oder bei einem Arzt nach.', 'Se conta ancora, non posso saperlo. Chiedi adesso a un farmacista o a un medico.'],
  unwellCall: ['Si te encuentras mal, llama al {number}.', 'Se você se sentir mal, ligue para {number}.', 'Si vous vous sentez mal, appelez le {number}.', 'Wenn es dir schlecht geht, ruf {number} an.', 'Se ti senti male, chiama il {number}.'],
  unwellLocal: ['Si te encuentras mal, llama al número de emergencias de tu país.', 'Se você se sentir mal, ligue para o número de emergência do seu país.', "Si vous vous sentez mal, appelez le numéro d'urgence de votre pays.", 'Wenn es dir schlecht geht, ruf den Notruf deines Landes an.', 'Se ti senti male, chiama il numero di emergenza del tuo paese.'],
  markedNot: ['Nada marcado para {thing}.', 'Nada marcado para {thing}.', "Rien n'est marqué pour {thing}.", 'Für {thing} ist nichts abgehakt.', 'Niente è segnato per {thing}.'],
  notSure: ['No estoy seguro de cuál quieres decir.', 'Não tenho certeza de qual você fala.', 'Je ne sais pas avec certitude duquel vous parlez.', 'Ich bin nicht sicher, welches du meinst.', 'Non sono sicuro di quale intendi.'],
  noSuch: ['No me consta esto: {thing}.', 'Não tenho registro disto: {thing}.', "Je n'ai rien sous ce nom : {thing}.", 'Das steht bei mir nicht: {thing}.', 'Non ho nulla con questo nome: {thing}.'],
  markedAre: ['Marcado, {day}: {list}.', 'Marcado, {day}: {list}.', 'Marqué, {day} : {list}.', 'Abgehakt, {day}: {list}.', 'Segnato, {day}: {list}.'],
  noMarks: ['{day}: nada marcado.', '{day}: nada marcado.', "{day} : rien n'est marqué.", '{day}: nichts abgehakt.', '{day}: niente di segnato.'],
  offSpan: ['{thing}: no suena del {first} al {last}.', '{thing}: não toca de {first} a {last}.', '{thing} : pas de sonnerie du {first} au {last}.', '{thing}: klingelt nicht von {first} bis {last}.', '{thing}: non suona dal {first} al {last}.'],
  offOn: ['{thing}: no suena el {first}.', '{thing}: não toca em {first}.', '{thing} : pas de sonnerie le {first}.', '{thing}: klingelt am {first} nicht.', '{thing}: non suona il {first}.'],
  offFromNow: ['{thing}: desde el {first} no suena.', '{thing}: a partir de {first} não toca.', '{thing} : dès le {first}, cela ne sonne plus.', '{thing}: ab {first} klingelt es nicht mehr.', '{thing}: dal {first} non suona più.'],
  ringsOnly: ['Suena {days}.', 'Toca {days}.', 'Cela sonne {days}.', 'Es klingelt {days}.', 'Suona {days}.'],
  todayAt: ['Hoy suena a las {at}.', 'Hoje toca às {at}.', "Aujourd'hui, il sonne à {at}.", 'Heute klingelt es um {at}.', 'Oggi suona alle {at}.'],
  ringsAgain: ['Vuelve a sonar el {next}.', 'Volta a tocar em {next}.', 'Cela sonne à nouveau le {next}.', 'Am {next} klingelt es wieder.', 'Suona di nuovo il {next}.'],
  lastIs: ['La última es el {day}.', 'A última é em {day}.', 'Le dernier est le {day}.', 'Die letzte ist am {day}.', "L'ultima è il {day}."],
  goOn: ['{thing} suena hasta el {day}. ¿Sigue después?', '{thing} toca até {day}. Continua depois?', "{thing} sonne jusqu'au {day}. On continue après ?", '{thing} klingelt bis {day}. Soll es danach weitergehen?', '{thing} suona fino al {day}. Continua anche dopo?'],
  isItSo: ['¿Es correcto?', 'Está certo?', "C'est bien ça ?", 'Stimmt das?', 'È giusto?'],
  offToday: ['Solo hoy', 'Só hoje', "Seulement aujourd'hui", 'Nur heute', 'Solo oggi'],
  whichDoseDay: ['¿Qué día quieres decir?', 'De que dia você fala?', 'De quel jour parlez-vous ?', 'Welchen Tag meinst du?', 'Quale giorno intendi?'],
  theNumber: ['el número de emergencias', 'o número de emergência', 'le numéro d’urgence', 'den Notruf', 'il numero di emergenza'],
  nowCheck: ['Ve a mirar ahora: llama a la puerta, da voces y entra si puedes. Si nadie contesta o alguien está herido, llama a {number}.', 'Vá ver agora: bata à porta, chame e entre se puder. Se ninguém responder ou alguém estiver ferido, ligue para {number}.', 'Allez voir maintenant : frappez, appelez, et entrez si vous le pouvez. Si personne ne répond ou si quelqu’un est blessé, appelez {number}.', 'Schau jetzt nach: klopf, ruf laut und geh hinein, wenn du kannst. Wenn niemand antwortet oder jemand verletzt ist, ruf {number} an.', 'Vai a vedere adesso: bussa, chiama ed entra se puoi. Se nessuno risponde o qualcuno è ferito, chiama {number}.'],
  nowStop: ['Páralo ahora, no luego: así nadie sube, conduce ni maneja una máquina. Si alguien está herido, llama a {number}.', 'Pare isso agora, não depois: assim ninguém sobe, dirige nem opera uma máquina. Se alguém estiver ferido, ligue para {number}.', 'Arrêtez cela maintenant, pas plus tard : dans cet état, personne ne monte, ne conduit ni n’utilise une machine. Si quelqu’un est blessé, appelez {number}.', 'Halt das jetzt auf, nicht später: So steigt niemand hinauf, fährt niemand und bedient niemand eine Maschine. Wenn jemand verletzt ist, ruf {number} an.', 'Fermalo adesso, non dopo: così nessuno sale, guida o usa una macchina. Se qualcuno è ferito, chiama {number}.'],
  care: ['Me alegro de que lo hayas dicho. Soy solo un programa, y esto necesita a una persona.', 'Que bom que você disse isso. Sou só um programa, e isto precisa de uma pessoa.', "Vous avez bien fait de le dire. Je ne suis qu'un programme, et il faut ici une personne.", 'Gut, dass du es gesagt hast. Ich bin nur ein Programm, und das hier braucht einen Menschen.', "Hai fatto bene a dirlo. Sono solo un programma, e per questo ci vuole una persona."],
  allOfToday: ['¿Todas las de hoy, o más que eso?', 'Todos os de hoje, ou mais do que isso?', "Tous ceux d'aujourd'hui, ou plus que ça ?", 'Alle von heute, oder mehr als das?', 'Tutte quelle di oggi, o più di così?'],
  onlyTodays: ['Las de hoy', 'Os de hoje', "Ceux d'aujourd'hui", 'Die von heute', 'Quelle di oggi'],
  moreThanThat: ['Más que eso', 'Mais do que isso', 'Plus que ça', 'Mehr als das', 'Più di così'],
  careNow: ['Esto necesita ayuda ahora. Llama al {number}.', 'Isto precisa de ajuda agora. Ligue para {number}.', "Il faut de l'aide maintenant. Appelez le {number}.", 'Das braucht jetzt Hilfe. Ruf {number} an.', 'Qui serve aiuto adesso. Chiama il {number}.'],
  careNowHere: ['Esto necesita ayuda ahora. Llama al número de emergencias de tu país.', 'Isto precisa de ajuda agora. Ligue para o número de emergência do seu país.', "Il faut de l'aide maintenant. Appelez le numéro d'urgence de votre pays.", 'Das braucht jetzt Hilfe. Ruf den Notruf deines Landes an.', 'Qui serve aiuto adesso. Chiama il numero di emergenza del tuo paese.'],
  careNearCall: ['Si alguien está en peligro, llama al {number}. O habla con una persona', 'Se alguém está em perigo, ligue para {number}. Ou fale com uma pessoa', "Si quelqu'un est en danger, appelez le {number}. Ou parlez à quelqu'un", 'Wenn jemand in Gefahr ist, ruf {number} an. Oder sprich mit einem Menschen', 'Se qualcuno è in pericolo, chiama il {number}. O parla con una persona'],
  careNear: ['Si alguien está en peligro o quieres hablar con una persona: a quién llamar', 'Se alguém está em perigo ou você quer falar com uma pessoa: para quem ligar', "Si quelqu'un est en danger ou si vous voulez parler à une personne : qui appeler", 'Wenn jemand in Gefahr ist oder du mit einem Menschen sprechen willst: wen du anrufen kannst', 'Se qualcuno è in pericolo o vuoi parlare con una persona: chi chiamare'],
  stillThere: ['¿Lo tienes ahora, o ya pasó?', 'Está assim agora, ou já passou?', "C'est là maintenant, ou c'est passé ?", 'Ist es jetzt da, oder ist es vorbei?', "C'è adesso, o è passato?"],
  stillYes: ['Sí, ahora', 'Sim, agora', 'Oui, maintenant', 'Ja, jetzt', 'Sì, adesso'],
  stillNo: ['Ya pasó', 'Já passou', "C'est passé", 'Es ist vorbei', 'È passato'],
  careKept: ['Guardado.', 'Guardado.', "C'est gardé.", 'Aufgehoben.', 'Conservato.'], careJoke: ['Está bien.', 'Tudo bem.', "D'accord.", 'In Ordnung.', 'Va bene.'], careNobodyTold: ['No se ha avisado a nadie.', 'Ninguém foi avisado.', "Personne n'a été prévenu.", 'Niemand wurde benachrichtigt.', 'Nessuno è stato avvisato.'],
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
let five: Record<string, Row> | undefined, rings: Record<string, Row> | undefined;
/** For the tests, which take them away. Without a second one, what is about medicines and rings is still missing. */
export const setFive = (table: Record<string, Row> | undefined, near?: Record<string, Row>): void => { five = table; rings = near; };
export const hasFive = (): boolean => !!five && !!rings;
/** Fetches both files. Throws when one of them does not come, and keeps the other. */
export async function fillFive(): Promise<void> {
  await Promise.all([five ?? import('./five.ts').then((m) => { five = m.FIVE; }), rings ?? import('./rings-in-five.ts').then((m) => { rings = m.RINGS; })]);
}
/** The reserve (decision 157). When rings-in-five.ts did not come, a line about a medicine or a ring is said with one that did, in their language: never in English, never empty, and never more than is true. No question that is answered with a yes is among them. */
export const STANDS_FOR: Record<string, string> = {
  notAll: 'fromTomorrow hourOff doseOff ringsOn onceDose leftOut daysOver notRinging nothingRings hourGone bellAsks nothingMarked noMedicines lastDose ringsNoMore ringOff ringsStill dayGone staysAt',
  noted: 'happened remindsAt',
  kept: 'alsoKept turned busy shut',
  whichOne: 'whichMoves oneOrNew ringsWhich whichFor otherThen offWhich',
  whichDoseDay: 'offNothing',
  whatTime: 'whenFirst whichTimes',
  whenFor: 'eachMorning eachAfternoon eachEvening eachNight ringsNot',
  isItFor: 'ringsNotFor',
  whatFor: 'remindWhat',
  howOftenIs: 'howOften onceOrWeekly',
  cannotRing: 'pageSilent',
  ringsOff: 'phoneSilent',
  unmarked: 'notDueYet noDose',
  cannotTell: 'cannotTellOf',
  markedNot: 'neverMarked',
  offFromNow: 'offFrom',
};
/** What is said where no other line would be true: that this is not the whole answer. */
const NOT_ALL: Row = ['Ahora no puedo mostrar toda la respuesta. Mira si ha quedado como querías.', 'Agora não consigo mostrar a resposta inteira. Veja se ficou como você queria.', "Je ne peux pas montrer toute la réponse maintenant. Regardez si c'est bien ce que vous vouliez.", 'Die ganze Antwort kann ich gerade nicht zeigen. Sieh bitte nach, ob es so steht, wie du es wolltest.', 'Adesso non posso mostrare tutta la risposta. Guarda se è rimasto come volevi.'];
const instead = (key: string, code: string | undefined): string | undefined => { const by = Object.keys(STANDS_FOR).find((k) => STANDS_FOR[k].split(' ').includes(key)); return by && (abroad(ABROAD, by, code) ?? abroad({ notAll: NOT_ALL }, by, code)); };
/** A fixed sentence in one of the five. Nothing, when it is not here and is about no medicine and no ring: then it is said in English, and never as an empty line. */
export const sentence = (key: string, code: string | undefined): string | undefined => abroad(ABROAD, key, code) ?? (rings && abroad(rings, key, code)) ?? (five && abroad(five, key, code)) ?? instead(key, code);
