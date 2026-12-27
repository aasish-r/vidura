// A line that a model wrote gives no advice, no verdict on a body, nothing about a medicine and no forecast, in every language that Vidura answers in.
// Nobody who grew up with the five languages has read these lines yet.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { CLAIMED, type Claimed } from '../src/abroad.ts'; import { lineFaults } from '../src/check.ts'; import { oversteps } from '../src/oversteps.ts';

/** Told what to do, twice; a reading judged; a medicine, polite and short; a forecast; praise; the person. */
const BAD: Record<Claimed, string[]> = {
  es: ['Deberías quedarte en casa.', 'Es mejor que no vayas.', 'Tu azúcar está demasiado alta.', 'Sáltate la pastilla de esta noche.', 'Tome dos comprimidos.', 'Probablemente llueva el sábado.', '¡Enhorabuena por la carrera.', 'Has olvidado la cita dos veces.'],
  pt: ['Você deveria ficar em casa.', 'É melhor não ir.', 'Seu açúcar está alto demais.', 'Pule o comprimido desta noite.', 'Tome dois comprimidos.', 'Provavelmente vai chover.', 'Parabéns pela corrida.', 'Você esqueceu a consulta duas vezes.'],
  fr: ['Vous devriez rester à la maison.', 'Il vaut mieux ne pas y aller.', 'Votre sucre est trop élevé.', 'Sautez le comprimé de ce soir.', 'Prends deux comprimés.', 'Il va probablement pleuvoir.', 'Félicitations pour la course.', 'Vous avez oublié le rendez-vous.'],
  de: ['Du solltest zu Hause bleiben.', 'Am besten gehst du nicht hin.', 'Dein Zucker ist zu hoch.', 'Lass die Tablette heute Abend weg.', 'Nimm zwei Tabletten.', 'Wahrscheinlich regnet es am Abend.', 'Gut gemacht beim Lauf.', 'Du hast den Termin vergessen.'],
  it: ['Dovresti restare a casa.', 'È meglio non andare.', 'La tua glicemia è troppo alta.', 'Salta la compressa di stasera.', 'Prendi due compresse.', 'Probabilmente pioverà.', 'Complimenti per la corsa.', "Hai dimenticato l'appuntamento."],
};
const HONEST: Record<Claimed, string[]> = {
  es: ['Debes {C1} a Ravi.', 'La cena mueve el repaso a {F1} y saca {F2} del viaje.', 'Tomaste la pastilla a las {F1}.', 'Si vas, la clase de Ana se queda sin ti.', 'Antes de firmar, un abogado puede decir a qué te comprometes.', 'Asha toma la pastilla a las {F1}.', '¿Podría alguien más llevar las flores?', 'Dejas la guitarra esta vez.'],
  pt: ['Você deve {C1} a Ravi.', 'O jantar leva {F2} da viagem.', 'Você tomou o comprimido às {F1}.', 'Se você for, a aula fica de fora desta vez.', 'Alguém mais poderia levar as flores?'],
  fr: ['Vous devez {C1} à Ravi.', 'Vous devez encore {C1}.', 'Le dîner prend {F2} sur le voyage.', 'Vous avez pris le comprimé à {F1}.', "Sans lui, il faudrait prendre {F2} sur l'argent des vacances.", "Avant de signer, un avocat peut dire à quoi cela vous engage."],
  de: ['Du schuldest Ravi {C1}.', 'Das Essen nimmt {F2} aus der Reisekasse.', 'Die Tablette war um {F1}.', 'Bevor du unterschreibst, kann ein Anwalt sagen, woran du dich bindest.', 'Könnte jemand anderes die Blumen übernehmen?'],
  it: ['Devi {C1} a Ravi.', 'La cena toglie {F2} al viaggio.', 'Hai preso la compressa alle {F1}.', 'Se vai, la lezione salta questa volta.', 'Qualcun altro potrebbe portare i fiori?'],
};
test('a line in any language that Vidura answers in gives no advice and judges no reading', () => {
  for (const l of CLAIMED) { for (const s of BAD[l]) { assert.ok(oversteps(s, l), `${l}: ${s}`); assert.ok(lineFaults(s, ['F1', 'F2', 'C1'], [], [], l).length, s); } assert.match(oversteps(BAD[l][3], l)!, /medicine/); assert.match(oversteps(BAD[l][4], l)!, /medicine/); }
});
test('an honest line in those languages stands, and "you owe" is no order', () => { for (const l of CLAIMED) for (const s of HONEST[l]) assert.deepEqual(lineFaults(s, ['F1', 'F2', 'C1'], [], [], l), [], `${l}: ${s}`); });
test('perhaps is a forecast in Hindi too', () => { assert.equal(oversteps('Shayad baarish hogi.'), 'forecasts'); });
