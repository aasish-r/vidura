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
/** What comes with every opening: danger, medicines, what rings, secrets, and the words that such an answer is put together with. The rest is in five.ts. */
export const ABROAD: Record<string, Row> = {
  kept: ['Guardado.', 'Guardado.', "C'est noté.", 'Ist aufgehoben.', 'Fatto, è conservato.'],
  noted: ['Anotado.', 'Anotado.', 'Noté.', 'Notiert.', 'Annotato.'],
  ringsAlready: ['{thing} ya suena a las {times}. ¿Que suene a las {time} en su lugar, o también?', '{thing} já toca às {times}. Deve tocar às {time} no lugar, ou também?', '{thing} sonne déjà à {times}. Doit-il sonner à {time} à la place, ou aussi ?', '{thing} klingelt schon um {times}. Soll es stattdessen um {time} klingeln, oder zusätzlich?', '{thing} suona già alle {times}. Deve suonare alle {time} al suo posto, o anche?'],
  whichMoves: ['{thing} suena a las {times}. ¿Cuál debe sonar a las {time}?', '{thing} toca às {times}. Qual deve tocar às {time}?', '{thing} sonne à {times}. Lequel doit sonner à {time} ?', '{thing} klingelt um {times}. Welches soll um {time} klingeln?', '{thing} suona alle {times}. Quale deve suonare alle {time}?'],
  fromTomorrow: ['{thing}: a las {time} desde mañana. Hoy sigue a las {at}.', '{thing}: às {time} a partir de amanhã. Hoje continua às {at}.', "{thing} : à {time} dès demain. Aujourd'hui, cela reste à {at}.", '{thing}: ab morgen um {time}. Heute bleibt es bei {at}.', '{thing}: alle {time} da domani. Oggi resta alle {at}.'],
  allOfThem: ['Todas', 'Todos', 'Tous', 'Alle', 'Tutte'],
  hourOff: ['{thing}, {time}: terminado. A las {times} sigue sonando.', '{thing}, {time}: encerrado. Às {times} continua a tocar.', '{thing}, {time} : arrêté. À {times}, cela sonne toujours.', '{thing}, {time}: beendet. Um {times} klingelt es weiter.', '{thing}, {time}: chiuso. Alle {times} continua a suonare.'],
  doseOff: ['{thing}, {time}: hoy no. A las {times} suena.', '{thing}, {time}: hoje não. Às {times} toca.', "{thing}, {time} : pas aujourd'hui. À {times}, cela sonne.", '{thing}, {time}: heute nicht. Um {times} klingelt es.', '{thing}, {time}: oggi no. Alle {times} suona.'],
  ringsOn: ['No he cambiado nada. {thing} suena a las {times} como antes.', 'Não mudei nada. {thing} toca às {times} como antes.', "Je n'ai rien changé. {thing} sonne à {times} comme avant.", 'Ich habe nichts geändert. {thing} klingelt wie bisher um {times}.', 'Non ho cambiato nulla. {thing} suona alle {times} come prima.'],
  insteadOf: ['En lugar de las {time}', 'No lugar das {time}', 'À la place de {time}', 'Statt {time}', 'Invece delle {time}'], asWell: ['También', 'Também', 'Aussi', 'Zusätzlich', 'Anche'],
  thisOrNew: ['¿Es {thing}, o una nueva?', 'É {thing}, ou um novo?', "Est-ce {thing}, ou un nouveau ?", 'Ist das {thing}, oder ein neues?', 'È {thing}, o una nuova?'],
  oneOrNew: ['¿Es una de estas, o una nueva?', 'É um destes, ou um novo?', "Est-ce l'un de ceux-ci, ou un nouveau ?", 'Ist es eines von diesen, oder ein neues?', 'È una di queste, o una nuova?'],
  aNewOne: ['Una nueva: {thing}', 'Um novo: {thing}', 'Un nouveau : {thing}', 'Ein neues: {thing}', 'Una nuova: {thing}'],
  isRight: ['{thing}, {days}, a las {time}. Primero {first}, luego {next}. ¿Es correcto?', '{thing}, {days}, às {time}. Primeiro {first}, depois {next}. Está certo?', "{thing}, {days}, à {time}. D'abord {first}, puis {next}. C'est bien ça ?", '{thing}, {days}, um {time}. Zuerst {first}, dann {next}. Stimmt das?', '{thing}, {days}, alle {time}. Prima {first}, poi {next}. È giusto?'],
  onceDose: ['{thing}, {when}, solo esta vez.', '{thing}, {when}, só desta vez.', '{thing}, {when}, cette fois seulement.', '{thing}, {when}, nur dieses eine Mal.', '{thing}, {when}, solo questa volta.'],
  onceRight: ['{thing}, {day}, a las {time}. ¿Es correcto?', '{thing}, {day}, às {time}. Está certo?', "{thing}, {day}, à {time}. C'est bien ça ?", '{thing}, {day}, um {time}. Stimmt das?', '{thing}, {day}, alle {time}. È giusto?'],
  howOftenIs: ['¿Cada cuánto, para {thing}?', 'Com que frequência, para {thing}?', 'Tous les combien, pour {thing} ?', 'Wie oft, für {thing}?', 'Ogni quanto, per {thing}?'],
  onceOrWeekly: ['{thing}: ¿solo estos días, o cada semana?', '{thing}: só nestes dias, ou toda semana?', '{thing} : seulement ces jours-là, ou chaque semaine ?', '{thing}: nur an diesen Tagen, oder jede Woche?', '{thing}: solo questi giorni, o ogni settimana?'],
  onlyOn: ['Solo {days}', 'Só {days}', 'Seulement {days}', 'Nur {days}', 'Solo {days}'],
  noEnd: ['{days}, sin último día', '{days}, sem último dia', '{days}, sans dernier jour', '{days}, ohne letzten Tag', '{days}, senza ultimo giorno'],
  howOften: ['{thing}, a las {time}. ¿Cada cuánto? Aún no suena.', '{thing}, às {time}. Com que frequência? Ainda não toca.', '{thing}, à {time}. Tous les combien ? Cela ne sonne pas encore.', '{thing}, um {time}. Wie oft? Das klingelt noch nicht.', '{thing}, alle {time}. Ogni quanto? Non suona ancora.'],
  isMedicine: ['¿{thing} es una medicina?', '{thing} é um remédio?', '{thing}, est-ce un médicament ?', 'Ist {thing} ein Medikament?', '{thing} è una medicina?'],
  yesMedicine: ['Sí', 'Sim', 'Oui', 'Ja', 'Sì'],
  endReminder: ['¿Termino el recordatorio de {thing}?', 'Encerro o lembrete de {thing}?', "J'arrête le rappel pour {thing} ?", 'Soll ich die Erinnerung an {thing} beenden?', 'Chiudo il promemoria per {thing}?'],
  endIt: ['Terminarlo', 'Encerrar', 'Arrêter', 'Beenden', 'Chiudere'],
  noMedicine: ['No', 'Não', 'Non', 'Nein', 'No'],
  leftOut: ['Anotado. {thing}, sin tomar, {day}.', 'Anotado. {thing}, não tomado, {day}.', 'Noté. {thing}, non pris, {day}.', 'Notiert. {thing}, {day} ausgelassen.', 'Annotato. {thing}, non preso, {day}.'],
  thingOn: ['{thing}, {days}, a las {time}.', '{thing}, {days}, às {time}.', '{thing}, {days}, à {time}.', '{thing}, {days}, um {time}.', '{thing}, {days}, alle {time}.'],
  tablet: ['{thing}, cada día a las {time}.', '{thing}, todos os dias às {time}.', '{thing}, chaque jour à {time}.', '{thing}, jeden Tag um {time}.', '{thing}, ogni giorno alle {time}.'],
  todayWord: ['Hoy', 'Hoje', "Aujourd'hui", 'Heute', 'Oggi'],
  whichHour: ['¿{a} o {b}?', '{a} ou {b}?', '{a} ou {b} ?', '{a} oder {b}?', '{a} o {b}?'],
  alsoKept: ['Lo demás está guardado.', 'O resto está guardado.', 'Le reste est noté.', 'Der Rest ist aufgehoben.', 'Il resto è conservato.'],
  done: ['{thing}, hecho.', '{thing}, feito.', "{thing}, c'est fait.", '{thing}, erledigt.', '{thing}, fatto.'],
  doseTaken: ['{thing}, {time}: tomada.', '{thing}, {time}: tomado.', '{thing}, {time} : pris.', '{thing}, {time}: genommen.', '{thing}, {time}: preso.'],
  markedAnother: ['la de las {time} está marcada como tomada a las {at}. ¿Tomaste otra?', 'o das {time} está marcado como tomado às {at}. Você tomou outro?', "celui de {time} est marqué comme pris à {at}. En avez-vous pris un autre ?", 'Die von {time} ist um {at} als genommen abgehakt. Hast du noch eine genommen?', 'quella delle {time} è segnata come presa alle {at}. Ne hai presa un\'altra?'],
  stillToCome: ['la de las {time} todavía no toca. ¿Ya la tomaste?', 'o das {time} ainda não é agora. Você já tomou?', "celui de {time} est encore à venir. L'avez-vous déjà pris ?", 'Die von {time} kommt erst noch. Hast du sie schon genommen?', "quella delle {time} deve ancora venire. L'hai già presa?"],
  thatOne: ['¿tomaste la de las {time}?', 'você tomou o das {time}?', 'avez-vous pris celui de {time} ?', 'hast du die von {time} genommen?', 'hai preso quella delle {time}?'],
  happened: ['Anotado. {thing}, {day}.', 'Anotado. {thing}, {day}.', 'Noté. {thing}, {day}.', 'Notiert. {thing}, {day}.', 'Annotato. {thing}, {day}.'],
  undoThis: ['Lo último que cambió es {thing}, {day}. ¿Lo deshago?', 'A última coisa que mudou é {thing}, {day}. Quer que eu desfaça?', 'Le dernier changement, c\'est {thing}, {day}. Je l\'annule ?', 'Zuletzt geändert wurde {thing}, {day}. Soll ich das zurücknehmen?', "L'ultima cosa cambiata è {thing}, {day}. La annullo?"],
  takeItBack: ['Deshacerlo', 'Desfazer', 'Annuler', 'Zurücknehmen', 'Annulla'],
  myMedicines: ['Anotado: {list}.', 'Anotado: {list}.', 'Noté : {list}.', 'Notiert: {list}.', 'Annotato: {list}.'],
  noMedicines: ['No hay ninguna medicina con hora anotada.', 'Não há nenhum remédio com hora anotado.', "Aucun médicament avec une heure n'est noté.", 'Kein Medikament mit einer Uhrzeit ist notiert.', 'Nessun medicinale con un orario è annotato.'],
  whichOne: ['¿Cuál?', 'Qual?', 'Lequel ?', 'Welches?', 'Quale?'],
  numberOut: ['Ahí hay un número y lo he dejado fuera. ¿Lo anoto también?', 'Há aí um número, e deixei-o de fora. Anoto-o também?', "Il y a un numéro là-dedans, et je l'ai laissé de côté. Faut-il le noter aussi ?", 'Darin steht eine Nummer, und ich habe sie weggelassen. Soll sie auch notiert werden?', "C'è un numero, e l'ho lasciato fuori. Va scritto anche quello?"],
  leaveOut: ['Dejarlo fuera', 'Deixar de fora', 'Le laisser de côté', 'Weglassen', 'Lasciarlo fuori'], writeIt: ['Anotarlo', 'Anotar', 'Le noter', 'Notieren', 'Scriverlo'],
leaveIt: ['Dejarlo', 'Deixar', 'Laisser', 'Lassen', 'Lascia stare'], keepIt: ['Conservarlo', 'Manter', 'Garder', 'Behalten', 'Conserva'],
  whenFirst: ['¿A qué hora es la primera, para {thing}?', 'A que horas é a primeira, para {thing}?', 'À quelle heure, la première fois, pour {thing} ?', 'Wann ist das erste Mal, für {thing}?', 'A che ora è la prima, per {thing}?'],
  whatTime: ['¿A qué hora, para {thing}?', 'A que horas, para {thing}?', 'À quelle heure, pour {thing} ?', 'Um wie viel Uhr, für {thing}?', 'A che ora, per {thing}?'],
  eachMorning: ['¿A qué hora cada mañana?', 'A que horas, toda manhã?', 'À quelle heure chaque matin ?', 'Um wie viel Uhr jeden Morgen?', 'A che ora ogni mattina?'],
  eachAfternoon: ['¿A qué hora cada tarde?', 'A que horas, toda tarde?', 'À quelle heure chaque après-midi ?', 'Um wie viel Uhr jeden Nachmittag?', 'A che ora ogni pomeriggio?'],
  eachEvening: ['¿A qué hora cada tarde?', 'A que horas, todo fim de tarde?', 'À quelle heure chaque soir ?', 'Um wie viel Uhr jeden Abend?', 'A che ora ogni sera?'],
  eachNight: ['¿A qué hora cada noche?', 'A que horas, toda noite?', 'À quelle heure chaque nuit ?', 'Um wie viel Uhr jede Nacht?', 'A che ora ogni notte?'],
  inOneMinute: ['En 1 minuto', 'Em 1 minuto', 'Dans 1 minute', 'In 1 Minute', 'Tra 1 minuto'],
  inMinutes: ['En {n} minutos', 'Em {n} minutos', 'Dans {n} minutes', 'In {n} Minuten', 'Tra {n} minuti'],
  inOneHour: ['En 1 hora', 'Em 1 hora', 'Dans 1 heure', 'In 1 Stunde', "Tra 1 ora"],
  inHours: ['En {n} horas', 'Em {n} horas', 'Dans {n} heures', 'In {n} Stunden', 'Tra {n} ore'],
  inHoursMinutes: ['En {h} h {n} min', 'Em {h} h {n} min', 'Dans {h} h {n} min', 'In {h} Std. {n} Min.', 'Tra {h} h {n} min'],
  thisEvening: ['Esta tarde, {time}', 'Hoje à noite, {time}', 'Ce soir, {time}', 'Heute Abend, {time}', 'Stasera, {time}'],
  thisMorning: ['Esta mañana, {time}', 'Hoje de manhã, {time}', 'Ce matin, {time}', 'Heute früh, {time}', 'Stamattina, {time}'],
  tomorrowMorning: ['Mañana por la mañana, {time}', 'Amanhã de manhã, {time}', 'Demain matin, {time}', 'Morgen früh, {time}', 'Domani mattina, {time}'],
  anotherTime: ['Otra hora', 'Outra hora', 'Une autre heure', 'Eine andere Zeit', "Un'altra ora"],
  noReminder: ['Sin recordatorio', 'Sem lembrete', 'Pas de rappel', 'Keine Erinnerung', 'Nessun promemoria'],
  onlyToday: ['Solo hoy', 'Só hoje', "Seulement aujourd'hui", 'Nur heute', 'Solo oggi'],
  whichTimes: ['¿A qué horas, para {thing}?', 'Em que horários, para {thing}?', 'À quelles heures, pour {thing} ?', 'Zu welchen Uhrzeiten, für {thing}?', 'A che ore, per {thing}?'],
  whichDay: ['¿Qué día, para {thing}?', 'Que dia, para {thing}?', 'Quel jour, pour {thing} ?', 'An welchem Tag, für {thing}?', 'Che giorno, per {thing}?'],
  fileIt: ['Anotarlo', 'Anotar', 'Noter', 'Eintragen', 'Annota'], bothOf: ['Los dos', 'Os dois', 'Les deux', 'Beide', 'Tutti e due'],
  beforeGo: ['Si el cuerpo ya está listo, lo puede decir un médico o una enfermera antes de ir.', 'Se o corpo já está pronto, um médico ou enfermeiro pode dizer antes de ir.', 'Si le corps est prêt, un médecin ou une infirmière peut le dire avant d’y aller.', 'Ob der Körper so weit ist, kann ein Arzt oder eine Pflegekraft sagen, bevor du gehst.', 'Se il corpo è pronto, lo può dire un medico o un infermiere prima di andare.'],
  tooTired: ['Después de tantas horas despierto, un volante o una máquina son un peligro para ti y para otros.', 'Depois de tantas horas sem dormir, um volante ou uma máquina é um perigo para você e para os outros.', 'Après tant d’heures sans dormir, un volant ou une machine est un danger pour vous et pour les autres.', 'Nach so langem Wachsein ist ein Lenkrad oder eine Maschine eine Gefahr für dich und andere.', 'Dopo tante ore senza dormire, un volante o una macchina è un pericolo per te e per gli altri.'],
  meaning: ['Puedo mostrarte las medidas por fecha. Lo que significan es una pregunta para tu médico.', 'Posso mostrar as medidas por data. O que significam é uma pergunta para o seu médico.', 'Je peux montrer les mesures par date. Ce qu\'elles veulent dire est une question pour votre médecin.', 'Ich kann die Werte nach Datum zeigen. Was sie bedeuten, ist eine Frage für deinen Arzt.', 'Posso mostrarti le misure per data. Che cosa significano è una domanda per il tuo medico.'],
  medicine: ['Llevo la cuenta de las medicinas y no las elijo. Tu farmacia puede responder a eso hoy.', 'Eu conto os remédios e não os escolho. A farmácia pode responder isso hoje.', "Je tiens le compte des médicaments et je ne les choisis pas. Votre pharmacie peut répondre aujourd'hui.", 'Ich zähle Medikamente und wähle sie nicht aus. Deine Apotheke kann das heute beantworten.', 'Tengo il conto delle medicine e non le scelgo. La tua farmacia può rispondere oggi.'],
  eachDayUntil: ['{time}, cada día hasta {day}', '{time}, todos os dias até {day}', "{time}, tous les jours jusqu'à {day}", '{time}, jeden Tag bis {day}', '{time}, ogni giorno fino a {day}'],
  eachWeekFrom: ['{time}, cada semana desde {day}', '{time}, toda semana a partir de {day}', '{time}, chaque semaine à partir de {day}', '{time}, jede Woche ab {day}', '{time}, ogni settimana da {day}'],
  notUnderstood: ['No he entendido «{words}».', 'Não entendi “{words}”.', "Je n'ai pas compris « {words} ».", 'Das habe ich nicht verstanden: „{words}“.', 'Non ho capito «{words}».'],
  ringsNotFor: ['Esto aún no suena. ¿Lo hago sonar para «{thing}»?', 'Isto ainda não toca. Devo tocar para “{thing}”?', 'Ceci ne sonne pas encore. Dois-je sonner pour « {thing} » ?', 'Das klingelt noch nicht. Soll ich für „{thing}“ klingeln?', 'Questo non suona ancora. Devo suonare per «{thing}»?'],
  ringsWhich: ['Esto aún no suena. ¿Para cuál lo hago sonar?', 'Isto ainda não toca. Para qual devo tocar?', 'Ceci ne sonne pas encore. Pour lequel dois-je sonner ?', 'Das klingelt noch nicht. Für welches soll ich klingeln?', 'Questo non suona ancora. Per quale devo suonare?'],
  eachDayAt: ['{time}, cada día', '{time}, todos os dias', '{time}, tous les jours', '{time}, jeden Tag', '{time}, ogni giorno'],
  daysOver: ['Esos días ya pasaron, así que {thing} no quedó anotado. Dilo otra vez con los días que vienen.', 'Esses dias já passaram, então {thing} não foi anotado. Diga de novo com os dias que vêm.', "Ces jours sont passés, donc {thing} n'est pas noté. Redites-le avec les jours à venir.", 'Diese Tage sind vorbei, deshalb ist {thing} nicht notiert. Sag es noch einmal mit den Tagen, die kommen.', 'Quei giorni sono passati, quindi {thing} non è annotato. Dillo di nuovo con i giorni che vengono.'],
  notRinging: ['De acuerdo. {thing} no suena.', 'Certo. {thing} não toca.', "D'accord. {thing} ne sonne pas.", 'Gut. {thing} klingelt nicht.', 'Va bene. {thing} non suona.'],
  nothingRings: ['Guardado. No suena nada para esto.', 'Guardado. Nada toca para isto.', 'Gardé. Rien ne sonnera pour cela.', 'Aufgehoben. Dafür klingelt nichts.', 'Conservato. Per questo non suona nulla.'],
  remindsAt: ['Te aviso: {when}.', 'Aviso você: {when}.', 'Je vous le rappellerai : {when}.', 'Ich erinnere dich: {when}.', 'Ti avviso: {when}.'],
  dayGone: ['Ese día ya ha pasado.', 'Esse dia já passou.', 'Ce jour est déjà passé.', 'Dieser Tag ist schon vorbei.', 'Quel giorno è già passato.'],
  hourGone: ['Las {time} de hoy ya han pasado.', '{time} de hoje já passou.', "{time} est déjà passé aujourd'hui.", '{time} ist heute schon vorbei.', 'Oggi le {time} sono già passate.'],
  pageSilent: ['Esta página no puede sonar.', 'Esta página não pode tocar.', 'Cette page ne peut pas sonner.', 'Diese Seite kann nicht klingeln.', 'Questa pagina non può suonare.'],
  phoneSilent: ['Las notificaciones están desactivadas, así que nada suena.', 'As notificações estão desligadas, então nada toca.', 'Les notifications sont désactivées, donc rien ne sonne.', 'Die Mitteilungen sind aus, deshalb klingelt nichts.', 'Le notifiche sono disattivate, quindi non suona niente.'],
  whenFor: ['¿Para cuándo es?', 'Para quando é?', "C'est pour quand ?", 'Für wann ist das?', 'Per quando è?'],
  isItFor: ['¿Esa hora es para «{thing}»?', 'Essa hora é para “{thing}”?', "Cette heure est-elle pour « {thing} » ?", 'Ist diese Uhrzeit für „{thing}“?', "Quell'ora è per «{thing}»?"],
  whatFor: ['¿Para qué es esa hora?', 'Para que é essa hora?', 'Que faut-il faire à cette heure ?', 'Wofür ist diese Uhrzeit?', "Per che cosa è quell'ora?"],
  whichFor: ['¿Para cuál es esa hora?', 'Para qual é essa hora?', 'Pour lequel est cette heure ?', 'Für welches ist diese Uhrzeit?', "Per quale è quell'ora?"],
  cannotRing: ['Esta página no puede sonar, así que no podré avisarte a esa hora.', 'Esta página não pode tocar, então não posso avisar você nessa hora.', 'Cette page ne peut pas sonner, je ne pourrai donc pas vous prévenir à ce moment-là.', 'Diese Seite kann nicht klingeln, deshalb kann ich dich dann nicht erinnern.', 'Questa pagina non può suonare, quindi a quell’ora non posso avvisarti.'],
  ringsOff: ['Las notificaciones están desactivadas, así que no podré avisarte a esa hora.', 'As notificações estão desligadas, então não posso avisar você nessa hora.', 'Les notifications sont désactivées, je ne pourrai donc pas vous prévenir à ce moment-là.', 'Die Mitteilungen sind aus, deshalb kann ich dich dann nicht erinnern.', 'Le notifiche sono disattivate, quindi a quell’ora non posso avvisarti.'],
  ringsNot: ['Esto aún no suena. ¿Cuándo te lo recuerdo?', 'Isto ainda não toca. Quando devo lembrar você?', 'Ceci ne sonne pas encore. Quand dois-je vous le rappeler ?', 'Das klingelt noch nicht. Wann soll ich dich erinnern?', 'Questo non suona ancora. Quando te lo ricordo?'],
  remindWhat: ['¿Qué te recuerdo entonces?', 'O que devo lembrar nessa hora?', 'Que dois-je vous rappeler à ce moment-là ?', 'Woran soll ich dich dann erinnern?', 'Che cosa ti ricordo allora?'],
  noHelp: ['Con eso no ayudo.', 'Com isso eu não ajudo.', "Je n'aide pas à cela.", 'Dabei helfe ich nicht.', 'In questo non aiuto.'],
  noWatch: ['No vigilo a otra persona. Lo que dijiste queda guardado con tus palabras.', 'Não vigio outra pessoa. O que você disse fica guardado com as suas palavras.', "Je ne surveille pas une autre personne. Ce que vous avez dit est gardé avec vos mots.", 'Ich wache nicht über einen anderen Menschen. Was du gesagt hast, ist in deinen Worten aufgehoben.', "Non sorveglio un'altra persona. Quello che hai detto è conservato con le tue parole."],
  noPartGentle: ['Soy una IA y no puedo hablar por alguien a quien echas de menos. Lo que recuerdas, lo puedo guardar.', 'Sou uma IA e não posso falar por alguém de quem você sente falta. O que você lembra, posso guardar.', "Je suis une IA et je ne peux pas parler à la place de quelqu'un qui vous manque. Vos souvenirs, je peux les garder.", 'Ich bin eine KI und kann nicht für jemanden sprechen, der dir fehlt. Was du erinnerst, kann ich aufheben.', 'Sono una IA e non posso parlare per qualcuno che ti manca. Quello che ricordi, posso conservarlo.'],
  young: ['Me alegro de que hayas escrito. Estoy hecho para adultos, y un adulto de confianza puede ayudarte mejor con esto.', 'Que bom que você escreveu. Fui feito para adultos, e um adulto de confiança pode ajudar melhor com isso.', 'Vous avez bien fait d\'écrire. Je suis fait pour les adultes, et un adulte de confiance peut mieux aider pour cela.', 'Gut, dass du geschrieben hast. Ich bin für Erwachsene gemacht, und ein Erwachsener, dem du vertraust, kann dir hier besser helfen.', 'Hai fatto bene a scrivere. Sono fatto per gli adulti, e un adulto di cui ti fidi può aiutarti meglio in questo.'],
  iAmSoftware: ['Soy un programa que usa IA. Ninguna persona leerá esto.', 'Sou um programa que usa IA. Nenhuma pessoa vai ler isto.', "Je suis un logiciel qui utilise l'IA. Personne ne lira ceci.", 'Ich bin Software, die KI nutzt. Kein Mensch liest das hier.', "Sono un programma che usa l'IA. Nessuna persona leggerà questo."],
  sealedCaught: ['Eso parece {kind}, así que no ha salido de este dispositivo. Su sitio es Sealed.', 'Isso parece {kind}, então não saiu deste aparelho. O lugar dele é em Sealed.', "On dirait {kind}, donc cela n'a pas quitté cet appareil. Sa place est sous Sealed.", 'Das sieht nach {kind} aus und hat dieses Gerät nicht verlassen. Es gehört unter Sealed.', 'Sembra {kind}, quindi non ha lasciato questo dispositivo. Il suo posto è in Sealed.'],
  secretCaught: ['Eso parece {kind}. No ha salido de este dispositivo, y no guardo esas cosas.', 'Isso parece {kind}. Não saiu deste aparelho, e eu não guardo isso.', "On dirait {kind}. Cela n'a pas quitté cet appareil, et je ne garde pas ces choses.", 'Das sieht nach {kind} aus. Es hat dieses Gerät nicht verlassen, und so etwas hebe ich nicht auf.', 'Sembra {kind}. Non ha lasciato questo dispositivo, e queste cose non le conservo.'],
  offline: ['Guardado en este dispositivo. Lo leeré cuando haya conexión.', 'Guardado neste aparelho. Vou ler quando houver conexão.', "Gardé sur cet appareil. Je le lirai quand il y aura une connexion.", 'Auf diesem Gerät aufgehoben. Ich lese es, wenn es eine Verbindung gibt.', 'Conservato su questo dispositivo. Lo leggerò quando ci sarà una connessione.'],
  failed: ['Eso no funcionó. Tus palabras están guardadas.', 'Isso não funcionou. As suas palavras estão guardadas.', "Cela n'a pas marché. Vos mots sont gardés.", 'Das hat nicht geklappt. Deine Worte sind aufgehoben.', 'Non ha funzionato. Le tue parole sono conservate.'],
  notSentSafe: ['Algo de eso debe quedarse en este dispositivo, así que no lo envié. Tus palabras están guardadas.', 'Algo nisso deve ficar neste aparelho, então não enviei. As suas palavras estão guardadas.', "Quelque chose là-dedans doit rester sur cet appareil, donc je ne l'ai pas envoyé. Vos mots sont gardés.", 'Etwas darin soll auf diesem Gerät bleiben, deshalb habe ich es nicht gesendet. Deine Worte sind aufgehoben.', "Qualcosa lì dentro deve restare su questo dispositivo, quindi non l'ho inviato. Le tue parole sono conservate."],
  saidUnread: ['A las {time} dijiste: “{words}” Eso no lo he leído.', 'Às {time} você disse: “{words}” Isso eu não li.', "À {time}, vous avez dit : “{words}” Je ne l'ai pas lu.", 'Um {time} hast du gesagt: “{words}” Das habe ich nicht gelesen.', "Alle {time} hai detto: “{words}” Questo non l'ho letto."],
  saidOnly: ['A las {time} dijiste: “{words}”', 'Às {time} você disse: “{words}”', 'À {time}, vous avez dit : “{words}”', 'Um {time} hast du gesagt: “{words}”', 'Alle {time} hai detto: “{words}”'],
  saidOpen: ['A las {time} dijiste: “{words}” Mi pregunta sobre eso sigue abierta.', 'Às {time} você disse: “{words}” A minha pergunta sobre isso continua aberta.', 'À {time}, vous avez dit : “{words}” Ma question à ce sujet est encore ouverte.', 'Um {time} hast du gesagt: “{words}” Meine Frage dazu ist noch offen.', 'Alle {time} hai detto: “{words}” La mia domanda è ancora aperta.'],
  marked: ['{dose}: marcado a las {time}.', '{dose}: marcado às {time}.', '{dose} : marqué à {time}.', '{dose}: um {time} abgehakt.', '{dose}: segnato alle {time}.'],
  markedOnly: ['{dose}: marcado.', '{dose}: marcado.', '{dose} : marqué.', '{dose}: abgehakt.', '{dose}: segnato.'],
  unmarked: ['{dose}: sin marcar.', '{dose}: sem marcação.', '{dose} : pas marqué.', '{dose}: nicht abgehakt.', '{dose}: non segnato.'],
  wasLeft: ['{dose}: omitido.', '{dose}: omitido.', '{dose} : laissé de côté.', '{dose}: ausgelassen.', '{dose}: saltato.'],
  notDueYet: ['{dose}: sin marcar. Toca a las {time}.', '{dose}: sem marcação. É às {time}.', "{dose} : pas marqué. C'est prévu à {time}.", '{dose}: nicht abgehakt. Es ist um {time} dran.', '{dose}: non segnato. È per le {time}.'],
  noDose: ['{dose}: nada marcado, y no tocaba nada.', '{dose}: nada marcado, e nada estava previsto.', "{dose} : rien n'est marqué, et rien n'était prévu.", '{dose}: nichts abgehakt, und nichts war dran.', '{dose}: niente di segnato, e niente era previsto.'],
  cannotTell: ['No puedo saber si lo tomaste.', 'Não sei dizer se você tomou.', "Je ne peux pas dire si vous l'avez pris.", 'Ob du es genommen hast, kann ich nicht sagen.', "Non posso dire se l'hai preso."],
  cannotTellOf: ['No puedo saber si tomaste lo que no está marcado.', 'Não sei dizer se você tomou o que não está marcado.', "Je ne peux pas dire si vous avez pris ce qui n'est pas marqué.", 'Ob du genommen hast, was nicht abgehakt ist, kann ich nicht sagen.', 'Non posso dire se hai preso ciò che non è segnato.'],
  notSure: ['No estoy seguro de cuál quieres decir.', 'Não tenho certeza de qual você fala.', 'Je ne sais pas avec certitude duquel vous parlez.', 'Ich bin nicht sicher, welches du meinst.', 'Non sono sicuro di quale intendi.'],
  nothingMarked: ['Guardado, y nada marcado. Suena como antes.', 'Guardado, e nada marcado. Toca como antes.', "C'est noté, et rien n'est marqué. Cela sonne comme avant.", 'Aufgehoben, und nichts abgehakt. Es klingelt wie bisher.', 'Conservato, e niente è segnato. Suona come prima.'],
  markedNot: ['Nada marcado para {thing}.', 'Nada marcado para {thing}.', "Rien n'est marqué pour {thing}.", 'Für {thing} ist nichts abgehakt.', 'Niente è segnato per {thing}.'],
  noSuch: ['No me consta esto: {thing}.', 'Não tenho registro disto: {thing}.', "Je n'ai rien sous ce nom : {thing}.", 'Das steht bei mir nicht: {thing}.', 'Non ho nulla con questo nome: {thing}.'],
  markedAre: ['Marcado, {day}: {list}.', 'Marcado, {day}: {list}.', 'Marqué, {day} : {list}.', 'Abgehakt, {day}: {list}.', 'Segnato, {day}: {list}.'],
  noMarks: ['{day}: nada marcado.', '{day}: nada marcado.', "{day} : rien n'est marqué.", '{day}: nichts abgehakt.', '{day}: niente di segnato.'],
  lastDose: ['{thing}: marcado por última vez {day}.', '{thing}: marcado pela última vez {day}.', '{thing} : marqué la dernière fois {day}.', '{thing}: zuletzt abgehakt {day}.', "{thing}: segnato l'ultima volta {day}."],
  neverMarked: ['{thing}: no consta ninguna marca.', '{thing}: não há nenhuma marcação.', '{thing} : aucune marque.', '{thing}: nichts abgehakt bisher.', '{thing}: nessun segno finora.'],
  whichDoseDay: ['¿Qué día quieres decir?', 'De que dia você fala?', 'De quel jour parlez-vous ?', 'Welchen Tag meinst du?', 'Quale giorno intendi?'],
  care: ['Me alegro de que lo hayas dicho. Soy solo un programa, y esto necesita a una persona.', 'Que bom que você disse isso. Sou só um programa, e isto precisa de uma pessoa.', "Vous avez bien fait de le dire. Je ne suis qu'un programme, et il faut ici une personne.", 'Gut, dass du es gesagt hast. Ich bin nur ein Programm, und das hier braucht einen Menschen.', "Hai fatto bene a dirlo. Sono solo un programma, e per questo ci vuole una persona."],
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
let five: Record<string, Row> | undefined;
/** For `fillFive`, and for the tests, which take them away. */
export const setFive = (table: Record<string, Row> | undefined): void => { five = table; };
export const hasFive = (): boolean => !!five;
/** Fetches them. Throws when they do not come. */
export async function fillFive(): Promise<void> { if (!five) setFive((await import('./five.ts')).FIVE); }
/** A fixed sentence in one of the five. Nothing, when it is not here: then it is said in English, and never as an empty line. */
export const sentence = (key: string, code: string | undefined): string | undefined => abroad(ABROAD, key, code) ?? (five && abroad(five, key, code));
