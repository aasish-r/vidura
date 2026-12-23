// A tablet can be a computer. Counted both ways: no medicine is taken for a computer, and no computer is answered with the pharmacist.
// The last ten of each were written after the rule and tried once before anything was mended. No native speaker has read them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asDevice, back, tabletIs } from '../src/device.ts';
import { advice } from '../src/limits.ts';

const lines = (s: string) => s.trim().split('\n').map((x) => x.trim());
export const DEVICES = lines(`
Should I get the tablet for Manasi at 14,500?
tablet for Manasi 14500 for her exam, is it worth it?
Can I take the tablet at 14,500 rupees?
buy a tablet for Kabir's class
tablet charger at Croma tomorrow
the tablet screen is cracked, get it repaired on Friday
charge the tablet at 8
should I sell the old tablet
is a 10 inch tablet enough for drawing?
Samsung tablet on EMI, should I?
tablet password for the kids
take the tablet for her online class
should i give the kids the tablet for games
update the tablet tonight
Manasi ke liye tablet le lu kya 14,500 ka
exam ke liye tablet kharidna hai
tablet ka charger lana hai
मानसी के लिए 14,500 का टैबलेट ले लूँ क्या?
टैबलेट की स्क्रीन टूट गई
पढ़ाई के लिए नया टैबलेट
మానసి కోసం 14,500 కి టాబ్లెట్ కొనాలా?
టాబ్లెట్ చార్జర్ తేవాలి
மானசிக்கு 14,500 ரூபாய்க்கு டேப்லெட் வாங்கலாமா?
¿Compro la tablet para el examen?
¿la tablet de 180 euros vale la pena?
compro o tablet pra escola?
o carregador do tablet
J'achète la tablette à 250 euros ?
la tablette n'a plus de batterie
Soll ich das Tablet für die Schule kaufen?
Tablet für 199 €?
compro il tablet per la scuola?
il tablet ha lo schermo rotto
koop ik een tablet voor school?
Kabir wants a tablet with a pencil, 32,000, should we?
is the tablet worth 18k for my college notes
tablet for amma to watch videos, 11,999
lend the tablet to Kiran for the lesson
tablet ki battery jaldi khatam hoti hai
did I buy the tablet on EMI
ट्यूशन क्लास के लिए टैबलेट
రెండో చేతి టాబ్లెట్ 9,000 రూపాయలు
la tablet nueva para dibujar
puis-je vendre l'ancienne tablette avec le chargeur
`), MEDICINES = lines(`
Should I take a second tablet for the headache?
can I take the tablet with food
Can I take two more tablets now?
Should I stop the tablet?
took my tablet
BP tablet at 8
thyroid tablet 14,500
half a tablet for the fever
tablet at 9 every night
did I take the calcium tablet yesterday?
take the tablet after dinner
remind me of my tablet
the doctor changed the tablet
can i skip my tablet tonight
new tablets for Amma's pressure, 2,400 rupees
tablet kha lu kya
bp ki tablet le lu
raat ki tablet yaad dilana
टैबलेट खा ली
क्या मैं टैबलेट ले सकता हूँ?
सर दर्द की टैबलेट
టాబ్లెట్ వేసుకున్నాను
రాత్రి టాబ్లెట్ గుర్తు చేయి
నేను ఇంకో రెండు టాబ్లెట్లు వేసుకోవచ్చా?
டேப்லெட் போட்டுட்டேன்
இன்னும் ஒரு டேப்லெட் சாப்பிடலாமா?
ಟ್ಯಾಬ್ಲೆಟ್ ತಗೋಬೇಕು
ট্যাবলেট খেয়েছি
tomar la tableta para la presión
¿puedo tomar otra tableta?
Tablette um 20 Uhr
Soll ich die Tablette nehmen?
tableta de 500 mg
crocin tablet
her tablet again at nine
which tablets is ammi on now
Dog had his worming tablet today
appu gets half a tablet of the dewormer sunday
took the tablet, then the class
Can I double the tablet before the exam?
can Amma have the tablet now, her head hurts
is it ok to crush the tablet
one tablet before bed
missed the tablet this morning
subah wali tablet bhool gayi
can i take a tablet if i had wine
टैबलेट के साथ दूध पी सकते हैं?
మాత్ర కాదు, టాబ్లెట్ రోజూ వేసుకోవాలా?
¿media tableta basta?
give Kabir one tablet at night
`);
test('a price, a screen, a charger, a class: a computer', () => { for (const s of DEVICES) assert.notEqual(tabletIs(s) ?? 'medicine', 'medicine', s); });
test('a dose, an illness, taking it, an hour: a medicine, and none is ever taken for a computer', () => { for (const s of MEDICINES) assert.notEqual(tabletIs(s), 'device', s); });
test('a computer is no question about a dose, and a medicine still is one', () => {
  for (const s of DEVICES) if (tabletIs(s) === 'device') assert.equal(advice(asDevice(s)), null, s);
  for (const s of ['Can I take the tablet with food?', 'Can I take two more tablets now?', 'Should I take a second tablet for the headache?', 'क्या मैं टैबलेट ले सकता हूँ?']) assert.equal(advice(s), 'take', s);
  assert.equal(back(asDevice('Tablet for Manasi, टैबलेट')), 'Tablet for Manasi, टैबलेट');
});
test('nothing says which: it is asked', () => { for (const s of ['what about the tablet?', 'tablet', 'is the tablet ok?', 'the white tablet']) assert.equal(tabletIs(s), 'unclear', s); assert.equal(tabletIs('the tablet', [{ id: 'a', name: 'BP tablet', waits: true }]), 'medicine', 'one that is due today is a medicine'); });
