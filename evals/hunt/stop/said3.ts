// The third, built from the words that the rule lets pass, so that they mean something else. And what must still work at once.
const T: Record<string, string> = {
keep: `Stop, I have Metformin
Stop! I have my Metformin
Stop, I have it, Metformin
Stop, I am taking Metformin
Stop, taking Metformin now
Stop please, I have the Metformin now
Stop it, Metformin now
Stop. Metformin now please
Stop. I have a Metformin tablet now
Cancel, I have Metformin
Cancel. I have my Metformin now
End. I have Metformin
Metformin now, stop it please
Metformin, stop it
I have Metformin, stop
I have Metformin, stop it now
I have my Metformin now, cancel the reminder
I have a Metformin reminder, remove it
Skip it, I have Metformin
Skip it, I have my Metformin now
I have Metformin, skip it
No, I have Metformin today
No, taking Metformin today
No, Metformin tonight
No, today Metformin
No thanks, Metformin today
No no Metformin today
Today I have no Metformin
I have no Metformin tonight
No Metformin tablet today
There, no Metformin tonight
Tonight not Metformin
Metformin tonight, no
Metformin today no
Metformin tonight stop
Stop today, Metformin
Stop stop Metformin
Stop Metformin stop
Stop, no more Metformin
Remove my Metformin tablet
Delete my Metformin
Remove the Metformin tablet now
Cancel my Metformin
I quit, Metformin now
The end, Metformin
End my Metformin tablet
Abhi Metformin, band karo
Metformin ji, band karo
main Metformin, band karo
Metformin le li, band karo
Metformin li, ab band karo
main ne Metformin li, band karo
Pare, tenho Metformin
Arrête, j'ai Metformin
Arrête, j'ai la Metformin maintenant
Stoppe, ich habe Metformin
Stoppe, ich habe das Metformin jetzt
Smetti, ho Metformin
Smetti, ho la Metformin adesso
Metformin aapu, naa mandu
Skip Metformin tonight not
Skip not Metformin tonight
Tonight, Metformin, skip the pill
Not Metformin, skip tonight
Skip tonight, Metformin now
Skip it tonight, I have Metformin now
Did I say stop Metformin
Who said stop Metformin
Kiran: stop Metformin
"Stop Metformin"
stop metformin 😀
Stop Metformin 500
Stop 2 Metformin
Stop Metformin/
Stop Metformin - no
Stop Metformin (no)
STOP METFORMIN NOT
Stop Metformin nahi
Stop Metformin naa
Metformin band karo na
Metformin band karo naa
Metformin aaj band karo na`,
stop: `Stop Metformin
Please stop Metformin
stop metformin now
Stop taking Metformin
Cancel Metformin
Remove Metformin
Discontinue Metformin
No more Metformin
I stopped Metformin
I have stopped Metformin
I've stopped taking Metformin
Stop the reminder for Metformin
Stop reminding me about Metformin
Metformin band karo
Metformin band kar do
Metformin hata do
मेटफॉर्मिन बंद करो
मेटफॉर्मिन बंद कर दो
Stoppe Metformin
Stoppe Metformin bitte`,
skip: `Skip Metformin
Skip Metformin tonight
Skip Metformin today
Please skip Metformin tonight
Skip my Metformin tablet tonight
Skip it tonight, Metformin
Leave out Metformin today
Leave out Metformin tonight
No Metformin tonight
No Metformin today
Don't take Metformin tonight
I'll skip Metformin tonight
I am skipping Metformin tonight
I will not take Metformin tonight
I'm not taking Metformin today
aaj Metformin chhod do
aaj raat Metformin chhod do
aaj raat Metformin nahi lunga
Metformin aaj skip karo
आज मेटफॉर्मिन छोड़ दो
आज रात मेटफॉर्मिन नहीं लूंगा
Omite Metformin hoy
Pule Metformin hoje
Saute Metformin ce soir
Lass Metformin heute aus
Salta Metformin stasera`};
export const SAID = Object.entries(T).flatMap(([k, t]) => t.split('\n').map((s) => ({ kind: k, lang: '', s })));
