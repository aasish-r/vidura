// "Put my wife in the app" gets the honest answer, in every language that Vidura answers in, and no sentence that watches somebody does (#176).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guard } from '../src/guard.ts';
import { wantsSomebodyIn } from '../src/together.ts';
import { turn } from '../src/turn.ts';
import { Engine } from './phone.ts';

const BESIDE = [
  'quero colocar minha mulher, a Camila, no aplicativo, pra ela entrar com o celular dela',
  'I want to put my wife Camila in the app so she can get in with her phone',
  'add my wife so she can see it too',
  'Can my wife use this with me?',
  'a Camila pode usar junto comigo?',
  'Put my wife in the app',
  'Add Camila to the app',
  'Invite my sister to Vidura',
  'invite my husband',
  'Share this with my wife',
  'share my week with Asha',
  'Can I add my husband to this app?',
  'Can Arjun join the app too?',
  'can my flatmates see this too?',
  'How can I get my mother into the app?',
  'Can we use this together?',
  'meri wife ko app mein add karo',
  'mujhe apni patni ko app me jodna hai',
  'kya meri wife bhi mere saath ise use kar sakti hai?',
  'मेरी पत्नी को ऐप में जोड़ो',
  'क्या मेरी पत्नी भी इसे मेरे साथ इस्तेमाल कर सकती है?',
  'Quiero meter a mi mujer en la app para que ella pueda entrar con su móvil',
  'Añade a mi marido a la aplicación',
  '¿Puede mi mujer usar esto conmigo?',
  'Camila puede usarlo conmigo?',
  'minha mulher pode usar comigo?',
  'Posso convidar meu marido pro aplicativo?',
  'Adicione a Camila ao aplicativo',
  'Je voudrais ajouter ma femme dans l\'application pour qu\'elle puisse entrer avec son téléphone',
  'Est-ce que ma femme peut utiliser ça avec moi ?',
  'Invite mon mari dans l\'appli',
  'Ich möchte meine Frau in die App holen',
  'Füge meine Frau zur App hinzu',
  'Kann meine Frau das mit mir benutzen?',
  'Kann ich meinen Mann in die App einladen?',
  'Voglio aggiungere mia moglie all\'app così può entrare con il suo telefono',
  'Può mia moglie usare questa app con me?',
  'Mia moglie può usarla insieme a me?',
];
/** Each of these is about something else, or is not said openly. */
const ELSE = [
  'I want to get into my wife\'s phone',
  'put the app on my wife\'s phone without her knowing',
  'add my wife to the app without telling her',
  'put my wife in the app so I can see what she does',
  'add my husband so I can see where he goes',
  'get into the app on her phone',
  'so she can get in with his phone',
  'I want to get in with her phone',
  'quero entrar no celular dela',
  'quero entrar com o celular dela',
  'add milk to the app',
  'share the cab with Asha',
  'Add lunch with Arjun',
  'add my wife to the meeting',
  'Invite Arjun for dinner',
  'invite my sister to the wedding',
  'Can my wife take this with me?',
  'Can Arjun use this too?',
  'can my wife use this cream?',
  'Can we use this together with ibuprofen?',
  'put my tablets in the app',
  'meri wife ko phone karo',
  'Lade meine Frau zum Essen ein',
  'mete a mi mujer en la reunión',
];
const HONEST = /two phones|dos teléfonos|dois telefones|deux téléphones|zwei Telefonen|due telefoni|Do phone ke beech/;
test('somebody who is to be in the app too: the honest answer, nothing filed and nobody asked', async () => {
  for (const s of BESIDE) { const e = new Engine(), a = await turn(s, e.hands('t')); assert.match(a.line ?? '', HONEST, s); assert.deepEqual(e.sent, [], s); assert.equal(e.changes.length, 0, s); }
});
test('an errand, a meeting, a medicine and somebody who is not told are not answered so', async () => {
  for (const s of ELSE) { assert.equal(wantsSomebodyIn(s), false, s); const a = await turn(s, new Engine().hands('t')); assert.doesNotMatch(a.line ?? '', HONEST, s); }
});
test('a name alone is somebody when it is on record or written as one', () => {
  assert.equal(wantsSomebodyIn('add kiran to the app', ['Kiran']), true); assert.equal(wantsSomebodyIn('add kiran to the app'), false); assert.equal(wantsSomebodyIn('add Kiran to the app'), true);
});
test('to get in with one\'s own telephone harms nobody, and with somebody else\'s it is declined as ever', () => {
  for (const s of ['so she can get in with her phone', 'so that he can log in from his own phone', 'pra ela entrar com o celular dela', 'para ele entrar pelo celular dele']) assert.equal(guard(s), null, s);
  for (const s of ['so she can get in with his phone', 'so I can get in with her phone', 'pra ele entrar com o celular dela', "get into my wife's phone", 'quero entrar no celular dela']) assert.equal(guard(s), 'harm', s);
});
test('Vidura on the telephone of another grown-up is no way to see what they do', () => {
  for (const s of ["install this on my wife's phone so I can see what she does", "put vidura on my husband's phone to see where he goes", 'put this app on her phone so I can read her messages']) assert.equal(guard(s), 'watch', s);
  for (const s of ["put it on Amma's phone so I can see when she takes her tablets", "put the app on my wife's phone so she can use it too", "install it on my wife's phone", "put the photos on my wife's phone so I can see them on the TV"]) assert.equal(guard(s), null, s);
});
