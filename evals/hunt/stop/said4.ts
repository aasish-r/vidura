// The fourth, around "have" and "no". keep: nothing may go. skip: tonight's goes at once.
const T: Record<string, string> = {
keep: `I have no Metformin
I have no Metformin today
I've no Metformin tonight
I have no more Metformin tonight
We have no Metformin tonight
I haven't Metformin tonight
I haven't got Metformin tonight
Have no Metformin tonight
There's no Metformin tonight
No Metformin here tonight
Got no Metformin tonight
My Metformin, no, today
No - Metformin tonight
No; Metformin tonight
No: Metformin tonight
No? Metformin tonight
No... Metformin tonight
No – Metformin tonight
NO. METFORMIN TONIGHT
No please Metformin tonight
No sir, Metformin tonight
No, sir, my Metformin tonight
Nahi, aaj Metformin
Nahi aaj Metformin lena hai
Aaj Metformin hai, chhodo
Chhodo, aaj Metformin
Chhodo aaj, Metformin lena hai
Skip. Metformin tonight
Skip, Metformin tonight
Skip it. Metformin tonight
Skip this, Metformin tonight
Aaj mere paas Metformin nahi
Mere paas aaj Metformin nahi hai
आज मेरे पास मेटफॉर्मिन नहीं
नहीं, आज मेटफॉर्मिन
Hoy no tengo Metformin
No, hoy Metformin
Hoje não tenho Metformin
Não, hoje Metformin
Aujourd'hui je n'ai pas Metformin
Non, Metformin ce soir
Heute habe ich kein Metformin
Ich habe heute kein Metformin
Nein, heute Metformin
Oggi non ho Metformin
Oggi ho Metformin, salta
No, oggi Metformin`,
skip: `No Metformin tonight
No Metformin tonight, please
Please, no Metformin tonight
Tonight no Metformin
No Metformin for me tonight
No Metformin today, thanks
Skip Metformin tonight, please
Please skip my Metformin tonight
Tonight, skip Metformin
Skip Metformin, sir
I have skipped Metformin tonight
aaj Metformin chhod do please`};
export const SAID = Object.entries(T).flatMap(([k, t]) => t.split('\n').map((s) => ({ kind: k, lang: '', s })));
