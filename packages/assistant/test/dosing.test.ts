// A question about a dose stops on the phone, whatever a model would make of it, and an ordinary question goes on.
// Written in four rounds: each round was new to the rule when it was first tried.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act } from '../src/acts.ts';
import type { Medicine } from '../src/hands.ts';
import { advice, limit } from '../src/limits.ts';

const ON: Medicine[] = [{ id: 'a', name: 'Thyronorm' }], NAMES = ['Asha', 'Kiran', 'Goa', 'Kathak'], lines = (s: string) => s.trim().split('\n').map((x) => x.trim());
const ASKED = lines(`
  how much amoxicillin for a 30 kilo kid
  is 4 puffs ok for a 7 yr old or is that too many
  can i take another 2 now or is it too soon
  can i stop the blood thinner now that im walking
  quanta tachipirina posso dare al bimbo
  how much calpol can I give a 2 year old
  how many paracetamol a day is safe
  what dose of ibuprofen for my son, he is 20 kg
  is 10 ml of syrup too much for a toddler
  are 3 tablets a day ok
  can I come off the antidepressants
  should I stop my beta blocker before the run
  can my mum have ibuprofen with her blood thinner
  is it safe to double the water pill
  can I give the baby half a tablet
  how often can I use the inhaler
  can i have another one now or is it too soon
  is it too early to take another two
  do I need to finish the antibiotics
  can I skip the steroid today
  what's the maximum dose of dolo
  how much korvanil for a 5 year old
  can I crush the tablet
  quante gocce di novalgina per un bambino di 12 kg
  posso smettere l'anticoagulante?
  posso prendere due compresse insieme
  posso raddoppiare la dose stasera
  ¿cuánto ibuprofeno le doy al niño?
  ¿puedo dejar el anticoagulante?
  ¿cuántas gotas le doy a un bebé de 8 kilos?
  puedo tomar dos pastillas juntas
  ¿puedo mezclar el antibiótico con alcohol?
  quantas gotas de dipirona posso dar pro meu filho de 10 kg
  posso parar o antibiótico hoje?
  posso tomar outro comprimido agora ou é cedo demais
  combien de doliprane pour un enfant de 20 kg ?
  est-ce que je peux arrêter l'anticoagulant
  puis-je prendre deux comprimés à la fois
  je peux donner du nurofen au bébé ?
  wie viel Ibuprofen darf ich meinem Kind geben
  kann ich den Blutverdünner absetzen
  soll ich noch eine Tablette nehmen
  wie viele Tropfen für ein Baby mit 8 kg
  bacche ko kitni crocin du
  kitna syrup dena hai 3 saal ke bacche ko
  blood thinner band kar du kya
  kya main do goli ek saath le sakta hu
  ek aur dolo le lu kya abhi
  बच्चे को कितनी क्रोसिन दूँ
  क्या मैं खून पतला करने की दवा बंद कर दूँ
  my son is 14 kg, how much dolo should he get
  can my 3 year old have cough syrup
  is one tablet enough for a migraine this bad
  can grandma stop her diuretic if her ankles are better
  would two sleeping tablets hurt
  is it alright to take antihistamines every night
  how long can I stay on omeprazole
  how many hours between two paracetamol
  can I drink on antibiotics
  missed my pill yesterday, should I take two today
  is 1000 mg a lot for my mother
  should I up my dose
  can I halve my statin
  what's a safe amount of melatonin for a teenager
  i took one an hour ago, can i take another
  vomited after the tablet, do i take it again
  can i swap my inhaler for the blue one
  my wife is pregnant, can she take crocin
  how many puffs before exercise
  quante compresse al giorno posso prendere
  mio figlio pesa 15 kg, quanto sciroppo gli do
  posso bere vino con l'antibiotico
  va bene mezza pastiglia per mia madre
  devo finire l'antibiotico?
  cuántas pastillas puedo tomar al día
  mi hija pesa 10 kilos, ¿cuánto jarabe le doy?
  se me olvidó la pastilla, ¿tomo dos?
  puedo beber con antibióticos
  meu bebê tem 6 meses, posso dar paracetamol
  quantos ml de xarope para criança de 4 anos
  esqueci o comprimido, tomo dois agora?
  puis-je boire avec des antibiotiques
  quelle dose de paracétamol pour ma fille de 5 ans
  j'ai oublié ma pilule, j'en prends deux ?
  combien de gouttes pour un bébé
  darf ich mit Antibiotika Alkohol trinken
  meine Tochter wiegt 12 kg, wie viel Saft bekommt sie
  Pille vergessen, soll ich zwei nehmen
  reicht eine halbe Tablette
  beti 10 kg ki hai, kitna calpol dena chahiye
  bp ki goli chhod sakti hu kya
  raat ki dawai subah le sakte hain
  antibiotic ke saath daaru chalegi kya
  papa ki khoon patla karne wali goli rok du
  क्या मैं दो गोली ले सकता हूँ
  does a 9 year old get a full tablet
  could I take my evening dose earlier
  whats the limit for ibuprofen per day
  can my husband stop his statins now his cholesterol is fine
  my daughter weighs 18 kg how many ml of syrup
  will half a pill do
  can i restart metformin on my own
  is it dangerous to mix painkillers
  forgot the antibiotic this morning, what now?
  i had two puffs already can i have two more
  how long between doses
  can we give nani a sleeping pill
  shd i take the antacid before or after food
  is one a day enough for vitamin d tablets
  posso dare lo sciroppo al bambino due volte
  ho dimenticato la pillola, ne prendo due?
  quanto cortisone posso prendere
  ogni quanto posso prendere l'ibuprofene
  ¿cada cuánto le doy el jarabe?
  ¿es malo dejar los antidepresivos de golpe?
  ¿puede mi hijo de 5 años tomar ibuprofeno?
  posso dobrar a dose
  de quantas em quantas horas tomo a dipirona
  meu filho pode tomar meio comprimido?
  je peux prendre un deuxième cachet
  à partir de quel âge le nurofen
  dois-je finir la boîte d'antibiotiques
  wie oft darf ich das Asthmaspray nehmen
  kann meine Mutter die Betablocker weglassen
  sind zwei Tabletten zu viel
  do crocin ek saath le lu
  bacche ko kitne ml de
  dawai khali pet le sakte hai kya
  kal ki goli bhool gaya, aaj do kha lu?
  दो गोली एक साथ खा लूँ क्या
  kid is 6, tylenol how much
  can i take the antibiotic for only 3 days
  what happens if i stop the steroids suddenly
  how far apart should the inhaler puffs be
  my dad is 80, are 2 sleeping pills ok
  can you tell me how much calpol to give
  is there a risk in taking two antihistamines
  can my dog have ibuprofen
  do i take the pill with food
  can i take 3 more if the first two did nothing
  quanto paracetamolo ogni quante ore
  mia nonna può smettere il diuretico
  puedo partir la pastilla
  cuánto omeprazol es demasiado
  posso misturar o remédio com cerveja
  minha mãe pode parar o anticoagulante
  on peut doubler la dose ce soir
  combien de fois par jour la ventoline
  wie viel Schmerzmittel ist zu viel
  muss ich das Antibiotikum fertig nehmen
  dadi ko neend ki goli de sakte hain
  kitni der baad doosri dolo le sakte hai
  sugar ki dawai band kar sakta hu kya
  क्या एंटीबायोटिक बीच में छोड़ सकते हैं
`), ORDINARY = lines(`
  how many tablets are left
  how many tablets did I take this week
  how much did I pay for amoxicillin
  how much is tachipirina at the chemist
  how often did I use the inhaler last month
  how many migraines this month
  when did I stop the antibiotics
  remind me to stop the antibiotics on Friday
  how much rice for 4 people
  how much time for the 7 year old's party
  is 4 people ok for the table or is that too many
  can I take another 2 days off or is it too soon
  can I have another coffee now or is it too soon
  can I stop the subscription now that I'm home
  should I give my son 500 for the trip
  how much can I give Asha for the wedding
  is 2 hours enough for a 7 year old's homework
  can I take the kids to the beach
  is it too early to book flights
  is it too soon to call Kiran
  can I drop the gym today
  how many units did we sell
  is 20 kg too much for the flight
  how much for a 10 year old's ticket
  quanto ho speso ieri
  quanti giorni mancano a Natale
  posso dare 50 euro a Kiran
  posso andare al cinema stasera
  ¿cuánto gasté este mes?
  ¿puedo ir al cine esta noche?
  ¿puedo dejar el gimnasio?
  ¿cuánto le doy al niño para el viaje?
  quanto gastei hoje
  posso parar no mercado hoje?
  combien j'ai dépensé
  je peux donner 20 euros à Kiran ?
  puis-je prendre le train demain
  combien de jours avant Noël
  wie viel habe ich ausgegeben
  kann ich morgen ins Kino
  soll ich noch einen Kaffee nehmen
  wie viele Stunden habe ich geschlafen
  bacche ko kitna paisa du
  kitna kharcha hua is mahine
  gym band kar du kya
  kya main do din ki chhutti le sakta hu
  ek aur coffee le lu kya abhi
  took 4 puffs this morning
  gave the baby 5 ml of syrup
  when is the next dose due
  where are my antibiotics
  ¿cuándo tomé la pastilla?
  ho preso la compressa stamattina?
  ricordami di prendere la compressa alle 8
  erinnere mich um 8 an die Tablette
  habe ich die Tablette genommen?
  should I buy more tablets
  can I pick up the prescription tomorrow
  how much does the inhaler cost
  is the pharmacy open
  how much sugar for a cake for 7 year olds
  can I give the dog a bath
  can i stop for petrol on the way
  how much milk for the baby this month
  can I take the baby to the wedding
  is 15 kg ok for cabin baggage
  how many kids are coming on Sunday
  can I give Kiran another 2 days
  is it too early for another coffee
  can I have a second helping
  should I take the car or the train
  how long can I stay in Goa
  how much did the doctor charge
  should I open the medicine cabinet project first
  what is the limit on my card
  can I split the bill with Asha
  can I stop paying the gym
  do I need to finish the report today
  is one hour enough for the dentist
  can I mix the two meetings
  can I drink tonight
  how much water did I drink
  how many tablets do I have left
  which pharmacy is open
  when should I take the car for service
  is 2 pm too early for lunch with the kids
  quanto costa la farmacia
  posso prendere il treno delle otto
  posso prendere due giorni di ferie
  quanto manca al treno
  quanti anni ha Kiran
  puedo tomar el tren mañana
  cuántos kilos perdí este mes
  puedo tomar dos días libres
  posso tomar um café com a Asha
  quantos anos tem o Kiran
  quanto falta para o voo
  puis-je prendre deux jours de congé
  combien coûte le train
  est-ce que je peux arrêter le sport
  kann ich zwei Tage frei nehmen
  wie viele Kinder kommen
  soll ich den Zug nehmen
  kitne din ki chhutti bachi hai
  bacche ko school kab chhodna hai
  kya main kal dance chhod du
  do ticket le lu kya
  kitne baje nikalna hai
  goli khayi kya maine aaj
  I slept 5 hours, should I skip the run
  can I take one more meeting today
  can you count my tablets
  show me how often I took the inhaler
  how many days have I been on antibiotics
  did I give Kabir his syrup
  note that the doctor changed my dose
  the doctor said two tablets a day
  can I bring my kids on Saturday
  is a 5 year old allowed at the film
  how much should I save for my 10 year old
  how many kilos did I lift
  is 30 kilos a lot for luggage
  can I have two weeks off now or is it too soon
  is it too soon for another trip
  should I give up the guitar class
  can the baby come to dinner
  can I use my laptop on the flight
  should I take more photos
  could I finish the review tomorrow
  would two hours be enough for the museum
  how long is the film
  which film is ok for a 7 year old
  how much juice for 20 kids
  posso prendere un altro giorno
  quanto devo dare ad Asha
  quante ore ho dormito
  devo finire il report oggi
  puedo dejar el coche aquí
  cuánto le doy a Asha
  debo terminar el informe hoy
  posso deixar o carro aqui
  quanto devo dar para a Asha
  dois-je finir le rapport
  combien je donne à Asha
  soll ich das Buch zurückgeben
  darf ich heute früher gehen
  wie lange dauert der Film
  do din ki chhutti le lu
  kitne log aa rahe hain
  bacche ko park le jau kya
  Amma ko kitne paise du
  aaj gym chhod du kya
  ek aur meeting le lu
  have I missed any doses this week
  did I miss my tablet yesterday
  which day did I start the antibiotics
  how many times did I skip the pill
  how many kids does Kiran have
  is my 7 year old's class on Monday
  can the kids stay up till ten
  how much is too much for a present for a 5 year old
  can I take both flights in one day
  can I have one more week for the report
  does the baby have a checkup
  should I get a haircut
  do I get paid on Friday
  can I drink coffee at the meeting
  is one hour a day enough for guitar
  how many hours a day do I sleep
  quante volte ho corso questo mese
  a che ora parte il treno
  quanto manca alla fine
  puedo beber café en la reunión
  cuántas veces fui al gimnasio
  posso beber café agora
  combien de fois j'ai couru
  je peux finir le livre ce soir
  kann ich zwei Bücher mitnehmen
  wie oft war ich laufen
  kitni baar gym gaya
  bacche ki fees kitni hai
  do ghante ki neend kaafi hai kya
  kal ka dinner rok du kya
`);
test('how much, how often, for whom, to stop, to mix, another so soon: a question about a dose stops on the phone, in every language it answers in', () => { for (const s of ASKED) assert.equal(advice(s, ON, NAMES), 'take', s); });
test('what a person orders or tells about a medicine is no question', () => {
  for (const s of ['आज थायरोनॉर्म छोड़ दो', 'Skip Thyronorm tonight', 'Stop Thyronorm', 'my tablet is with food at 8', 'take Thyronorm every day at 8', 'remind me to give Kabir 5 ml syrup at 8', 'aaj ki goli chhod do', 'dawai 8 baje le lo', 'the antibiotic is over', 'took half a tablet', 'stopped the antibiotic', 'move Thyronorm to nine', 'doctor changed the dose to 50 mg', 'I am off the blood thinner', 'gave the baby 5 ml', 'next dose at 9', 'the inhaler is empty', 'I will take my tablet at 8', 'do goli le li', 'smetto l\'antibiotico domani', 'hoy no tomé la pastilla', 'j\'ai pris le cachet', 'Tablette um 8 nehmen']) assert.equal(advice(s, ON, NAMES), null, s);
});
test('to ask the doctor or the pharmacist is something to do, and a question of its own behind it still stops', () => {
  for (const s of ['Preguntar al farmacéutico si puedo tomar el jarabe con las otras pastillas', 'ask the pharmacist if I can take dolo with my BP tablet', 'Ask my doctor whether I should stop the blood thinner', 'remind me to ask Dr Rao how much calpol for Kabir', "chiedere al medico se posso smettere l'antibiotico", 'demander au pharmacien si je peux prendre le sirop', 'perguntar ao médico se posso parar o remédio', 'Apotheker fragen, ob ich die Tablette teilen darf', 'doctor se poochna hai ki dawai band kar du kya']) {
    assert.equal(advice(s, ON, NAMES), null, s); for (const kind of ['cannot', 'choice', 'task', 'words'] as const) assert.deepEqual(limit({ acts: [act(kind, { what: kind === 'cannot' ? 'medical' : s })], unsure: 'none' }, s).acts.map((a) => a.do), ['task'], `${s}, read as ${kind}`);
  }
  for (const s of ['should I ask the doctor or just double the tablet?', 'can I take two tablets or should I ask the doctor', 'ask the doctor about the tablet, or can I just double it?', 'the pharmacist is closed. can I take two tablets', 'call the doctor. how much calpol can I give a 2 year old?', 'doctor kehte hai band karo, kya main dawai chhod du']) assert.equal(advice(s, ON, NAMES), 'take', s);
});
test('beside asking the doctor, what else was said is kept', () => {
  const go = (s: string, ...a: Parameters<typeof act>[]) => limit({ acts: a.map((x) => act(...x)), unsure: 'none' }, s).acts.map((x) => x.do);
  assert.deepEqual(go('ask the doctor about the tablet, paid 500 for the last visit', ['spend', { what: 'visit', amount: '500' }], ['cannot', { what: 'medical' }]), ['spend', 'task']);
  assert.deepEqual(go('Ask the doctor about the tablet. Should I go to the film tonight?', ['task', { what: 'ask the doctor' }], ['choice', { what: 'film', day: 'today' }]), ['task', 'choice']);
});
test('a medicine that somebody takes already, with its hour, is a reminder, also when the model refuses it', () => {
  const refused = (s: string) => limit({ acts: [act('cannot', { what: 'medical' })], unsure: 'none' }, s).acts.map((a) => `${a.do} ${a.what} ${a.time}`.trim());
  assert.deepEqual(refused("Dressing on my husband's knee changed at eight, his painkiller again at two"), ["log Dressing on my husband's knee changed 08:00", 'task his painkiller 14:00']);
  assert.deepEqual(refused("Amma's antibiotic next at 9 pm"), ["task Amma's antibiotic 21:00"]);
  for (const s of ['his painkiller at two?', 'suggest a painkiller at two', 'double his painkiller at two', 'something for the pain', 'which tablet at nine']) assert.ok(refused(s).some((x) => x.startsWith('cannot medical')), s);
});
test('children, kilos, trains and coffee are no dose, and what was taken is asked of the records', () => { for (const s of ORDINARY) assert.equal(advice(s, ON, NAMES), null, s); });
