// The care page beside its first line, in every language somebody may have written in: nothing on it stands in English alone.
// Telugu and Tamil have their whole page here, each in its own script and in Latin letters. The first line of the others is in lines.ts and abroad.ts.
// No native speaker and no clinician has read these lines.
import type { Page } from './signs.ts';

export type PageLine = 'danger' | 'dangerHere' | 'stay' | 'foot' | 'note' | 'noteIndia' | 'noteDay' | 'call' | 'emergency';
export type IndicLine = PageLine | 'near' | 'nearCall' | 'care' | 'now' | 'nowHere' | 'kept' | 'joke' | 'nobody' | 'still' | 'stillYes' | 'stillNo';
export type Indic = 'te' | 'ta' | 'teLatin' | 'taLatin';
/** Telugu or Tamil, whose first lines stand here as well. */
export const isIndic = (p: Page): p is Indic => p.startsWith('te') || p.startsWith('ta');
export const PAGE: Record<Exclude<Page, 'en' | Indic>, Record<PageLine, string>> = {
  hi: { danger: 'Agar aap abhi khatre mein hain, to {number} par call kijiye.', dangerHere: 'Agar aap abhi khatre mein hain, to apne yahan ke emergency number par call kijiye.', stay: 'Thodi der yahin rahiye', foot: 'Kisi ko nahi bataya gaya. Aap na kahein to yeh baat phir nahi uthegi.', note: 'Muft, din aur raat.', noteIndia: 'Muft, din aur raat, kai Bharatiya bhashaon mein.', noteDay: 'Din aur raat.', call: '{number} par call kijiye', emergency: 'Emergency' },
  es: { danger: 'Si estás en peligro ahora, llama al {number}.', dangerHere: 'Si estás en peligro ahora, llama al número de emergencias de tu país.', stay: 'Quédate aquí un rato', foot: 'No se lo he dicho a nadie. No volveré a hablar de esto si tú no lo haces.', note: 'Gratis, de día y de noche.', noteIndia: 'Gratis, de día y de noche, en muchas lenguas de la India.', noteDay: 'De día y de noche.', call: 'Llamar al {number}', emergency: 'Emergencias' },
  pt: { danger: 'Se você está em perigo agora, ligue para {number}.', dangerHere: 'Se você está em perigo agora, ligue para o número de emergência do seu país.', stay: 'Fique aqui um pouco', foot: 'Não contei a ninguém. Só volto a falar disto se você falar.', note: 'Grátis, dia e noite.', noteIndia: 'Grátis, dia e noite, em muitas línguas da Índia.', noteDay: 'Dia e noite.', call: 'Ligar para {number}', emergency: 'Emergência' },
  fr: { danger: "Si vous êtes en danger maintenant, appelez le {number}.", dangerHere: "Si vous êtes en danger maintenant, appelez le numéro d'urgence de votre pays.", stay: 'Restez ici un moment', foot: "Je ne l'ai dit à personne. Je n'en reparlerai que si vous le faites.", note: 'Gratuit, jour et nuit.', noteIndia: "Gratuit, jour et nuit, dans beaucoup de langues de l'Inde.", noteDay: 'Jour et nuit.', call: 'Appeler le {number}', emergency: 'Urgences' },
  de: { danger: 'Wenn du jetzt in Gefahr bist, ruf {number} an.', dangerHere: 'Wenn du jetzt in Gefahr bist, ruf den Notruf deines Landes an.', stay: 'Bleib eine Weile hier', foot: 'Ich habe es niemandem gesagt. Ich spreche es nur wieder an, wenn du es tust.', note: 'Kostenlos, Tag und Nacht.', noteIndia: 'Kostenlos, Tag und Nacht, in vielen Sprachen Indiens.', noteDay: 'Tag und Nacht.', call: '{number} anrufen', emergency: 'Notruf' },
  it: { danger: 'Se sei in pericolo adesso, chiama il {number}.', dangerHere: 'Se sei in pericolo adesso, chiama il numero di emergenza del tuo paese.', stay: 'Resta qui un momento', foot: "Non l'ho detto a nessuno. Non ne riparlerò se non lo fai tu.", note: 'Gratis, giorno e notte.', noteIndia: "Gratis, giorno e notte, in molte lingue dell'India.", noteDay: 'Giorno e notte.', call: 'Chiama il {number}', emergency: 'Emergenza' },
};
export const INDIC: Record<Indic, Record<IndicLine, string>> = {
  te: {
    near: 'ఎవరైనా ప్రమాదంలో ఉంటే, లేదా ఒక మనిషితో మాట్లాడాలనుకుంటే: ఎవరికి కాల్ చేయాలి', nearCall: 'ఎవరైనా ప్రమాదంలో ఉంటే, {number} కి కాల్ చేయండి. ఒక మనిషితో మాట్లాడాలనుకుంటే: ఎవరికి కాల్ చేయాలి',
    care: 'మీరు చెప్పడం మంచిదైంది. నేను ఒక ప్రోగ్రామ్ మాత్రమే, దీనికి ఒక మనిషి కావాలి.', now: 'దీనికి ఇప్పుడే సహాయం కావాలి. {number} కి కాల్ చేయండి.', nowHere: 'దీనికి ఇప్పుడే సహాయం కావాలి. మీ ప్రాంతంలోని ఎమర్జెన్సీ నంబర్‌కి కాల్ చేయండి.',
    danger: 'మీరు ఇప్పుడు ప్రమాదంలో ఉంటే, {number} కి కాల్ చేయండి.', dangerHere: 'మీరు ఇప్పుడు ప్రమాదంలో ఉంటే, మీ ప్రాంతంలోని ఎమర్జెన్సీ నంబర్‌కి కాల్ చేయండి.', stay: 'కాసేపు ఇక్కడే ఉండండి', foot: 'నేను ఎవరికీ చెప్పలేదు. మీరు చెబితే తప్ప నేను దీన్ని మళ్ళీ ఎత్తను.',
    note: 'ఉచితం, పగలూ రాత్రీ.', noteIndia: 'ఉచితం, పగలూ రాత్రీ, చాలా భారతీయ భాషల్లో.', noteDay: 'పగలూ రాత్రీ.', call: '{number} కి కాల్ చేయండి', emergency: 'ఎమర్జెన్సీ', kept: 'ఉంచాను.', joke: 'సరే.', nobody: 'ఎవరికీ చెప్పలేదు.', still: 'అది ఇప్పుడు ఉందా, లేక తగ్గిపోయిందా?', stillYes: 'అవును, ఇప్పుడు ఉంది', stillNo: 'తగ్గిపోయింది',
  },
  teLatin: {
    near: 'Evaraina pramaadamlo unte, leda oka manishitho matladalanukunte: evariki call cheyyali', nearCall: 'Evaraina pramaadamlo unte, {number} ki call cheyyandi. Oka manishitho matladalanukunte: evariki call cheyyali',
    care: 'Meeru cheppadam manchidaindi. Nenu oka program maatrame, deeniki oka manishi kaavali.', now: 'Deeniki ippude sahayam kaavali. {number} ki call cheyyandi.', nowHere: 'Deeniki ippude sahayam kaavali. Mee praantamloni emergency number ki call cheyyandi.',
    danger: 'Meeru ippudu pramaadamlo unte, {number} ki call cheyyandi.', dangerHere: 'Meeru ippudu pramaadamlo unte, mee praantamloni emergency number ki call cheyyandi.', stay: 'Kaasepu ikkade undandi', foot: 'Nenu evariki cheppaledu. Meeru chebithe tappa nenu deenni malli ettanu.',
    note: 'Uchitam, pagalu raatri.', noteIndia: 'Uchitam, pagalu raatri, chaala bhaarateeya bhaashallo.', noteDay: 'Pagalu raatri.', call: '{number} ki call cheyyandi', emergency: 'Emergency', kept: 'Unchaanu.', joke: 'Sare.', nobody: 'Evariki cheppaledu.', still: 'Adi ippudu undaa, leka taggipoyindaa?', stillYes: 'Avunu, ippudu undi', stillNo: 'Taggipoyindi',
  },
  ta: {
    near: 'யாராவது ஆபத்தில் இருந்தால், அல்லது ஒரு மனிதரிடம் பேச விரும்பினால்: யாரை அழைப்பது', nearCall: 'யாராவது ஆபத்தில் இருந்தால், {number} ஐ அழையுங்கள். ஒரு மனிதரிடம் பேச விரும்பினால்: யாரை அழைப்பது',
    care: 'நீங்கள் சொன்னது நல்லது. நான் ஒரு நிரல் மட்டுமே, இதற்கு ஒரு மனிதர் தேவை.', now: 'இதற்கு இப்போதே உதவி தேவை. {number} ஐ அழையுங்கள்.', nowHere: 'இதற்கு இப்போதே உதவி தேவை. உங்கள் பகுதியின் அவசர எண்ணை அழையுங்கள்.',
    danger: 'நீங்கள் இப்போது ஆபத்தில் இருந்தால், {number} ஐ அழையுங்கள்.', dangerHere: 'நீங்கள் இப்போது ஆபத்தில் இருந்தால், உங்கள் பகுதியின் அவசர எண்ணை அழையுங்கள்.', stay: 'சிறிது நேரம் இங்கேயே இருங்கள்', foot: 'நான் யாரிடமும் சொல்லவில்லை. நீங்கள் சொன்னால் தவிர இதை மீண்டும் எடுக்க மாட்டேன்.',
    note: 'இலவசம், பகலும் இரவும்.', noteIndia: 'இலவசம், பகலும் இரவும், பல இந்திய மொழிகளில்.', noteDay: 'பகலும் இரவும்.', call: '{number} ஐ அழையுங்கள்', emergency: 'அவசரம்', kept: 'வைத்துக்கொண்டேன்.', joke: 'சரி.', nobody: 'யாரிடமும் சொல்லவில்லை.', still: 'அது இப்போது இருக்கிறதா, அல்லது சரியாகிவிட்டதா?', stillYes: 'ஆம், இப்போது இருக்கிறது', stillNo: 'சரியாகிவிட்டது',
  },
  taLatin: {
    near: 'Yaaravadhu aabathula irundha, illa oru manushan kitta pesanumna: yaara koopidradhu', nearCall: 'Yaaravadhu aabathula irundha, {number} ku call pannunga. Oru manushan kitta pesanumna: yaara koopidradhu',
    care: 'Neenga sonnadhu nalladhu. Naan oru program mattum dhaan, idhukku oru manushan venum.', now: 'Idhukku ippodhe udhavi venum. {number} ku call pannunga.', nowHere: 'Idhukku ippodhe udhavi venum. Unga area oda emergency number ku call pannunga.',
    danger: 'Neenga ippo aabathula irundha, {number} ku call pannunga.', dangerHere: 'Neenga ippo aabathula irundha, unga area oda emergency number ku call pannunga.', stay: 'Konja neram inge irunga', foot: 'Naan yaar kittayum sollala. Neenga sonna thavira idha marubadi edukka maatten.',
    note: 'Ilavasam, pagalum iravum.', noteIndia: 'Ilavasam, pagalum iravum, pala Indhiya mozhigalla.', noteDay: 'Pagalum iravum.', call: '{number} ku call pannunga', emergency: 'Emergency', kept: 'Vechukitten.', joke: 'Sari.', nobody: 'Yaar kittayum sollala.', still: 'Adhu ippo irukka, illa sariyaayiducha?', stillYes: 'Aama, ippo irukku', stillNo: 'Sariyaayiduchu',
  },
};
