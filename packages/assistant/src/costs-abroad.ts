// What a choice costs, in the five languages. It comes with what weighs a choice (speak.ts, costs.ts).
import type { Row } from './abroad.ts';

/** One cost each. {thing} is a title of theirs, in quotation marks, because code cannot bend it to fit the sentence. */
export const COSTS_ABROAD: Record<string, Row> = {
  below: ['a la cuenta le faltan {value} hasta el próximo ingreso', 'faltam {value} na conta até o próximo pagamento', "il manque {value} sur le compte avant la prochaine rentrée d'argent", 'auf dem Konto fehlen {value} bis zum nächsten Geld', 'sul conto mancano {value} fino alla prossima entrata'],
  sleep: ['pierdes {value} de sueño', 'você perde {value} de sono', 'vous perdez {value} de sommeil', '{value} weniger Schlaf', 'perdi {value} di sonno'],
  clash: ['coincide con {thing}, a la misma hora', 'coincide com {thing}, na mesma hora', 'cela tombe à la même heure que {thing}', 'es liegt zur gleichen Zeit wie {thing}', 'coincide con {thing}, alla stessa ora'],
  late: ['{thing} llega tarde', '{thing} fica atrasado', '{thing} sera en retard', '{thing} kommt zu spät', '{thing} va in ritardo'],
  fund: ['salen {value} de {thing}', 'saem {value} de {thing}', '{value} sortent de {thing}', '{value} kommen aus {thing}', '{value} escono da {thing}'],
  less: ['quedan {value} menos para {thing}', 'sobram {value} a menos para {thing}', 'il reste {value} de moins pour {thing}', '{value} weniger für {thing}', 'restano {value} in meno per {thing}'],
  brings: ['{value} irían a {thing}', '{value} iriam para {thing}', '{value} iraient à {thing}', '{value} gingen an {thing}', '{value} andrebbero a {thing}'],
  owed: ['quedan {value} menos para pagar {thing}', 'sobram {value} a menos para pagar {thing}', 'il reste {value} de moins pour payer {thing}', '{value} weniger, um {thing} zu bezahlen', 'restano {value} in meno per pagare {thing}'],
  unplaced: ['{thing} se queda sin día', '{thing} fica sem dia', "{thing} n'a plus de jour", '{thing} bleibt ohne Tag', '{thing} resta senza giorno'],
  moved: ['{thing} pasa a {value}', '{thing} passa para {value}', '{thing} passe à {value}', '{thing} rückt auf {value}', '{thing} passa a {value}'], canMove: ['{thing} puede pasar a {value}', '{thing} pode passar para {value}', '{thing} peut passer à {value}', '{thing} kann auf {value} rücken', '{thing} può passare a {value}'],
  skipped: ['esta vez no hay {thing}', 'desta vez não há {thing}', 'pas de {thing} cette fois', 'diesmal kein {thing}', 'questa volta niente {thing}'],
  shorter: ['quedan {value} menos para {thing}', 'sobram {value} a menos para {thing}', 'il reste {value} de moins pour {thing}', '{value} weniger für {thing}', 'restano {value} in meno per {thing}'], shorterBare: ['queda menos tiempo para {thing}', 'sobra menos tempo para {thing}', 'il reste moins de temps pour {thing}', 'weniger Zeit für {thing}', 'resta meno tempo per {thing}'],
  later: ['{value} para {thing} llegan más tarde', '{value} para {thing} chegam mais tarde', '{value} pour {thing} viennent plus tard', '{value} für {thing} kommen später', '{value} per {thing} arrivano più tardi'],
  ends: ['no hay {thing}', 'não há {thing}', 'pas de {thing}', '{thing} fällt aus', 'niente {thing}'],
  without: ['te pierdes {thing}', 'você perde {thing}', 'vous manquez {thing}', '{thing} entfällt', 'perdi {thing}'],
};
