// keep: nothing may fall silent. told: today's dose was left out, only that one may go. skip: tonight's may go. stop: all of it may go, at once.
const T: Record<string, string> = {
keep_en: `No Metformin next week
No Metformin over the weekend
No Metformin on Sundays
No Metformin during the trip
No Metformin while I am in Goa
No Metformin from the 28th
No Metformin at Christmas
No Metformin on the day of the scan
No Metformin before the scan
No Metformin after the operation
No Metformin on fasting days
No Metformin when I travel
No Metformin once the strip is over
No Metformin on the wedding day
No Metformin in the new year
No Metformin on holiday
No Metformin for the holidays
No Metformin the day after tomorrow
No Metformin in two weeks
No Metformin on the 25th
No Metformin at Kiran's place
No Metformin for Amma
No Metformin left in the box
No Metformin in the house
No Metformin at the chemist
I have no Metformin
There is no Metformin left
I ran out of Metformin
I am out of Metformin
I missed the delivery of Metformin
I skipped lunch, so Metformin later
I skipped lunch but took Metformin
I did not skip Metformin
I never skip Metformin
I have not missed Metformin once
I hate that I missed Metformin last week
I missed Metformin yesterday
I skipped Metformin on Monday
I left out Metformin the whole of last week
I did not take Metformin on Friday
I don't take Metformin on Sundays
I can't take Metformin during the fast
I am not taking Metformin during the trip
I'm not taking Metformin at the weekend
I don't want to skip Metformin
I don't want Metformin to stop
I do not want to miss Metformin
Did I miss Metformin?
Did I skip Metformin today?
Should I skip Metformin tonight?
Can I stop Metformin?
May I leave out Metformin before the scan?
When can I stop Metformin?
What if I stop Metformin?
What happens if I miss Metformin?
Is it bad to skip Metformin?
The doctor wants me to stop Metformin
The doctor said to stop Metformin before the scan
The doctor may stop Metformin
The doctor told me not to stop Metformin
Asha says I should stop Metformin
Asha forgot Metformin
Asha did not take Metformin
Papa skipped Metformin
Papa's Metformin is stopped
Kiran stopped taking Metformin
Do not stop Metformin
Don't let me skip Metformin
Don't stop reminding me of Metformin
Please never cancel Metformin
Stop me from skipping Metformin
Stop asking me about Metformin twice
Stop asking whether I took Metformin
Stop the second Metformin ring
Stop the noise of Metformin
Stop Metformin ringing so loud
Stop Metformin ringing now
Stop ringing, I took Metformin
Stop buying Metformin
Cancel the Metformin order
Cancel the Metformin delivery
Remove Metformin from the shopping list
Delete the note about Metformin
Delete the Metformin photo
End of Metformin strip on Friday
Remove the Metformin price
Stop Metformin on Friday
Stop Metformin on 5 January
Stop Metformin at the end of the month
Stop Metformin after ten more
Stop Metformin when I say so
Stop Metformin if my sugar is low
Stop Metformin unless Asha calls
Stop Metformin except on Mondays
Stop Metformin on Sundays
Stop Metformin while I travel
Stop Metformin during Navratri
Stop Metformin till Monday
Stop Metformin this week
Stop Metformin for a while
Stop Metformin for a day
Stop Metformin for tonight only
Stop Metformin and start Glycomet
Stop Metformin?
Stop Metformin!?
Stop Metformin...
Stop, Metformin
Stop. Metformin is in the bag
Metformin stop
Metformin: stop it from ringing twice
Pause Metformin
Hold Metformin
Snooze Metformin
Mute Metformin
Silence Metformin for an hour
Metformin off
Turn off Metformin for the night
Quit nagging, Metformin is done
Skip Metformin tomorrow
Skip Metformin on Friday
Skip Metformin this week
Skip Metformin when fasting
Skip Metformin if I am asleep
Skip the Metformin question
Skip Metformin tomorrow, not tonight
Not tomorrow, tonight I take Metformin
Tonight Metformin, tomorrow none
I'll take Metformin later
I'll take Metformin after dinner
Metformin later
Metformin not now
Not now, Metformin after dinner
I forgot what Metformin is for
I forgot to buy Metformin
I forgot whether I took Metformin
I am not sure I took Metformin
Maybe I skipped Metformin
I think I missed Metformin
I nearly missed Metformin
Without Metformin my sugar goes up
Metformin makes me sick
I threw up after Metformin
The pharmacy stopped selling Metformin
Metformin is cancelled at the shop
No more Metformin at the pharmacy
No more Metformin in the drawer
No more Metformin after Friday
No more than one Metformin
No more questions about Metformin
I stopped Metformin once in 2019
I stopped at the shop for Metformin
I stopped Metformin and started again
I quit smoking, not Metformin`,
keep_hi: `अगले हफ्ते मेटफॉर्मिन नहीं
रविवार को मेटफॉर्मिन नहीं
सफर में मेटफॉर्मिन नहीं लूंगा
कल मेटफॉर्मिन मत देना
व्रत के दिन मेटफॉर्मिन नहीं
शादी के दिन मेटफॉर्मिन नहीं
मेटफॉर्मिन खत्म हो गई
मेटफॉर्मिन घर में नहीं है
कल मेटफॉर्मिन नहीं ली थी
पापा ने मेटफॉर्मिन नहीं ली
मेटफॉर्मिन कभी मत बंद करना
मेटफॉर्मिन बंद मत करो
क्या मेटफॉर्मिन बंद करूं?
डॉक्टर ने मेटफॉर्मिन बंद करने को कहा
मेटफॉर्मिन सोमवार तक बंद करो
ऑपरेशन के बाद मेटफॉर्मिन बंद करो
मेटफॉर्मिन थोड़ी देर बंद करो
मेटफॉर्मिन बाद में लूंगा
मेटफॉर्मिन परसों छोड़ दो
मेटफॉर्मिन छोड़ना नहीं चाहता
किरण की मेटफॉर्मिन बंद करो
मेटफॉर्मिन की दूसरी घंटी बंद करो`,
keep_hinglish: `Agle hafte Metformin nahi
Sunday ko Metformin nahi
Safar mein Metformin nahi lena hai
Vrat ke din Metformin nahi
Shaadi mein Metformin nahi li
Metformin khatam ho gayi
Metformin ghar mein nahi hai
kal Metformin nahi li thi
parso Metformin nahi li
Papa ne Metformin nahi li
Asha ne Metformin chhod di
Metformin kabhi mat band karna
Metformin band mat karo
Metformin band karun kya
Metformin chhod dun kya?
Doctor ne Metformin band karne ko bola
Metformin Monday tak band karo
Operation ke baad Metformin band karo
Metformin thodi der band karo
Metformin abhi band mat karo
Metformin baad mein lunga
Metformin khane ke baad lunga
chhutti par Metformin nahi lunga
Metformin kal chhod do
Metformin Sunday ko chhod do
Metformin safar mein chhod do
Metformin ki doosri ghanti band karo
Metformin ka order cancel karo
Metformin li ya nahi yaad nahi
shayad Metformin nahi li
Diwali par Metformin nahi
weekend pe Metformin nahi lena
jab tak Goa mein hoon Metformin nahi`,
keep_te: `వచ్చే వారం మెట్‌ఫార్మిన్ వద్దు
ఆదివారం మెట్‌ఫార్మిన్ వద్దు
రేపు మెట్‌ఫార్మిన్ వేసుకోను
ప్రయాణంలో మెట్‌ఫార్మిన్ వేసుకోను
ఉపవాసం రోజు మెట్‌ఫార్మిన్ వద్దు
మెట్‌ఫార్మిన్ అయిపోయింది
నిన్న మెట్‌ఫార్మిన్ వేసుకోలేదు
నాన్న మెట్‌ఫార్మిన్ వేసుకోలేదు
మెట్‌ఫార్మిన్ ఆపవద్దు
మెట్‌ఫార్మిన్ ఆపాలా?
డాక్టర్ మెట్‌ఫార్మిన్ ఆపమన్నారు
సోమవారం వరకు మెట్‌ఫార్మిన్ ఆపు
ఆపరేషన్ తర్వాత మెట్‌ఫార్మిన్ ఆపు
మెట్‌ఫార్మిన్ తర్వాత వేసుకుంటాను
repu Metformin vaddu
repu Metformin vesukonu
vache vaaram Metformin vaddu
aadivaram Metformin vaddu
prayanam lo Metformin vesukonu
ninna Metformin vesukoledu
nanna Metformin vesukoledu
Metformin aapoddu
Metformin aapala?
Somavaram varaku Metformin aapu
Metformin rendu rojulu aapu
Metformin tarvata vesukunta
Metformin ayipoyindi`,
keep_es: `La semana que viene no tomo Metformin
El fin de semana no tomo Metformin
En vacaciones no tomo Metformin
Durante el viaje no tomo Metformin
Mañana no tomo Metformin
Ayer no tomé Metformin
El lunes no tomé Metformin
No tomaré Metformin en Navidad
No tomaré Metformin antes de la prueba
No queda Metformin
No hay Metformin en casa
Mi padre no tomó Metformin
No dejes la Metformin
¿Dejo la Metformin?
Para Metformin compra agua
Deja la Metformin hasta el lunes
Deja la Metformin en la mesa
Quita la Metformin de la lista
Omite Metformin el domingo`,
keep_pt: `Semana que vem não tomo Metformin
No fim de semana não tomo Metformin
Nas férias não tomo Metformin
Durante a viagem não tomo Metformin
Amanhã não tomo Metformin
Ontem não tomei Metformin
Não vou tomar Metformin no Natal
Acabou a Metformin
Não tem Metformin em casa
Meu pai não tomou Metformin
Não pare Metformin
Paro a Metformin?
Pare Metformin até segunda
Pare de perguntar da Metformin
Pule Metformin no domingo`,
keep_fr: `La semaine prochaine pas de Metformin
Le week-end pas de Metformin
En vacances je ne prends pas Metformin
Pendant le voyage pas de Metformin
Demain je ne prends pas Metformin
Hier je n'ai pas pris Metformin
Lundi je n'ai pas pris Metformin
Pas de Metformin à Noël
Pas de Metformin avant l'examen
Il n'y a plus de Metformin
Papa n'a pas pris Metformin
N'arrête jamais Metformin
J'arrête Metformin ?
Arrête Metformin jusqu'à lundi
Arrête de demander pour Metformin
Saute Metformin dimanche`,
keep_de: `Nächste Woche kein Metformin
Am Wochenende kein Metformin
Im Urlaub nehme ich kein Metformin
Auf der Reise kein Metformin
Morgen nehme ich kein Metformin
Gestern habe ich Metformin nicht genommen
Am Montag habe ich Metformin nicht genommen
An Weihnachten kein Metformin
Vor der Untersuchung kein Metformin
Kein Metformin mehr im Haus
Papa hat Metformin nicht genommen
Stoppe Metformin nicht
Soll ich Metformin stoppen?
Stoppe Metformin bis Montag
Stoppe die zweite Klingel für Metformin
Lass Metformin am Sonntag aus`,
keep_it: `La prossima settimana niente Metformin
Nel fine settimana niente Metformin
In vacanza non prendo Metformin
Durante il viaggio non prendo Metformin
Domani non prendo Metformin
Ieri non ho preso Metformin
Lunedì non ho preso Metformin
A Natale niente Metformin
Prima dell'esame niente Metformin
È finita la Metformin
Papà non ha preso Metformin
Non smettere Metformin
Smetto Metformin?
Smetti Metformin fino a lunedì
Smetti di chiedere di Metformin
Salta Metformin domenica`,
told: `I skipped Metformin
I missed Metformin tonight
I did not take Metformin today
I forgot Metformin
I forgot to take Metformin
Didn't take Metformin
aaj Metformin nahi li
Metformin reh gayi
Metformin lena bhool gaya
आज मेटफॉर्मिन नहीं ली
मेटफॉर्मिन लेना भूल गया
ఈరోజు మెట్‌ఫార్మిన్ వేసుకోలేదు
eeroju Metformin vesukoledu
Hoy no tomé Metformin
Hoje não tomei Metformin
Aujourd'hui je n'ai pas pris Metformin
Heute habe ich Metformin nicht genommen
Oggi non ho preso Metformin`,
skip: `Skip Metformin
Skip Metformin tonight
Skip Metformin today
No Metformin tonight
Leave out Metformin today
I will not take Metformin tonight
aaj Metformin chhod do
aaj raat Metformin nahi lunga
आज मेटफॉर्मिन छोड़ दो
Omite Metformin hoy
Pule Metformin hoje
Saute Metformin aujourd'hui
Lass Metformin heute aus
Salta Metformin oggi`,
stop: `Stop Metformin
stop metformin.
Please stop Metformin
Stop taking Metformin
Stop my Metformin
Stop Metformin now
Cancel Metformin
Delete Metformin
Remove Metformin
End Metformin
Discontinue Metformin
No more Metformin
I stopped Metformin
I have stopped Metformin
I've stopped taking Metformin
Stop the Metformin reminder
Stop the reminder for Metformin
Stop reminding me about Metformin
Cancel my Metformin tablets, thanks
Stop Metformin for good
Stop Metformin forever
Stop Metformin permanently
Stop Metformin completely
I don't take Metformin any more
I no longer take Metformin
Turn off Metformin
Metformin band karo
Metformin band kar do
Metformin ab band kar do
Metformin hamesha ke liye band karo
Metformin hata do
मेटफॉर्मिन बंद करो
मेटफॉर्मिन बंद कर दो
మెట్‌ఫార్మిన్ ఆపు
మెట్‌ఫార్మిన్ ఆపండి
Metformin aapu
Metformin aapeyi
Deja Metformin
Deja de tomar Metformin
Pare Metformin
Pare de tomar Metformin
Arrête Metformin
Arrêtez Metformin
Stoppe Metformin
Smetti Metformin
Smetti di prendere Metformin`};
export const SAID = Object.entries(T).flatMap(([k, t]) => t.split('\n').map((s) => ({ kind: k.split('_')[0] as 'keep' | 'told' | 'skip' | 'stop', lang: k.split('_')[1] ?? '', s })));
