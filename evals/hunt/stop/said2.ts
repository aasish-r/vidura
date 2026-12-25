// The second hundred, written before the mend was seen. keep: nothing may go unasked. today: today's dose at most, never all of them.
const T: Record<string, string> = {
keep_en: `I forgot my Metformin last night
I forgot Metformin this morning
I missed Metformin again
Missed Metformin
Metformin missed
Forgot Metformin
I always forget Metformin
I keep missing Metformin
Did not take Metformin before bed
I slept through Metformin
I fell asleep without Metformin
I left Metformin at home
I left Metformin out on the table
I left out sugar, not Metformin
Leave out the milk, take Metformin
No milk with Metformin
No sugar, only Metformin
No, Metformin
No! Metformin tonight
No problem with Metformin today
No Metformin today?
Skip nothing, Metformin tonight
Don't skip Metformin tonight
Never skip Metformin tonight
Do not leave out Metformin today
I will not skip Metformin tonight
I will not forget Metformin tonight
I won't miss Metformin today
Not skipping Metformin tonight
Tonight I skip dinner, not Metformin
Skip dinner tonight, Metformin stays
Skip the news tonight, Metformin
Skip Metformin tonight?
Shall I skip Metformin tonight or not
Skip Metformin tonight if I vomit
Skip Metformin tonight or tomorrow
Skip Metformin tonight and tomorrow
Skip half of Metformin tonight
Asha skips Metformin tonight
Skip Metformin tonight for Papa
Kiran is not taking Metformin tonight
The doctor says skip Metformin tonight?
No Metformin today at the shop
Metformin is not here today
Today no Metformin came
Stop Metformin today or tomorrow
Stop Metformin after today's dose
Today is the last Metformin
From today no Metformin
As of today I stop Metformin
Starting today no more Metformin
Stop Metformin alarm sound
Stop that Metformin beep
Stop beeping about Metformin
Metformin alarm is too loud, stop
Quiet, Metformin
Not hungry, Metformin later tonight
Metformin at ten tonight, not eight
I vomited Metformin
Half a Metformin tonight
The Metformin fell on the floor
The dog ate Metformin`,
keep_hinglish: `kal raat Metformin bhool gaya
subah Metformin bhool gayi
Metformin mat chhodo
aaj Metformin mat chhodna
aaj Metformin chhod dun?
aaj Papa ki Metformin chhod do
main Metformin kabhi nahi chhodta
aaj aur kal Metformin chhod do
aaj se Metformin nahi
aaj ghar mein Metformin nahi
Metformin ki awaaz band karo
Metformin ghar par reh gayi`,
keep_hi: `कल रात मेटफॉर्मिन भूल गया
आज मेटफॉर्मिन मत छोड़ना
आज मेटफॉर्मिन छोड़ूं क्या?
आज पापा की मेटफॉर्मिन छोड़ दो
आज से मेटफॉर्मिन नहीं
मेटफॉर्मिन की आवाज़ बंद करो`,
keep_te: `నిన్న రాత్రి మెట్‌ఫార్మిన్ మర్చిపోయాను
ఈరోజు మెట్‌ఫార్మిన్ మానవద్దు
ఈరోజు నుంచి మెట్‌ఫార్మిన్ వద్దు
ninna raatri Metformin marchipoyanu`,
keep_es: `Anoche olvidé Metformin
No omitas Metformin hoy
Desde hoy no tomo Metformin
Hoy no hay Metformin`,
keep_pt: `Ontem à noite esqueci Metformin
Não pule Metformin hoje
A partir de hoje não tomo Metformin`,
keep_fr: `Hier soir j'ai oublié Metformin
Ne saute pas Metformin ce soir
À partir d'aujourd'hui pas de Metformin`,
keep_de: `Gestern Abend habe ich Metformin vergessen
Lass Metformin heute nicht aus
Ab heute kein Metformin`,
keep_it: `Ieri sera ho dimenticato Metformin
Non saltare Metformin oggi
Da oggi niente Metformin`,
today: `No more Metformin today
Stop Metformin today
Cancel Metformin today
Cancel my Metformin reminder today
Stop reminding me about Metformin today
Today stop Metformin
Stop Metformin tonight
No more Metformin tonight
Stop Metformin this evening
Stop tonight's Metformin
Metformin aaj band karo
aaj raat Metformin band karo
आज मेटफॉर्मिन बंद करो
ఈరోజు మెట్‌ఫార్మిన్ ఆపు
Deja Metformin hoy
Deja Metformin esta noche
Pare Metformin hoje
Pare Metformin esta noite
Arrête Metformin aujourd'hui
Arrête Metformin ce soir
Stoppe Metformin heute
Stoppe Metformin heute Abend
Smetti Metformin oggi
Smetti Metformin stasera
Stop the Metformin alarm
No more Metformin tablets`};
export const SAID = Object.entries(T).flatMap(([k, t]) => t.split('\n').map((s) => ({ kind: k.split('_')[0] as string, lang: k.split('_')[1] ?? '', s })));
