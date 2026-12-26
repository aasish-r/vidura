// Which numbers may leave the phone. Turned round on purpose: not "is this a secret?" but "do we know what this is?".
// Money, a date, an hour, a small count and a measure are known, by the word or the sign beside them. A shape is no evidence: 1945, 0830 and 1,200 are PINs as often as a year, an hour and a price.
// Any other number, in digits or in words, goes out as NUMBER1 and comes back in the answer.
// Beside a word for a code, a card, a login or an identity paper nothing is taken on trust, and the sentence stops. See docs/decisions/042.
import { fold, latin } from '@vidura/core';
import { DIGITS, HINDI } from './digits.ts';
import { Even } from './even.ts';
import { INDIA as AT_HAND } from '#india';
import { fetchList, NoTable } from './beside.ts';
import { TYPED_WORDS } from './india-words.ts';
import { later, type Sought, sought } from './later.ts';

const list = (s: string) => new Set(s.trim().split(/\s+/));
const flat = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss');

// ---- Words for digits. A closed class in every language, so a list can be whole here, as a list of secrets never can

/** For each language: nought to nine first (with other spellings), then what stands for two digits, then hundreds and more. 10 to 99 in the languages of India are a file of their own (india.ts). `once=11`: what it is worth, where a sum said in words is worked out (`worth`). */
const COUNTING: Record<string, [string, string?, string?]> = {
  en: ['zero oh nought nil one two three four five six seven eight nine', 'ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fourty fifty sixty seventy eighty ninety'],
  hi: ['zero shunya shuniya sunya soonya jero ek do teen tin char chaar paanch panch panj chhe che chhah chah chay saat sat aath ath nau no शून्य ज़ीरो जीरो एक दो तीन चार पांच पाँच छह छः छे सात आठ नौ', `das=10 dus=10 gyarah=11 gyaarah=11 gyara=11 baarah=12 barah=12 bara terah=13 tera chaudah=14 pandrah=15 pandra=15 solah=16 sola=16 satrah=17 satra=17 atharah=18 athara=18 unnis=19 bees=20 bis=20 ikkis=21 bais=22 teis=23 chaubis=24 pachees=25 pachchees=25 chhabbis=26 sattais=27 satais=27 athais=28 unattis=29 tees=30 tis=30 ikattis=31 battis=32 taintis=33 chauntis=34 paintis=35 chhattis=36 saintis=37 adtis=38 untalis=39 chalis=40 chaalis=40 iktalis=41 ektalis=41 bayalis=42 tetalis=43 chauvalis=44 chavalis=44 paintalis=45 chhiyalis=46 saintalis=47 adtalis=48 unchas=49 pachas=50 pachaas=50 ikyavan=51 bavan=52 tirpan=53 chauvan=54 pachpan=55 chhappan=56 sattavan=57 atthavan=58 unsath=59 ikshath=61 basath=62 tirsath=63 chaunsath=64 painsath=65 chhiyasath=66 sadsath=67 adsath=68 unhattar=69 sattar=70 ikhattar=71 bahattar=72 tihattar=73 chauhattar=74 pachhattar=75 chhihattar=76 satattar=77 athattar=78 unasi=79 assi=80 ikyasi=81 bayasi=82 tirasi=83 chaurasi=84 pachasi=85 chhiyasi=86 sattasi=87 atthasi=88 navasi=89 nabbe=90 ikyanve=91 banve=92 tiranve=93 chauranve=94 pachanve=95 chhiyanve=96 sattanve=97 atthanve=98 ninyanve=99
    दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस तीस चालीस बयालीस पचास साठ सत्तर बहत्तर अस्सी नब्बे`, 'sau=100 सौ=100 hazaar=1000 hazar=1000 hajaar=1000 hajar=1000 हज़ार=1000 हजार=1000 lakh=100000 लाख=100000 dosau=200 doso=200 teensau=300 tinsau=300 teenso=300 tinso=300 chaarsau=400 charsau=400 chaarso=400 charso=400 paanchsau=500 panchsau=500 paansau=500 pansau=500 paanchso=500 panchso=500 paanso=500 panso=500 chhesau=600 chhahsau=600 chheso=600 saatsau=700 satsau=700 saatso=700 satso=700 aathsau=800 athsau=800 aathso=800 athso=800 nausau=900 nauso=900'],
  es: ['cero uno un una dos tres cuatro cinco seis siete ocho nueve', 'diez=10 once=11 doce=12 trece=13 catorce=14 quince=15 dieciseis=16 diecisiete=17 dieciocho=18 diecinueve=19 veinte=20 veintiun=21 veintiuno=21 veintiuna=21 veintidos=22 veintitres=23 veinticuatro=24 veinticinco=25 veintiseis=26 veintisiete=27 veintiocho=28 veintinueve=29 treinta=30 cuarenta=40 cincuenta=50 sesenta=60 setenta=70 ochenta=80 noventa=90', 'cien=100 ciento=100 doscientos=200 doscientas=200 trescientos=300 trescientas=300 cuatrocientos=400 cuatrocientas=400 quinientos=500 quinientas=500 seiscientos=600 seiscientas=600 setecientos=700 setecientas=700 ochocientos=800 ochocientas=800 novecientos=900 novecientas=900 mil=1000'],
  pt: ['zero um uma dois duas tres quatro cinco seis meia sete oito nove', 'dez=10 onze=11 doze=12 treze=13 quatorze=14 catorze=14 quinze=15 dezesseis=16 dezasseis=16 dezessete=17 dezassete=17 dezoito=18 dezenove=19 dezanove=19 vinte=20 trinta=30 quarenta=40 cinquenta=50 sessenta=60 setenta=70 oitenta=80 noventa=90', 'cem=100 cento=100 duzentos=200 duzentas=200 trezentos=300 trezentas=300 quatrocentos=400 quatrocentas=400 quinhentos=500 quinhentas=500 seiscentos=600 seiscentas=600 setecentos=700 setecentas=700 oitocentos=800 oitocentas=800 novecentos=900 novecentas=900 mil=1000'],
  fr: ['zero un une deux trois quatre cinq six sept huit neuf', 'dix=10 onze=11 douze=12 treize=13 quatorze=14 quinze=15 seize=16 vingt=20 vingts=20 trente=30 quarante=40 cinquante=50 soixante=60 septante=70 octante=80 huitante=80 nonante=90', 'cent=100 cents=100 mille=1000'],
  de: ['null ein eins eine zwei zwo drei vier funf fuenf sechs sieben acht neun', 'zehn elf zwolf dreizehn vierzehn funfzehn sechzehn siebzehn achtzehn neunzehn zwanzig dreissig vierzig funfzig sechzig siebzig achtzig neunzig'],
  it: ['zero uno un una due tre quattro cinque sei sette otto nove', 'dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove venti trenta quaranta cinquanta sessanta settanta ottanta novanta'],
  nl: ['nul een twee drie vier vijf zes zeven acht negen', 'tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien twintig dertig veertig vijftig zestig zeventig tachtig negentig'],
  sv: ['noll nolla ett en tva tre fyra fem sex sju atta nio', 'tio elva tolv tretton fjorton femton sexton sjutton arton nitton tjugo trettio fyrtio femtio sextio sjuttio attio nittio'],
  no: ['null nul en ett et to tre fire fem seks sju syv atte otte ni', 'ti elleve tolv tretten fjorten femten seksten sytten atten nitten tjue tyve tretti tredve forti fyrre femti halvtreds seksti tres sytti halvfjerds atti firs nitti halvfems'],
  fi: ['nolla yksi yks kaksi kaks kolme nelja viisi viis kuusi kuus seitseman kahdeksan yhdeksan', 'kymmenen'],
  is: ['null einn eitt tveir tvo thrir thrju fjorir fjogur fimm sex sjo atta niu', 'tiu tuttugu'],
  pl: ['zero jeden jedna dwa dwie trzy cztery piec szesc siedem osiem dziewiec', 'dziesiec jedenascie dwanascie trzynascie czternascie pietnascie szesnascie siedemnascie osiemnascie dziewietnascie dwadziescia trzydziesci czterdziesci piecdziesiat szescdziesiat siedemdziesiat osiemdziesiat dziewiecdziesiat'],
  cs: ['nula jedna jeden dva dve tri ctyri pet sest sedm osm devet osem devat styri', 'deset desat jedenact dvanact trinact dvacet dvadsat tricet tridsat ctyricet padesat sedesat sedmdesat osmdesat devadesat'],
  hr: ['nula jedan jedna dva dvije tri cetiri pet sest sedam osam devet', 'deset jedanaest dvanaest dvadeset trideset cetrdeset pedeset sezdeset sedamdeset osamdeset devedeset'],
  ro: ['zero unu una doi doua trei patru cinci sase sapte opt noua', 'zece unsprezece doisprezece douazeci treizeci patruzeci cincizeci saizeci saptezeci optzeci nouazeci'],
  hu: ['nulla egy ketto ket harom negy ot hat het nyolc kilenc', 'tiz husz harminc negyven otven hatvan hetven nyolcvan kilencven'],
  tr: ['sifir bir iki uc dort bes alti yedi sekiz dokuz', 'on yirmi otuz kirk elli altmis yetmis seksen doksan'],
  id: ['nol kosong satu dua tiga empat lima enam tujuh delapan lapan sembilan', 'sepuluh sebelas puluh belas'],
  sw: ['sufuri sifuri moja mbili tatu nne tano sita saba nane tisa', 'kumi ishirini thelathini arobaini hamsini sitini sabini themanini tisini'],
  ta: ['poojiyam pujyam poojyam saiber onnu ondru onru rendu irandu moonu munu moondru naalu nalu naangu anju ainthu aindhu aaru aru ezhu elu yezhu ettu onbadhu onpathu ombadhu ombothu பூஜ்யம் ஒன்று ஒன்னு இரண்டு ரெண்டு மூன்று மூணு நான்கு நாலு ஐந்து அஞ்சு ஆறு ஏழு எட்டு ஒன்பது', `pathu=10 pathinonnu=11 padhinonnu=11 pannendu=12 pathimoonu=13 pathinaalu=14 pathinanju=15 pathinaaru=16 pathinezhu=17 pathinettu=18 pathombodhu=19 irubadhu=20 iruvathu=20 irubathi=20 muppadhu=30 muppathi=30 naarpadhu=40 narpathu=40 naapadhu=40 naarpathi=40 aimbadhu=50 aimbathi=50 ambadhu=50 arubadhu=60 arubathi=60 aruvathu=60 ezhubadhu=70 ezhubathi=70 enbadhu=80 enbathi=80 thonnooru=90 thonnutri=90
    பத்து=10 பதினொன்று=11 பதினொண்ணு=11 பன்னிரண்டு=12 பன்னெண்டு=12 பதின்மூன்று=13 பதிமூணு=13 பதினான்கு=14 பதினாலு=14 பதினைந்து=15 பதினஞ்சு=15 பதினாறு=16 பதினேழு=17 பதினெட்டு=18 பத்தொன்பது=19 இருபது=20 இருபத்தி=20 இருபத்து=20 முப்பது=30 முப்பத்தி=30 முப்பத்து=30 நாற்பது=40 நாப்பது=40 நாற்பத்தி=40 நாற்பத்து=40 ஐம்பது=50 அம்பது=50 ஐம்பத்தி=50 ஐம்பத்து=50 அறுபது=60 அறுபத்தி=60 அறுபத்து=60 எழுபது=70 எழுபத்தி=70 எழுபத்து=70 எண்பது=80 எண்பத்தி=80 எண்பத்து=80 தொண்ணூறு=90 தொண்ணூற்று=90`,
    `nooru=100 noothi=100 nootri=100 irunooru=200 munnooru=300 naanooru=400 irunoothi=200 munnoothi=300 naanoothi=400 ainoothi=500 arunoothi=600 ezhunoothi=700 ennoothi=800 ainooru=500 ainnooru=500 aynooru=500 arunooru=600 ezhunooru=700 ennooru=800 thollaayiram=900 aayiram=1000 ayiram=1000 latcham=100000
    நூறு=100 நூத்தி=100 நூற்று=100 இருநூறு=200 முன்னூறு=300 இருநூத்தி=200 முன்னூத்தி=300 நானூத்தி=400 ஐநூத்தி=500 அறுநூத்தி=600 எழுநூத்தி=700 எண்ணூத்தி=800 முந்நூறு=300 நானூறு=400 ஐநூறு=500 ஐந்நூறு=500 அறுநூறு=600 எழுநூறு=700 எண்ணூறு=800 தொள்ளாயிரம்=900 ஆயிரம்=1000 லட்சம்=100000`],
  kn: ['sonne sone ondu eradu yeradu mooru muru naalku nalku nalaku aidu aaru aru elu yelu eelu entu yentu ombattu ombathu ಸೊನ್ನೆ ಒಂದು ಎರಡು ಮೂರು ನಾಲ್ಕು ಐದು ಆರು ಏಳು ಎಂಟು ಒಂಬತ್ತು', 'hattu=10 ippattu=20 muvattu=30 nalvattu=40 aivattu=50', 'ನೂರ=100 nooru=100 ಇನ್ನೂರ=200 ಸಾವಿರ=1000 ಸಾವಿರದ=1000 ಲಕ್ಷ=100000 ಲಕ್ಷದ=100000 savira=1000 saavira=1000 laksha=100000 ಇನ್ನೂರು=200 innooru=200 innuru=200 ಮುನ್ನೂರ=300 ಮುನ್ನೂರು=300 munnooru=300 munnuru=300 ನಾನೂರ=400 ನಾನೂರು=400 ನಾನ್ನೂರ=400 nanooru=400 naanooru=400 nannooru=400 ಐನೂರ=500 ಐನೂರು=500 ainooru=500 ainuru=500 ಆರುನೂರ=600 ಆರುನೂರು=600 aarunooru=600 arunooru=600 ಏಳುನೂರ=700 ಏಳುನೂರು=700 elunooru=700 ಎಂಟುನೂರ=800 ಎಂಟುನೂರು=800 entunooru=800 ಒಂಬೈನೂರ=900 ಒಂಬೈನೂರು=900 ombainooru=900'],
  te: ['sunna okati rendu moodu mudu naalugu nalugu aidu aaru edu yedu enimidi yenimidi tommidi thommidi సున్నా ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది', `padi=10 padakondu=11 pannendu=12 padamudu=13 padamoodu=13 padnalugu=14 padhnalugu=14 padihenu=15 padhihenu=15 padaharu=16 padahaaru=16 padihedu=17 paddenimidi=18 pandommidi=19 iravai=20 iruvai=20 muppai=30 nalabhai=40 nalabai=40 yabhai=50 yabai=50 aravai=60 aruvai=60 debbai=70 enabhai=80 enabai=80 tombhai=90 thombai=90
    పది=10 పదకొండు=11 పన్నెండు=12 పదమూడు=13 పద్నాలుగు=14 పదిహేను=15 పదహారు=16 పదిహేడు=17 పద్దెనిమిది=18 పంతొమ్మిది=19 ఇరవై=20 ముప్పై=30 నలభై=40 యాభై=50 అరవై=60 డెబ్బై=70 ఎనభై=80 తొంభై=90`,
    'vanda=100 vandalu=100 vandala=100 noota=100 nuta=100 noru=100 veyyi=1000 velu=1000 vela=1000 laksha=100000 lakshalu=100000 వంద=100 వందలు=100 వందల=100 నూట=100 నూరు=100 వెయ్యి=1000 వేలు=1000 వేల=1000 లక్ష=100000 లక్షలు=100000 రెండొందలు=200 రెండొందల=200 rendondalu=200 rendondala=200 మూడొందలు=300 మూడొందల=300 moodondalu=300 mudondalu=300 నాలుగొందలు=400 నాలుగొందల=400 nalugondalu=400 naalugondalu=400 ఐదొందలు=500 ఐదొందల=500 aidondalu=500 aidondala=500 ఆరొందలు=600 ఆరొందల=600 aarondalu=600 arondalu=600 ఏడొందలు=700 ఏడొందల=700 edondalu=700 yedondalu=700 ఎనిమిదొందలు=800 ఎనిమిదొందల=800 enimidondalu=800 తొమ్మిదొందలు=900 తొమ్మిదొందల=900 tommidondalu=900'],
  ml: ['poojyam onnu randu moonnu moonu naalu nalu anchu aaru ezhu ettu onpathu ombathu പൂജ്യം ഒന്ന് രണ്ട് മൂന്ന് നാല് അഞ്ച് ആറ് ഏഴ് എട്ട് ഒൻപത്', 'pathu=10 irupathu=20', 'നൂറ്=100 nooru=100 aayiram=1000 ayiram=1000 ഇരുനൂറ്=200 ഇരുന്നൂറ്=200 irunooru=200 irunnooru=200 മുന്നൂറ്=300 munnooru=300 നാനൂറ്=400 നാന്നൂറ്=400 naanooru=400 nannooru=400 അഞ്ഞൂറ്=500 anjooru=500 anjnooru=500 അറുനൂറ്=600 അറുന്നൂറ്=600 arunooru=600 arunnooru=600 എഴുന്നൂറ്=700 ezhunnooru=700 എണ്ണൂറ്=800 ennooru=800 തൊള്ളായിരം=900 thollayiram=900'],
  or: ['', '', 'ଶହ=100 ହଜାର=1000 ଲକ୍ଷ=100000'],
  mr: ['shunya ek don teen tin char paach pach saha sat aath ath nau एक दोन तीन चार पाच सहा सात आठ नऊ शून्य', 'daha=10 vis=20 tis=30 chalis=40 pannas=50', 'शंभर=100 हजार=1000 लाख=100000 shambhar=100 hajar=1000 hazar=1000 lakh=100000 दोनशे=200 donshe=200 तीनशे=300 teenshe=300 tinshe=300 चारशे=400 charashe=400 charshe=400 chaarshe=400 पाचशे=500 pachashe=500 pachshe=500 paachshe=500 panchshe=500 सहाशे=600 sahashe=600 सातशे=700 satashe=700 satshe=700 saatshe=700 आठशे=800 athashe=800 athshe=800 aathshe=800 नऊशे=900 nushe=900 naushe=900 navushe=900'],
  bn: ['shunno shunyo ek dui tin char pach panch choy chhoy chhoi shat saat aat noy শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয়', 'dosh=10 kuri=20', 'শো=100 একশো=100 হাজার=1000 লাখ=100000 eksho=100 hajar=1000 hazar=1000 lakh=100000 দুশো=200 দুইশো=200 dusho=200 duisho=200 তিনশো=300 tinsho=300 teensho=300 চারশো=400 charsho=400 chaarsho=400 পাঁচশো=500 panchsho=500 pachsho=500 paachsho=500 ছয়শো=600 ছশো=600 chhoysho=600 choysho=600 chhosho=600 সাতশো=700 satsho=700 saatsho=700 shatsho=700 আটশো=800 atsho=800 aatsho=800 নয়শো=900 নশো=900 noysho=900 nosho=900'],
  gu: ['shunya mindu ek be tran char paanch panch chha saat aath nav શૂન્ય એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ', 'das=10 vees=20', 'સો=100 હજાર=1000 લાખ=100000 hajar=1000 hazar=1000 lakh=100000 બસો=200 baso=200 basso=200 ત્રણસો=300 transo=300 tranaso=300 ચારસો=400 charso=400 chaarso=400 પાંચસો=500 panchso=500 paanchso=500 છસો=600 chhaso=600 chhoso=600 સાતસો=700 satso=700 saatso=700 આઠસો=800 athso=800 aathso=800 નવસો=900 navso=900'],
  pa: ['sifar zero ikk ik do don tinn tin char chaar panj chhe satt sat atth ath naun nau ਸਿਫ਼ਰ ਇੱਕ ਦੋ ਤਿੰਨ ਚਾਰ ਪੰਜ ਛੇ ਸੱਤ ਅੱਠ ਨੌਂ', 'das=10 vih=20', 'ਸੌ=100 ਹਜ਼ਾਰ=1000 ਲੱਖ=100000 sau=100 hazar=1000 hajar=1000 lakh=100000'],
  ur: ['صفر ایک دو تین چار پانچ چھ سات آٹھ نو', 'دس=10 بیس=20', 'سو=100 ہزار=1000 لاکھ=100000'],
  ar: ['صفر واحد واحدة اثنان اثنين اتنين إثنين ثلاثة تلاتة ثلاث أربعة اربعة أربع اربع خمسة خمس ستة ست سبعة سبع ثمانية تمانية تمنية ثمان تسعة تسع sifr wahed wahid ithnan itnen tnen thalatha talata tlata arbaa arba3a khamsa sitta setta sabaa sab3a thamania tamanya tmanya tisaa tis3a tes3a', 'عشرة عشرون عشرين ثلاثين أربعين اربعين خمسين ستين سبعين ثمانين تسعين'],
  fa: ['صفر یک دو سه چهار پنج شش شیش هفت هشت نه', 'ده بیست سی چهل پنجاه شصت هفتاد هشتاد نود'],
  he: ['אפס אחת אחד שתיים שניים שלוש ארבע חמש שש שבע שמונה תשע', 'עשר עשרים'],
  ru: ['ноль нуль один одна раз два две три четыре пять шесть семь восемь девять nol odin dva tri chetyre pyat shest sem vosem devyat', 'десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать двадцать тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто'],
  uk: ['нуль один одна два дві три чотири пʼять п’ять пять шість сім вісім девять девʼять', 'десять двадцять тридцять сорок пятдесят'],
  el: ['μηδεν ενα δυο δύο τρια τεσσερα πεντε εξι επτα εφτα οκτω οχτω εννεα εννια miden ena dio dyo tria tessera pente exi efta okto ennia', 'δεκα εικοσι τριαντα σαραντα πενηντα εξηντα'],
  fil: ['wala isa dalawa tatlo apat lima anim pito walo siyam', 'sampu'],
  ms: ['kosong sifar satu dua tiga empat lima enam tujuh lapan sembilan', 'sepuluh'],
  vi: ['khong mot hai ba bon tu nam sau bay tam chin', 'muoi'],
  ca: ['zero un una dos dues tres quatre cinc sis set vuit nou', 'deu vint trenta'],
};
/** German, Dutch, Danish, Italian, Swedish, Spanish and Finnish write forty-two as one word. */
const JOINED: Record<string, RegExp> = {
  de: /^(?:ein|zwei|drei|vier|funf|fuenf|sechs|sieben|acht|neun)und(?:zwanzig|dreissig|vierzig|funfzig|fuenfzig|sechzig|siebzig|achtzig|neunzig)$/, nl: /^(?:een|twee|drie|vier|vijf|zes|zeven|acht|negen)en(?:twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig)$/,
  no: /^(?:(?:en|to|tre|fire|fem|seks|syv|otte|ni)og(?:tyve|tredive|tredve|fyrre|halvtreds|tres|halvfjerds|firs|halvfems)|(?:tjue|tretti|forti|femti|seksti|sytti|atti|nitti)(?:en|to|tre|fire|fem|seks|sju|syv|atte|ni))$/, sv: /^(?:tjugo|trettio|fyrtio|femtio|sextio|sjuttio|attio|nittio)(?:en|ett|tva|tre|fyra|fem|sex|sju|atta|nio)$/,
  it: /^(?:vent|trent|quarant|cinquant|sessant|settant|ottant|novant)[aio]?(?:uno?|due|tre|quattro|cinque|sei|sette|otto|nove)$/, es: /^veinti(?:un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)$/, fi: /^(?:kaksi|kolme|nelja|viisi|kuusi|seitseman|kahdeksan|yhdeksan)kymmenta(?:yksi|kaksi|kolme|nelja|viisi|kuusi|seitseman|kahdeksan|yhdeksan)?$/,
  hu: /^(?:huszon|harminc|negyven|otven|hatvan|hetven|nyolcvan|kilencven)(?:egy|ketto|harom|negy|ot|hat|het|nyolc|kilenc)$/, el: /^$/,
};
// ---- The table of India, which comes when a sentence needs it

let india: Record<string, string> | undefined = AT_HAND, filled = 0;
export { NoTable };
const INDIC = /[\u0600-\u06ff\u0900-\u0d7f]/, TYPED_HERE = later(() => new Set(TYPED_WORDS.split(' ')));
/** Does this text need the table? By its script, and in Latin letters by the words of the table itself: india-words.ts is made from it by a program, and a test compares them. */
export const needsIndia = (text: string): boolean => INDIC.test(text) || (text.match(/[a-z]{5,}/gi) ?? []).some((w) => TYPED_HERE().has(hand(w)));
/** Does it need the table, and is it not here yet? */
export const lacksIndia = (text: string): boolean => !india && needsIndia(text);
/** Fetches both. Throws when one does not come. */
export async function fillIndia(): Promise<void> { await Promise.all([india ? undefined : import('./india.ts').then((m) => { setIndia(m.INDIA); }), fetchList()]); }
/** For `fillIndia`, and for the tests, which take it away. */
export function setIndia(table: Record<string, string> | undefined): void { india = table; filled++; values = undefined; wide = undefined; met.clear(); doubted.clear(); alike.clear(); weighed.clear(); }
/** The net under it: no rule about numbers reads such a text without the table, whichever way it came here. */
export const needWhole = (text: string): void => { if (lacksIndia(text)) throw new NoTable('the table of India is not here'); };
/** Made at the first call, and once more after the table has come. */
function since<T>(make: () => T): () => T { let at = -1, it: T | undefined; const get = () => { if (at !== filled) { it = make(); at = filled; } return it as T; }; later(get); return get; }

const words = (row: string): string[] => row.trim().split(/\s+/).filter(Boolean).map((w) => w.split('=')[0]), upTo99 = (all: (string | undefined)[]) => all.slice(0, 2) as string[];
const WORDS = since(() => { const all = new Map<string, { langs: Set<string>; two: Set<string> }>(); for (const [lang, rows] of Object.entries(COUNTING)) upTo99(rows).forEach((row, i) => { for (const w of words(row)) { const k = flat(w), x = all.get(k) ?? { langs: new Set<string>(), two: new Set<string>() }; x.langs.add(lang); if (i) x.two.add(lang); all.set(k, x); } }); for (const { lang, w } of TENS()) { const x = all.get(flat(w)) ?? { langs: new Set<string>(), two: new Set<string>() }; x.langs.add(lang); x.two.add(lang); all.set(flat(w), x); } return all; });
/** 10 to 99 in the languages of India, one word each: language, word, worth. Hindi has its list in digits.ts, and it is always here. */
const TENS = since(() => [['hi', HINDI.split(' ').slice(10).join(' ')], ...Object.entries(india ?? {})].flatMap(([lang, row]) => row.split(' ').flatMap((ws, i) => ws.split('/').filter((w) => w !== '-').map((w) => { const t = hand(w); return { lang, w, n: i + 10, typed: t.length > 4 && !OTHERWISE.has(t) ? t : '' }; }))));
/** The same in Latin letters, as anybody's hand writes them: "panchvis" and "panchavees" are one. Short ones are left out, because "stays" and "star" would be among them. */
const TYPED = since(() => { const all = new Map<string, { langs: Set<string>; two: Set<string> }>(); for (const { lang, typed: k } of TENS()) { if (!k) continue; const x = all.get(k) ?? { langs: new Set<string>(), two: new Set<string>() }; x.langs.add(lang); x.two.add(lang); all.set(k, x); } return all; });
/** Words that mean something else far more often, spelled as `hand` spells them. */
const OTHERWISE = list('siter senti sentis costi cialis tetis cotis conti contis coter cursi corsi testi tentis trepa tripa biali bialis covis cornu iruptio curlis tetris tiris pensat cosat cesti pstis');
/** One spelling for many: a short "a" between two consonants is written by one hand and left out by the next. */
const heardAs = new Map<string, string>();
const hand = (w: string): string => { const had = heardAs.get(w); if (had !== undefined) return had; const h = fold(w).replace(/(?<=[^aeiou])a(?=[^aeiou]+[aeiou])/g, ''); if (heardAs.size > 2000) heardAs.clear(); heardAs.set(w, h); return h; };
/** Hindi in Latin letters is spelled as each hand likes: "sattaavan", "unees". Two vowels are one, and so are two consonants. */
const squeeze = (k: string) => k.replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/([^aeiou])\1/g, '$1'), SQUEEZED = since(() => new Map([...WORDS()].filter(([k, w]) => k.length > 3 && w.langs.has('hi')).map(([k, w]) => [squeeze(k), w])));
/** Hundreds and thousands: what stands beside one of these is a quantity, unless a code is spoken of. */
export const SCALE = list(`hundred hundreds thousand thousands lakh lakhs lac lacs crore crores million millions billion sau hazaar hazar hajar hajaar सौ हज़ार हजार लाख करोड़ cien ciento cientos cientas mil millon millones cem cento centos cent cents mille milliers hundert tausend mila milione hundra hundrede hundre tusen tusind honderd duizend sto sta tysiac tysiace tysiecy yuz bin milyon ratus ribu juta mia elfu laki nooru aayiram nuru savira sataa tuhat сто двести триста пятьсот тысяча тысячи тысяч مئة مية ألف الف آلاف مليون k gross dozen dozens darjan`);
/** Four digits or more, written together: no hundred or thousand behind them makes a quantity of that. Only money or a unit does. */
const LONG = /\d{4}|\d[.,'’]\d{3}(?!\d)/;
/** One, in its many forms, is also "a". It counts only beside another number. */
const ONE = list('one un una une uno um uma ein eins eine een en ett et ek एक ondu onnu oru satu bir jeden jedna один одна واحد واحدة yksi moja isa');
/** Number words that are everyday words in some other language: "to", "on", "do". */
const ALSO = list('to on do due six no ni un una une uno en et te be a at hat sat sei set sis sex so het dort ti elf one the moja nau das dus tis bis bin sita tin tres mot hai ba bon sau die');

// ---- What a sum in words is worth, in the languages whose tens and hundreds have their worth in the table

const LINKS: Record<string, Set<string>> = { es: list('y'), pt: list('e'), fr: list('et'), ...Object.fromEntries(['te', 'ta', ...'hi mr bn gu pa ur or kn ml'.split(' ')].map((l) => [l, new Set<string>()])) };
/** How a word is looked up. Every word stands in the table in its own letters, so only small differences of a hand are evened out in Latin ones: "aaru" and "aru", "irubadhu" and "irubadu". Never by sound alone: "aidu", five, sounds like "edu", seven. */
const looked = (w: string, lang: string): string => (INDIC.test(w) ? w.normalize('NFC').replace(/[\u200b-\u200d]/g, '') : lang === 'te' || lang === 'ta' ? flat(w).replace(/([tdb])h/g, '$1').replace(/aa/g, 'a').replace(/oo/g, 'u').replace(/ee/g, 'i').replace(/([^aeiou])\1/g, '$1') : flat(w)), NORTH = new Set('hi mr bn gu pa ur or kn ml'.split(' '));
let values: Map<string, Map<string, number>> | undefined; const doubted = new Set<string>(), alike = new Map<string, Map<string, number>>();
/** Two words that sound alike and are worth different things are worth nothing here: they are asked for. */
function valued(): NonNullable<typeof values> {
  if (values) return values; values = new Map();
  for (const lang of Object.keys(LINKS)) {
    const m = new Map<string, number>(), clash = new Set<string>(), add = (w: string, n: number) => { const k = looked(w, lang); if (!k) return; if (m.has(k) && m.get(k) !== n) clash.add(k); m.set(k, n); if (NORTH.has(lang) && INDIC.test(w)) { typed(hand(w), n); } }, sounds = new Map<string, number>(), typed = (t: string, n: number) => { if (t.length > 4) sounds.set(t, sounds.has(t) && sounds.get(t) !== n ? 0 : n); };
    DIGITS[lang].split('|').slice(0, 10).forEach((ws, n) => { for (const w of ws.split(' ')) if (w && n) add(w, n); });
    for (const row of COUNTING[lang].slice(1, 3)) for (const w of row!.trim().split(/\s+/)) { const [k, n] = w.split('='); if (n) add(k, +n); }
    for (const x of TENS()) if (x.lang === lang) { m.set(looked(x.w, lang), x.n); if (x.typed) typed(x.typed, x.n); }
    for (const k of clash) { m.delete(k); doubted.add(`${lang} ${k}`); } values.set(lang, m); alike.set(lang, sounds);
  }
  return values;
}
/** What a word is worth in each of these languages. Looked up once for a word, because a long text asks for the same ones again and again. */
const met = new Map<string, Map<string, number>>();
function means(w: string): Map<string, number> {
  const had = met.get(w); if (had) return had; const out = new Map<string, number>(), plain = /^[a-z]+$/.test(w), sound = plain ? hand(w) : '';   // "sáu" is six in Vietnam, and no "sau"
  for (const [lang, m] of valued()) { if (NORTH.has(lang) && !plain && !INDIC.test(w)) continue; const n = m.get(looked(w, lang)) ?? (sound.length > 4 && !OTHERWISE.has(sound) ? alike.get(lang)!.get(sound) : undefined); if (doubted.has(`${lang} ${looked(w, lang)}`)) { out.clear(); out.set('', 0); break; } if (n) out.set(lang, n); }
  if (met.size > 2000) met.clear(); met.set(w, out); return out;
}
/** "Paintalis sau", forty-five hundred, is how these say 4,500. */
const HINDI_WAY = new Set('hi mr gu pa ur'.split(' '));
/** In one language: thousands before hundreds before tens before ones, each once. Anything else is no number that anybody says. */
function inOne(all: string[], lang: string): { n: number; scaled: boolean } | null {
  const link = LINKS[lang]; let total = 0, part = 0, small = 0, room = 1e9, scaled = false, linked = false;
  for (const [i, w] of all.entries()) {
    if (link.has(w)) { if (!i || linked || i === all.length - 1) return null; linked = true; continue; }
    const n = means(w).get(lang); if (n === undefined) return null;
    if (n >= 1000) { const x = part + small || 1; if (n >= room) return null; total += x * n; room = n; part = small = 0; scaled = true; }
    else if (n === 100) { if (part || small > (HINDI_WAY.has(lang) ? 99 : 9)) return null; part = (small || 1) * 100; small = 0; scaled = true; }
    else if (n > 100) { if (part || small) return null; part = n; scaled = true; }
    else if (!small) small = n;
    else if (lang === 'fr' && small === 4 && n === 20) small = 80;
    else if (lang === 'fr' && small === 10 && n > 6 && n < 10) small += n;
    else if (small >= 20 && small % 10 === 0 && (n < 10 || (lang === 'fr' && (small === 60 || small === 80) && n < 20))) small += n;
    else return null;
    linked = false;
  }
  const n = total + part + small; return n ? { n, scaled } : null;
}
/** What a phrase of number words is worth, when every word of it belongs to one language and all languages that could be meant say the same. Else null, and the person is asked. `scaled`: a hundred or a thousand is in it. `indian`: by a table of a language of India. */
export function worth(phrase: string): { n: number; scaled: boolean; indian: boolean } | null {
  if (/\d/.test(phrase)) return null;                                        // every word of it has to be a word
  const had = weighed.get(phrase); if (had !== undefined) return had;
  needWhole(phrase); const is = weigh(phrase); if (weighed.size > 2000) weighed.clear(); weighed.set(phrase, is); return is;
}
/** What was asked already. A long text asks for the same words again and again. Forgotten when the table of India comes. */
const weighed = new Map<string, ReturnType<typeof weigh>>(), TONGUES = Object.keys(LINKS);
function weigh(phrase: string): { n: number; scaled: boolean; indian: boolean } | null {
  const all = phrase.toLowerCase().replace(/(?<=\p{L})[-\u2010\u2011](?=\p{L})/gu, ' ').trim().split(/\s+/); if (!all[0] || all.length > 20) return null;
  // Only the languages that every word of it belongs to are tried.
  let langs = TONGUES; for (const w of all) { const m = means(w); if (m.has('')) return null; langs = langs.filter((l) => m.has(l) || LINKS[l].has(w)); if (!langs.length) return null; }
  let one: { n: number; scaled: boolean; indian: boolean } | null = null; for (const l of langs) { const x = inOne(all, l); if (!x) continue; if (one && one.n !== x.n) return null; one ??= { ...x, indian: !LINKS[l].size }; } return one;
}
/** What it is worth in one of these languages, if all of them that can read it agree. For a place where the words beside it say already that a number is meant. */
export function worthIn(phrase: string, langs: string[]): number | undefined {
  needWhole(phrase); const all = phrase.toLowerCase().replace(/(?<=\p{L})[-\u2010\u2011](?=\p{L})/gu, ' ').trim().split(/\s+/), n = new Set(langs.flatMap((l) => inOne(all, l)?.n ?? [])); return n.size === 1 ? [...n][0] : undefined;
}
/** The languages this phrase can be read in as a number, by the tables above. */
export const readIn = (phrase: string): string[] => { const all = phrase.toLowerCase().split(/[\s-]+/); return Object.keys(LINKS).filter((l) => inOne(all, l)); };
/** The number words of such a language, for somebody who looks for a slip of spelling beside one. */
export const wordsIn = (lang: string): string[] => [...valued().get(lang)?.keys() ?? [], ...LINKS[lang] ?? []];
/** Two to nine hundred in one word, as the languages of India join them: "donshe", "teenso", "দুশো". 0: it is none, or two languages do not agree. */
export function joined(w: string): number { const m = means(w); if (!m.size || m.has('')) return 0; const n = new Set(m.values()), one = n.size === 1 ? [...n][0] : 0; return one >= 200 && one <= 900 && one % 100 === 0 ? one : 0; }
/** Is it a number word of one of these languages? */
export const isWorth = (w: string): boolean => { const m = means(w); return m.size > 0 && !m.has(''); };

// ---- Three digits in a row, in any language there is a table for

/** Every word for a digit in some hundred languages (src/digits.ts), and which languages it is one in. Far too many everyday words are among them to look at one alone: three in a row, in one language, are looked at. Made when it is first needed. */
/** `own`: the languages that write it so themselves. In the others it is only how their word sounds in Latin letters. */
interface Wide { get(k: string): { langs: Set<string>; own: Set<string>; two: boolean } | undefined; has(k: string): boolean }
let wide: Wide | undefined;
const WIDEST = 14, plainly = (w: string) => flat(w).replace(/[’ʼ`]/g, "'");
/** "Double five" is five, five. */
export const TIMES = new Map<string, number>([...'double dubble dabal dabul डबल डबुल డబుల్ டபுள் டபிள் ಡಬಲ್ ഡബിൾ ডাবল ડબલ ਡਬਲ ڈبل doble duplo dupla doppel doppelt doppio doppia dubbel dobbelt dobbel çift ganda mara dvojitý двойной двойная ダブル'.split(' ').map((w) => [plainly(w), 2] as const), ...'triple treble tripal tripple ट्रिपल ట్రిపుల్ டிரிபிள் ட்ரிபிள் ட்ரிபுள் ಟ್ರಿಪಲ್ ട്രിപ്പിൾ ট্রিপল ટ્રિપલ ਟ੍ਰਿਪਲ ٹرپل triplo tripla dreifach triplo tripel üçlü тройной トリプル'.split(' ').map((w) => [plainly(w), 3] as const), ...'quadruple चौगुना'.split(' ').map((w) => [plainly(w), 4] as const)]);
/** The first sentence of a day waits for this, so it holds strings, and makes a set only for a word that was looked up. */
function everywhere(): Wide {
  if (wide) return wide; const by = new Map<string, string>(), add = (k: string, lang: string) => { const had = by.get(k); by.set(k, had ? `${had} ${lang}` : lang); };
  // "2" after a language: two digits.
  const row = (words: string[], lang: string) => { for (const w of words) { if (!w) continue; const own = plainly(w); add(own, lang); if (/[\u0250-\uffff]/.test(own)) { const l = plainly(latin(w)); if (l !== own) add(l, `~${lang}`); } } };
  for (const [lang, all] of Object.entries(DIGITS)) all.split('|').forEach((ws, i) => { row(ws.split(' '), i === 10 ? `${lang}2` : lang); });
  for (const [lang, all] of Object.entries(COUNTING)) upTo99(all).forEach((ws, i) => { row(words(ws), i ? `${lang}2` : lang); });
  for (const { lang, w } of TENS()) add(plainly(w), `${lang}2`);
  const seen = new Map<string, { langs: Set<string>; own: Set<string>; two: boolean }>();
  wide = { has: (k) => by.has(k), get: (k) => { const had = seen.get(k); if (had) return had; const s = by.get(k); if (!s) return undefined; const all = s.split(' '), x = { langs: new Set(all.map((l) => l.replace(/[~2]/g, ''))), own: new Set(all.filter((l) => !l.startsWith('~')).map((l) => l.replace('2', ''))), two: all.every((l) => l.endsWith('2')) }; seen.set(k, x); return x; } };
  return wide;
}
/** The small numbers that stand in a text as words, in any language of the table: "hon e bara sju" has a seven. */
export const smallSaid = (text: string): Set<number> => { const here = new Set((text.match(/[\p{L}\p{M}'’]{3,}/gu) ?? []).map(plainly)), out = new Set<number>(); for (const all of Object.values(DIGITS)) all.split('|').forEach((ws, i) => { if (ws.split(' ').some((x) => x.length > 2 && here.has(plainly(x)))) out.add(i); }); return out; };
/** Is it a word for a number in some language of the table? */
export const digitWord = (w: string): boolean => { needWhole(w); return everywhere().has(plainly(w)); };
/** And one of ten or more, so that it stands for two digits: "forty". */
export const tens = (w: string): boolean => { needWhole(w); return everywhere().get(plainly(w))?.two ?? false; };
/** The languages in which it is one. */
export const digitHomes = (w: string): string[] => { needWhole(w); return [...(everywhere().get(plainly(w))?.langs ?? [])]; };
/** Might there be a number in it that was said piece by piece? Three words in a row that could be a piece. Asked before anything dear is made ready. */
export const maybePieces = (text: string, letter: (w: string) => boolean): boolean => { needWhole(text); const m = everywhere(); let row = 0; const words = [...text.matchAll(/\p{Nd}+|[\p{L}\p{M}〇'’ʼ\u200c\u200d]+(?:-[\p{L}\p{M}]+)*/gu)].flatMap((x) => (!x[0].includes('-') || m.has(plainly(x[0])) ? [x] : x[0].split('-').map((w) => [w])));
  const seen = new Map<string, 0 | 1 | 2>(), kind = (w: string): 0 | 1 | 2 => { const k = plainly(w); return w.length === 1 || /^\p{Nd}/u.test(w) || m.has(k) || letter(k) || (UNSPACED.test(w) && w.length > 2) || (/[\u0250-\uffff]/.test(k) && m.has(plainly(latin(w)))) ? 2 : /^\p{Lu}{2,6}$/u.test(w) || /^(?:for|as|in|capital|dash|and|then|double|triple)$/.test(k) ? 1 : 0; };
  for (const [w] of words) { let is = seen.get(w); if (is === undefined) { is = kind(w); seen.set(w, is); } row = is === 2 ? row + 1 : is ? row : 0; if (row > 2) return true; } return UNSPACED.test(text); };
/** Scripts that put no space between words. */
const UNSPACED = /[〇\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** What counts something after figures in those scripts: a year, a day, an hour, people, money. */
const COUNTER = /^(?:年|月|日|時|时|点|分|秒|人|円|圓|元|块|塊|個|个|回|歳|岁|歲|度|番目|階|층|년|월|일|시|분|명|원|개|번째|살|ปี|วัน|บาท|คน|โมง|นาที)/u;
interface Row { at: number; to: number; digits: number }
/** One small word over and over is a laugh, a no, or a key that sticks: "ha ha ha ha", and "to to to to" with nothing around it. It does not go to a model, and nobody is asked about it. */
export function isCall(row: string, said: string): boolean { const all = row.trim().split(/[\s,.\-–—/·_]+/).map(flat); return CALLS.has(all[0]) && all.every((w) => w === all[0]) && (!/^(?:do|to|si|da|ja|ne|nee)$/.test(all[0]) || row.trim() === said.trim().replace(/[.!?]+$/, '')); }
/** Figures far away that are words of every day in English or Hindi: all short ones, and these. "Fifty fifty, once it is sold": in Spanish that is eleven. */
const AWAY = list('once soon song fire pump null dues baat wala mann asia tara lima'); export const elsewhere = (w: string): boolean => /^[a-z]{1,3}$/.test(w) || AWAY.has(w);
/** What may stand between two of them. */
const SIDE = /^[\s,.\-–—/·_、・،]*$/, CALLS = list('no na nah ha he ho so go do to ok yo hey nee ne si da ja');
/** Words for digits written together: "ゼロハチイチキュー", "zerooitoumnove". `whole`: nothing else may stand in the word. */
function together(s: string, whole: boolean): Row | undefined {
  const m = everywhere(), k = plainly(s); if (k.length !== s.length) { if (!whole) return undefined; }
  let best: Row | undefined;
  for (let from = 0; from < (whole ? 1 : k.length); from++) {
    if (best && from < best.to) continue;
    // The furthest reach for each set of languages: a short stack is enough, words are short.
    const stack: { i: number; n: number; digits: number; langs: Set<string> | null }[] = [{ i: from, n: 0, digits: 0, langs: null }], seen = new Set<string>();
    while (stack.length) {
      const x = stack.pop()!, key = `${x.i}|${x.n}|${x.langs ? [...x.langs].join() : ''}`; if (seen.has(key) || seen.size > 400) continue; seen.add(key);
      let on = false; for (let l = Math.min(WIDEST, k.length - x.i); l > 0; l--) { const w = m.get(k.slice(x.i, x.i + l)); if (!w || (whole && l < 2)) continue; const langs = x.langs ? meet(x.langs, w.langs) : w.langs; if (langs) { on = true; stack.push({ i: x.i + l, n: x.n + 1, digits: x.digits + (w.two ? 2 : 1), langs }); } }
      // Where the row stops, and not halfway: "二〇二六年" is a year.
      if (!on && x.n > 2 && (whole ? x.i === k.length && x.i >= 3 * x.n : !COUNTER.test(k.slice(x.i))) && (!best || x.i - from > best.to - best.at)) best = { at: from, to: x.i, digits: x.digits };
    }
  }
  return best;
}
const ACCOUNTS = /(?<![\p{L}\p{M}])(?:accounts?|acct|a\/c|khaa?t[ae]|खाता|खाते|cuenta|conta|compte|conto|konto\p{L}{0,8}|rekening\p{L}{0,8}|folio|policy)(?![\p{L}\p{M}])/iu;
/** Three or more words for digits side by side, whatever the language and with or without spaces. Nobody has to know which language it is. */
export function rows(text: string): Row[] {
  needWhole(text);
  const m = everywhere(), out: Row[] = [], words: { at: number; to: number; w?: { langs: Set<string>; own: Set<string>; two: boolean } }[] = [];
  // Some languages write one digit as two words with a dash: "arfineq-marlunnik". Such a word is taken whole when the table has it.
  // And Arabic typed in Latin letters has figures for sounds: "sab3a".
  const parts = [...text.matchAll(/(?:[\p{L}\p{M}〇'’ʼ\u200c\u200d]|(?<=\p{L})[2-9](?=\p{L}))+/gu)], each = parts.flatMap((x, i) => { const n = parts[i + 1], p = parts[i - 1], whole = (a?: RegExpMatchArray, b?: RegExpMatchArray) => (a && b && text.slice(a.index! + a[0].length, b.index) === '-' && m.has(plainly(`${a[0]}-${b[0]}`)) ? `${a[0]}-${b[0]}` : ''); return whole(p, x) ? [] : [{ 0: whole(x, n) || x[0], index: x.index! }]; });
  for (const x of each) {
    const at = x.index, to = at + x[0].length, one = UNSPACED.test(x[0]);
    const w = m.get(plainly(x[0])) ?? (/[\u0250-\uffff]/.test(x[0]) ? m.get(plainly(latin(x[0]))) : undefined);
    // "Teen ek saath": three together, and not three, one and sixty.
    if (w && /^(?:sa+th|साथ)$/i.test(x[0]) && /(?:^|\s)(?:ek|एक)\s$/i.test(text.slice(Math.max(0, at - 6), at))) { words.push({ at, to }); continue; }
    if (w) { words.push({ at, to, w }); continue; }
    const t = one ? together(x[0], false) : x[0].length > 8 && x[0].length < 60 ? together(x[0], true) : undefined; if (t) out.push({ at: at + t.at, to: one ? at + t.to : to, digits: t.digits });
    words.push({ at, to });
  }
  // "Pin do do do": three small ones are a number only where a secret or an account is spoken of, in the same line.
  const lines = new Map<number, boolean>(), near = (a: number, b: number): boolean => { const from = text.lastIndexOf('\n', a - 1) + 1, to = text.indexOf('\n', b), known = lines.get(from); if (known !== undefined) return known; const line = text.slice(from, to < 0 ? undefined : to), is = !!speaks(line) || ACCOUNTS.test(line); lines.set(from, is); return is; };
  for (let i = 0; i < words.length;) {
    const first = words[i]; if (!first.w) { i++; continue; }
    let j = i, langs = first.w.langs, digits = first.w.two ? 2 : 1;
    while (j + 1 < words.length && SIDE.test(text.slice(words[j].to, words[j + 1].at))) { const n = words[j + 1].w, both = n && meet(langs, n.langs); if (!both) break; langs = both; digits += n.two ? 2 : 1; j++; }
    const run = words.slice(i, j + 1).map((x) => text.slice(x.at, x.to));
    // Three small words need more: they have to be written so in that language, and not only sound like it. "Și să nu" is "and not to", though it sounds like figures far away. And "no no no" is a call.
    // Four are held back however small and everyday they are. Nobody speaks like that, and a code has four.
    if (run.length > 3 || (run.length === 3 && (run.some((s) => s.length > 3 || /[\u0250-\uffff]/.test(s)) || ([...langs].some((l) => words.slice(i, j + 1).every((x) => x.w!.own.has(l))) && !(CALLS.has(flat(run[0])) && run.every((s) => flat(s) === flat(run[0])))) || (!run.every((s) => /^(?:no|na)$/i.test(s)) && near(first.at, words[j].to))))) out.push({ at: first.at, to: words[j].to, digits });
    i = j + 1;
  }
  // Four figures in a row, said in one language with English or Hindi among it, with written ones between them, or with "double": people mix them, "ek two teen 4", "double five double seven".
  // Any mixture of languages would be too much: "și să nu uit de" are five figures from five countries.
  // Nor does a small word of a third language count beside theirs: "at nine thirty" has no eight of Bengali in it, "ek hai" no two of Vietnam, and "teen sau chalis" no six.
  interface Part { at: number; to: number; n: number; times?: number; own?: Set<string>; small?: boolean }
  const row4: Part[] = [...words.flatMap((x): Part[] => { const k = plainly(text.slice(x.at, x.to)), times = TIMES.get(k); return times ? [{ at: x.at, to: x.to, n: 0, times }] : x.w ? [{ at: x.at, to: x.to, n: x.w.two ? 2 : 1, own: x.w.own, small: elsewhere(k) || SCALE.has(flat(k)) }] : []; }), ...[...text.matchAll(/(?<![\p{L}\p{M}\p{N}.,:/\uE000])\p{Nd}{1,2}(?![\p{L}\p{M}\p{N}:/\uE001]|[.,]\p{Nd})/gu)].map((m) => ({ at: m.index, to: m.index + m[0].length, n: m[0].length }))].sort((a, b) => a.at - b.at);
  for (let i = 0; i < row4.length;) {
    let j = i, digits = 0, times = 1, last = i, langs: Set<string> | undefined, small = false, theirs: Set<string>[] = [];
    for (; j < row4.length && (j === i || SIDE.test(text.slice(row4[j - 1].to, row4[j].at))); j++) {
      const p = row4[j]; if (p.times) { if (times > 1) break; times = p.times; continue; }
      if (p.own) {
        const both = p.own.has('en') || p.own.has('hi'), left: Set<string> | null | undefined = both ? langs : langs ? meet(langs, p.own) : p.own; if (left === null) break;
        const now = both && !theirs.includes(p.own) ? [...theirs, p.own] : theirs, tiny: boolean = small || (!both && Boolean(p.small)); if (tiny && left && now.some((o) => ![...left].some((l) => o.has(l)))) break; langs = left; theirs = now; small = tiny;
      }
      digits += p.n * times; times = 1; last = j + 1;
    }
    const row = row4.slice(i, last), said = row.filter((p) => p.own ?? p.times).length, range = row.every((p, x) => Boolean(p.own) === (x % 2 === 1)) && row.length % 2 === 1;      // "3 to 5 to 7"
    if (range) { i = Math.max(last, i + 1); continue; }
    const is = digits > 3 && said > 1 && row.length > (row.some((p) => p.times) ? 1 : 2); if (is && out.some((o) => o.at <= row[0].at && o.to >= row.at(-1)!.to)) { i = last; continue; }
    if (is) { const at = row[0].at, to = row.at(-1)!.to; for (let x = out.length - 1; x >= 0; x--) if (out[x].at < to && out[x].to > at) out.splice(x, 1); out.push({ at, to, digits }); i = last; } else i++;
  }
  return out;
}

// ---- Known kinds of number

const SIGN = '[₹$€£¥₩₦₱₺₽₫฿₴]|r\\$|rs|inr|eur|usd|gbp|ksh|kes|brl|aed|sek|nok|dkk|kr|chf|pln|zł|zl|tl|try|idr|rp|php|ngn|jpy|cad|aud|sgd|руб|р|ر\\.س|ريال|درهم|جنيه|دينار';
const CURRENCY = new Even(`^(?:${SIGN}|rupees?|rupaye?|rupaiye|rupiya|rupai|rupay|रुपये|रुपए|रुपया|रु|euros?|dollars?|dollari|pounds?|quid|bucks?|pesos?|reais|real|francs?|franken|kronor|kroner|kronen|krona|krone|kruunua|euroa|euro|shillings?|shilingi|lira|liras[iı]?|zlot\\p{L}*|złot\\p{L}*|rupiah|perak|yen|naira|dirhams?|рубл\\p{L}*|руб|cents?|paise|paisa|cts?|roobai|rubai|roopayi|rubaayi|rupayi|rupees-a|ரூபாய்|ರೂಪಾಯಿ|bob)$`, 'iu');
const WITH_SIGN = new Even(`^(?:${SIGN})\\.?\\d|\\d(?:[.,]\\d+)?(?:${SIGN}|/-|k|m|mn|l|lakh|cr|euro|eur|:-)$`, 'iu');
/** What is measured or counted in hundreds in an ordinary day. */
const UNIT = new Even(/^(?:kgs?|kilos?|kilogram\p{L}*|g|gms?|grams?|gramm\p{L}*|grammes?|gramos?|gramas?|grammi|gram|mg|mcg|kms?|kilomet\p{L}*|kilómetros|quil[oô]metros|chilometri|m|mtrs?|met(?:er|re)s?|metros?|metri|cm|mm|ft|feet|inch\p{L}*|miles?|ml|cl|dl|ltrs?|lit(?:er|re)s?|litros?|litri|liters?|cc|kwh|units?|mins?|minutes?|minut\p{L}*|minuten|mint|dakika|menit|dakika\p{L}*|hrs?|hours?|horas?|heures?|stunden?|std|uur|uren|timm\p{L}*|timer|ghant\p{L}*|ore|saat|jam|h|secs?|seconds|sekund\p{L}*|days?|din|dino|días|dias|jours?|tage?n?|dagen|dagar|giorni|gün|dni|hari|siku|päivää|दिन|дн\p{L}*|weeks?|months?|years?|years-old|yrs?|yo|saal|años|anos|ans|jahre?n?|jaar|år|anni|yaş\p{L}*|lat|tahun|miaka|steps?|kadam|pasos|passos|pas|schritte|stappen|steg|passi|adım|kroków|langkah|hatua|шаг\p{L}*|pages?|páginas?|seiten|pagina'?s|sidor|pagine|sayfa\p{L}*|stron\p{L}*|panne|halaman|pushups?|reps?|calories|cals?|kcal|kalori\p{L}*|calor[ií]as|words|people|guests|log|logon|personas|pessoas|personnes|leute|gäste|personer|mensen|persone|kişi\p{L}*|osób|orang|watu|tekens|characters|chars|letters|caract[eèé]res|zeichen|znak[oó]w|tecken|caratteri|karakter\p{L}*|huruf|times|baar|bar|veces|vezes|fois|mal|keer|gånger|volte|kez|razy|kali|percent|prozent|procent|por|°c?|bpm|mmhg|mgdl|hz|gb|mb|tb|mbps|sq|sqft|°f|likes|photos|points?|pts|stück|styck|pcs|pieces|eggs|bags|boxes|кг|км|г|мл|л|мин\p{L}*|час\p{L}*|лет|раз|كيلو|كم|دقيقة|دقائق|ساعة|ساعات|يوم|أيام|سنة)$/iu);
const MEASURED = new Even(/^(?:sugar|glucose|bp|pressure|tension|weight|vazan|wajan|vajan|steps|pulse|heart|spo2|oxygen|temp|temperature|fever|bukhar|cholesterol|hba1c|score|scored|az[uú]car|tensi[oó]n|a[cç][uú]car|glicemia|glic[eé]mie|zucker|blutdruck|puls|puls\p{L}*|blodsocker|suiker|bloeddruk|blodtryck|tansiyon|şeker\p{L}*|cukier|ci[sś]nieni\p{L}*|gula|tensi|peso|gewicht|poids|vikt|kilo|शुगर|बीपी|давлен\p{L}*|пульс|сахар|الضغط|السكر)$/iu);
const CLOCKED = new Even(/^(?:at|by|till|until|from|around|um|bis|ab|gegen|à|vers|jusqu'à|kl|klockan|kello|om|rond|tot|a|alas|las|às|as|alle|dalle|ore|saat|o|jam|pukul|saa|в|к|до|الساعة|baje|bajey|बजे)$/iu), HOURS = /^(?:am|pm|baje|bajey|baj|bajkar|बजे|uhr|uur|h|heures?|horas|ore|o'?clock|maniku|manikku|gantege|gante|utc|ist|час\p{L}*|утра|вечера|noon|sharp)$/iu;
const WITH = /^(?:with|using|mit|avec|con|col|com|med|met|ile|is|är|er|ist|es|est|é|è|hai|to|jest|z|kwa|dengan|by|:|=)$/iu, WEEKDAY = new Even(/^(?:mon|tues?|wed|thu|thurs?|fri|sat|sun|\p{L}+day|today|tomorrow|tonight|lunes|martes|miércoles|jueves|viernes|sábado|domingo|hoy|mañana|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain|\p{L}+tag|heute|morgen|mittwoch|segunda|terça|quarta|quinta|sexta|hoje|amanhã|\p{L}+dag|imorgon|i ?morgen|vandaag|lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica|domani|oggi|kal|aaj|parso|somvar|bugün|yarın|\p{L}*(?:salı|çarşamba|perşembe|cuma|pazar|pazartesi)|jutro|dziś|poniedziałek|wtorek|środę|czwartek|piątek|sobotę|niedzielę|besok|kesho|leo|naalaikku|naale|nale|innikku|завтра|сегодня|غدا|اليوم|कल|आज)$/iu);
const MONTH = new Even(/^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december|jän|januar\p{L}*|februar\p{L}*|märz|maart|mars|mai|maj|mei|juni|juli|okt\p{L}*|dez\p{L}*|ene|enero|febrero|marzo|abr|abril|mayo|junio|julio|ago|agosto|septiembre|octubre|noviembre|dic|diciembre|janeiro|fevereiro|março|maio|junho|julho|setembro|outubro|novembro|dezembro|janv\p{L}*|févr\p{L}*|fev|avr\p{L}*|juin|juillet|août|décembre|octobre|novembre|septembre|genn\p{L}*|febbraio|aprile|maggio|giugno|luglio|settembre|ottobre|dicembre|ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık|styczni\p{L}*|lut\p{L}*|marc\p{L}*|kwietni\p{L}*|maja|czerw\p{L}*|lip\p{L}*|sierpni\p{L}*|wrześ?ni\p{L}*|października|listopad\p{L}*|grud\p{L}*|januari|februari|maret|agustus|agusti|augusti|desember|desemba|disember|tammi\p{L}*|helmi\p{L}*|tareekh|tarikh|tareek|जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|январ\p{L}*|феврал\p{L}*|март\p{L}*|апрел\p{L}*|ма[йя]|июн\p{L}*|июл\p{L}*|август\p{L}*|сентябр\p{L}*|октябр\p{L}*|ноябр\p{L}*|декабр\p{L}*|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)$/iu);

const day = (a: string, b: string) => (+a >= 1 && +a <= 31 && +b >= 1 && +b <= 12) || (+b >= 1 && +b <= 31 && +a >= 1 && +a <= 12);
const DATED = /^(\d{1,2})([./-])(\d{1,2})(?:\2(?:19|20)?\d{2}|\2)?$/, ISO = /^(?:19|20)\d\d-(?:0\d|1[0-2])-(?:[0-2]\d|3[01])$/, CLOCK = /^(?:[01]?\d|2[0-4])[:h.][0-5]\d(?::[0-5]\d)?(?:am|pm|h|uhr)?(?:[-–](?:[01]?\d|2[0-4])[:h.][0-5]\d(?:am|pm)?)?$/i, HOUR = /^(?:[01]?\d|2[0-4])(?:[-–](?:[01]?\d|2[0-4]))?(?:am|pm|h|uhr|baje|ish)$/i;
/** What begins or leaves at an hour. */
const TIMED = new Even(/^(?:bus|train|flight|gaa?di|gari|ferry|metro|tram|start|starts|shift|class|show|film|movie|match|meeting|appointment|doctor|dentist|bed|wake|alarm|zug|bahn|autobus|treno|trem|ônibus|colectivo|tåg|buss|trein|otobüs|tren|pociąg|kereta|basi|поезд|автобус|बस|ट्रेन|गाड़ी)$/iu);
const YEAR = /^(?:(?:1[89]\d|20[0-4])\d(?:'?s|er)?|20[0-4]\d[-/–](?:20)?[0-4]\d)$/, 
  YEARLY = new Even(/^(?:in|since|from|until|till|by|before|after|year|the|summer|winter|spring|autumn|im|jahr|seit|ab|bis|vor|nach|en|desde|hasta|año|del|depuis|avant|après|année|em|de|ano|nel|dal|dell|anno|sedan|år|under|sinds|sejak|tahun|mwaka|roku?|od|do|saal|san|sal|с|в|год\p{L}*|سنة|عام|في|q[1-4])$/iu), DAYLY = /^(?:on|due|date|am|vom|zum|bis|le|du|au|el|al|dia|día|il|dal|den|d|på|op|dnia|до|с|на)$/iu;

interface Bit { at: number; to: number; text: string; plain: string; digits: number; words?: Set<string>; pure: boolean }
export interface Odd { at: number; to: number; digits: number; how: 'digits' | 'parts' | 'words' | 'mixed' }

/** Where the first of these stands that begins here or later. They are in their order, so half of what is left is ruled out at each step. */
export const firstFrom = (all: { at: number }[], at: number): number => { let a = 0, b = all.length; while (a < b) { const m = (a + b) >> 1; if (all[m].at < at) a = m + 1; else b = m; } return a; };
/** Numbers in `text` that are not known to be ordinary. Digits of every script must have been made plain, and stand-ins blanked out, place for place.
 *  `of`: a code, a card or a login is spoken of, or a paper. Then what looks like a price, a year or a small count is not believed without its sign, its month or its unit. */
const NEAR_DAY = new Even(/^(?:tomorrow|tmrw|tonight|today|kal|aaj|parso|mañana|hoy|amanhã|hoje|demain|aujourd['’]hui|morgen|heute|domani|oggi|besok|kesho|leo|imorgon|i\s?morgen|yarın|bugün|jutro|dziś|завтра|сегодня|कल|आज|repu|naalaikku|naale)$/iu);
export function odd(text: string, of: 'code' | 'paper' | '' = ''): Odd[] {
  needWhole(text);
  text = text.replace(/(?<!\p{L})um(?= \d{1,2}(?:[:.]\d\d)? ?uhr(?!\p{L}))/giu, 'at');      // "um 17 Uhr" is five in the afternoon, and not "one, seventeen" in Portuguese
  // Each line by itself, as the last gate reads them: a sign on the next line says nothing about this one.
  if (text.includes('\n')) { let at = 0; return text.split('\n').flatMap((line) => { const found = odd(line, of).map((o) => ({ ...o, at: o.at + at, to: o.to + at })); at += line.length + 1; return found; }); }
  const strict = of !== '';
  const all: Bit[] = [...text.matchAll(/[^\s\uE002]+/gu)].flatMap((m) => split(m[0], m.index)), out: Odd[] = [], put = (a: number, b: number, how: Odd['how']) => { const s = all.slice(a, b); if (s.length) out.push({ at: s[0].at, to: s.at(-1)!.to, digits: s.reduce((n, x) => n + x.digits, 0), how }); };
  const near = (i: number, re: RegExp) => Boolean(all[i] && re.test(all[i].plain)), known = new Array<boolean>(all.length).fill(false);
  /** Money in front of a number. "RuPay" stands there as the card; behind a number, "500 rupay", it is money. */
  const paidIn = (i: number) => near(i, CURRENCY) && !/^rupay$/i.test(all[i].plain);
  const small: number[] = [];
  for (let i = 0; i < all.length;) {
    const b = all[i]; if (!b.digits) { i++; continue; }
    // A run: figures side by side, or number words of one language, or both.
    let j = i, langs = b.words; const words = (x: Bit) => Boolean(x.words);
    if (b.pure || b.words) while (j + 1 < all.length) {
      const n = all[j + 1], gap = text.slice(all[j].to, n.at); if (!/^[\s,.\-–—/·_]*$/.test(gap) || /[.,]\s*\n/.test(gap)) break;
      if (n.pure) { if (/,|\. /.test(gap) && !strict && +n.plain < 32) break; j++; continue; }
      if (!n.words) { const after = all[j + 2]; if (after && langs && after.words && /^(?:y|e|et|und|i|og|och|en|and)$/i.test(n.plain) && meet(langs, after.words)) { j++; continue; } break; }
      if (!langs && ALSO.has(flat(n.plain))) break;                                                       // "14 to 18 March"
      const both = langs ? meet(langs, n.words) : n.words; if (!both) break; langs = both; j++;
    }
    // "Bent to 95": in Norwegian that is a two. A short word at either end counts only among other number words.
    if (all.slice(i, j + 1).filter(words).length < 3) { while (j > i && ALSO.has(flat(all[j].plain))) j--; if (j > i && ALSO.has(flat(b.plain))) { i++; continue; } }
    const run = all.slice(i, j + 1).filter((x) => x.digits), spoken = run.filter(words).length, total = sum(run), next = all[j + 1], prev = all[i - 1];
    const scale = (x?: Bit) => Boolean(x && SCALE.has(flat(x.plain)));
    if (run.length === 1) {
      if (b.words) { if (!ONE.has(flat(b.plain)) && !ALSO.has(flat(b.plain)) && !scale(next) && !scale(prev) && !near(i + 1, UNIT) && !near(i + 1, CURRENCY)) small.push(i); }
      else if (ordinary(b, i)) known[i] = true; else if (b.digits < 3 && b.pure) { if (strict && !near(i + 1, UNIT) && !near(i + 1, MONTH) && !near(i - 1, MONTH) && !near(i + 1, HOURS) && !near(i - 1, CLOCKED)) small.push(i); } else put(i, i + 1, b.pure ? 'digits' : 'mixed');
    } else if (spoken === 0 ? !group(i, j) : !(scale(next) || scale(prev) || near(j + 1, CURRENCY)) && !(!strict && year(run) && near(i - 1, YEARLY)) && !(run.length === 2 && near(i - 1, CLOCKED) && HALF.test(flat(run[1].plain))) && total > 1) {
      if (run.length < 4 && !(strict && run.length === 3 && !run.every((x) => /^(?:no|na)$/i.test(x.plain))) && run.every((x) => /^(?:no|na|do|to|so|he)$/i.test(x.plain))) { i = j + 1; continue; }                                        // "No no no"
      if (total > 2 && (strict || spoken > 2 || total > 3 || run.length > spoken)) put(i, j + 1, spoken ? 'words' : 'parts'); else if (strict) for (let x = i; x <= j; x++) if (all[x].digits) small.push(x);                     // "four seven, then nine one"
    }
    i = j + 1;
  }
  // "It starts with 48 and ends in 21": told in pieces. One piece alone, such as "3 times", is a count.
  if (strict && small.reduce((n, i) => n + all[i].digits, 0) + (out.length ? 3 : 0) > 2) for (const i of small) put(i, i + 1, all[i].words ? 'words' : 'parts');
  // Digits in the words of any other language. What was found already keeps its own edges, and grows when the row is longer.
  // Both lists are in their order, so each is walked once.
  const found = out.sort((a, b) => a.at - b.at), done: Odd[] = []; let f = 0;
  for (const r of rows(text).sort((a, b) => a.at - b.at)) {
    while (f < found.length && found[f].to <= r.at) done.push(found[f++]); let g = f; while (g < found.length && found[g].at < r.to) g++; const over = found.slice(f, g);
    if ((over.length === 1 && over[0].at <= r.at && over[0].to >= r.to) || (!over.length && counts(r))) continue;
    const whole: Odd = { at: Math.min(r.at, over[0]?.at ?? r.at), to: Math.max(r.to, over.at(-1)?.to ?? r.to), digits: r.digits, how: 'words' };
    if (g > f) { f = g - 1; found[f] = whole; } else done.push(whole);
  }
  while (f < found.length) done.push(found[f++]);
  return done;

  /** "Two hundred and fifty rupees": the row goes on into a quantity. */
  function counts(r: Row): boolean { const i = firstFrom(all, r.to), before = firstFrom(all, r.at) - 1; if (!strict && near(before, YEARLY) && /^(?:twenty|vingt) (?:twenty|thirty|vingt)/i.test(text.slice(r.at, r.to))) return true; return near(i, CURRENCY) || near(i, UNIT) || paidIn(before) || Boolean(all[i] && SCALE.has(flat(all[i].plain))); }
  function ordinary(b: Bit, i: number): boolean {
    const s = b.plain, money = WITH_SIGN.test(s) || near(i + 1, CURRENCY) || paidIn(i - 1) || (all[i + 1] && !LONG.test(s) && SCALE.has(flat(all[i + 1].plain)));
    if (money && /^[^\p{L}\d]*(?:\p{L}{1,3}\.?)?[^\p{L}\d]?[\d.,'’]+[^\d]{0,5}$/u.test(s)) return true;
    if (near(i + 1, UNIT) && /^[\d.,/-]+$/.test(s)) return true;
    if (near(i + 1, COUNTER) && /^[\d.,:]+$/.test(s) && text.slice(b.to, all[i + 1].at) === '') return true;
    // "8.30 ki bus", "the 5.10 start"
    if (!strict && CLOCK.test(s) && ([-3, -2, -1, 1, 2, 3].some((n) => near(i + n, TIMED)) || [1, 2, 3, 4].some((n) => near(i - n, WEEKDAY) || near(i - n, MONTH) || near(i - n, /^\d{1,2}(?:st|nd|rd|th)$/)))) return true;
    // "Bus 5.40 pe school gate se": the gate is where it leaves from.
    if (of === 'code' && CLOCK.test(s) && near(i - 1, TIMED)) return true;
    // "6.15 tomorrow, not 8": beside a day of these few, or put in the place of another hour, it is an hour.
    if (!strict && /^(?:[01]?\d|2[0-3])[.][0-5]\d$/.test(s) && (near(i + 1, NEAR_DAY) || near(i - 1, NEAR_DAY) || (near(i + 1, /^(?:not|nahi\p{L}?|no|não|nicht|pas|non|statt|instead)$/iu) && near(i + 2, /^\d{1,2}(?:[.:]\d\d)?$/)))) return true;
    // "His locker opens with 31-08-22"
    if (of === 'code' && DATED.test(s) && s.length > 5 && near(i - 1, WITH)) return false;
    const d = DATED.exec(s); if (d && d[2] === '.' && !/\..*\./.test(s) && !near(i - 1, WEEKDAY) && !near(i - 1, DAYLY) && !near(i + 1, /^of$/)) { if (!(CLOCK.test(s) && (near(i - 1, CLOCKED) || near(i + 1, HOURS)))) return near(i - 1, MEASURED) || near(i - 2, MEASURED); return true; }
    if ((d && day(d[1], d[3]) && !(strict && !d[0].slice(d[1].length + 1).includes(d[2]) && !near(i - 1, MONTH) && !(near(i + 1, /^of$/) && near(i + 2, YEAR)))) || ISO.test(s) || HOUR.test(s)) return true;
    if (CLOCK.test(s) && (/[:h]/.test(s) || near(i + 1, HOURS) || near(i - 1, WEEKDAY) || near(i - 1, CLOCKED))) return true;
    // "Pickup code QT7 44K": two of them side by side are one code.
    const coded = (x?: Bit) => Boolean(x && !x.pure && x.digits && /^(?=.*\p{L})[\p{Lu}\d]{2,5}$/u.test(x.plain)); if (of === 'code' && coded(b) && (coded(all[i - 1]) || coded(all[i + 1]))) return false;
    // "Q4", "14vi", "b12", "3x", "+2": two digits at most, and a letter or two.
    if (b.digits < 3 && !b.pure && !(strict && /^\d+[-./]\d+$/.test(s)) && /^[+~±-]?(?:\p{L}{0,4}-?\d{1,2}|\d{1,2}[-'’]?\p{L}{0,4}|\p{L}{1,10}-?\d\p{L}?|(?:covid|iphone|ipad|galaxy|pixel|redmi|windows|vitamin)-?\d{1,2}|\d{1,2}[%°+.ºª]?|\d{1,2}x\d)$/iu.test(s)) return true;
    if (strict) return YEAR.test(s) && (near(i - 1, MONTH) || near(i - 1, /^of$/) || near(i + 1, /^month$/));          // the last two are our own way of writing a date
    if (YEAR.test(s)) return near(i - 1, YEARLY) || near(i - 1, MONTH) || near(i - 1, /^of$/) || near(i + 1, /^(?:month|yılı\p{L}*|saal|год\p{L}*|tahun|rok\p{L}*)$/u) || (/,\s*$/.test(text.slice(Math.max(0, b.at - 6), b.at)) && near(i - 1, /^\d{1,2}$/) && near(i - 2, MONTH));
    const measured = [1, 2, 3, 4].some((n) => near(i - n, MEASURED)), pair = /^(\d{1,3})([-–/])(\d{1,3})$/.exec(s);
    if (pair) return b.digits < 3 || (measured && pair[2] === '/') || (+pair[1] < 32 && +pair[3] < 32 && near(i + 1, MONTH));
    return measured && /^\d{2,3}(?:[.,]\d)?$|^\d{1,3}[.,]\d{1,2}$/.test(s) && all.slice(Math.max(0, i - 4), i).every((x) => !/^\d{3,}$/.test(x.plain));
  }
  /** Figures side by side that make one ordinary thing: "7 240 kr", "kl 19 30", "14 15 jan", "2 3 din". */
  function group(i: number, j: number): boolean {
    const s = all.slice(i, j + 1).map((x) => x.plain), last = j + 1;
    if (/^\d{1,3}(?: \d{3})+$/.test(s.join(' ')) && (near(last, CURRENCY) || paidIn(i - 1) || near(last, UNIT))) return true;
    if (s.length === 2 && CLOCK.test(s.join(':')) && (of === 'paper' || near(i - 1, CLOCKED) || near(i - 1, WEEKDAY) || near(last, HOURS))) return true;
    if (s.length === 3 && day(s[0], s[1]) && /^20[2-4]\d$/.test(s[2])) return true;
    if (s.every((x) => x.length < 3 && +x < 32) && near(last, MONTH) && !strict) return true;
    return !strict && sum(all.slice(i, j + 1)) < 3;
  }
}
const sum = (b: Bit[]) => b.reduce((n, x) => n + x.digits, 0);
const meet = (a: Set<string>, b: Set<string>) => { const s = new Set([...a].filter((x) => b.has(x))); return s.size ? s : null; };
/** "At ten thirty" */
const HALF = /^(?:thirty|fifteen|forty|forty-five|treinta|quince|trinta|quinze|trente|dreissig|funfzehn|trenta|quindici|dertig|vijftien|trettio|femton|tretti|otuz|trzydziesci|tees)$/;
/** "Twenty twenty six" */
const year = (r: Bit[]) => /^(?:twenty|vingt)$/i.test(r[0].plain) && r.length < 4 && /^(?:twenty|thirty|vingt)$/i.test(r[1].plain);
/** One stretch without a space, cut into what is read together. "40-72" stays whole, "quarante-deux" is two words, and "{F1}" is ours. */
function split(raw: string, at: number): Bit[] {
  if (/^\p{P}*\{[A-Z]+\d+[a-z]?\}\p{P}*$/u.test(raw)) return [];
  const lead = /^[\p{Ps}\p{Pi}"'“”‘’*•:;,.!?<>=~|-]*/u.exec(raw)![0].length, tail = /[\p{Pe}\p{Pf}"'“”‘’*•:;,.!?<>=~|…।؟،-]*$/u.exec(raw.slice(lead))![0].length, s = raw.slice(lead, raw.length - tail), from = at + lead;
  if (!s) return []; if (/\{[A-Z]+\d+[a-z]?\}/.test(s)) return s.split(/(\{[A-Z]+\d+[a-z]?\})/).flatMap((p, i, a) => (i % 2 || !p ? [] : split(p, from + a.slice(0, i).join('').length)));
  // "朝9時、12人": no space stands between a figure and the word beside it, so the cut is made here, and the word that counts it is one of its own.
  if (/\d/.test(s) && UNSPACED.test(s)) { const bits: Bit[] = []; for (const m of s.matchAll(/[^\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]+|[^\d]+/gu)) { const c = COUNTER.exec(m[0])?.[0].length ?? 0; if (c && c < m[0].length) bits.push(...split(m[0].slice(0, c), from + m.index), ...split(m[0].slice(c), from + m.index + c)); else if (m[0] !== s) bits.push(...split(m[0], from + m.index)); } if (bits.length) return bits; }
  if (/\d/.test(s)) {
    // "pin:4821", "lunch,340", "code=4821": the word and the number are two things. "Wattle!77" is one.
    const cut = /^(\p{L}[\p{L}'’]*)([:=,/.]+)([^\d\n\r\u2028\u2029]*\d.*)$/u.exec(s); if (cut) return [...split(cut[1], from), ...split(cut[3], from + cut[1].length + cut[2].length)];
    const n = s.replace(/\D/g, '').length; return [{ at: from, to: from + s.length, text: s, plain: s, digits: n, pure: /^\d+$/.test(s) }];
  }
  const part = [...s.matchAll(/[\p{L}\p{M}'’]+|[^\p{L}\p{M}'’]+/gu)], bits = part.filter((m) => /\p{L}/u.test(m[0])).map((m): Bit => { const w = counted(m[0]); return { at: from + m.index, to: from + m.index + m[0].length, text: m[0], plain: m[0], digits: w ? (w.two ? 2 : 1) : 0, pure: false, ...(w ? { words: w.langs } : {}) }; });
  return bits.length ? bits : [{ at: from, to: from + s.length, text: s, plain: s, digits: 0, pure: false }];
}
function counted(word: string): { langs: Set<string>; two: boolean } | undefined {
  needWhole(word);
  const k = flat(word), w = WORDS().get(k) ?? WORDS().get(flat(latin(word))) ?? SQUEEZED().get(squeeze(k)) ?? (/^[a-z]/i.test(word) ? TYPED().get(hand(word)) : undefined); if (w) return { langs: w.langs, two: w.two.size === w.langs.size };
  const joined = Object.entries(JOINED).filter(([, re]) => re.test(k)).map(([l]) => l); return joined.length ? { langs: new Set(joined), two: true } : undefined;
}

// ---- What such a number may belong to

const any = (s: string) => sought(() => `(?<![\\p{L}\\p{M}\\p{N}])(?:${s.trim().split(/\s*\n\s*|\s*\|\s*/).join('|')})(?![\\p{L}\\p{M}])`, 'giu', Even);
/** A password or a code, by its name. */
const NAMED = any(`pass ?words? | pass ?codes? | pass ?phrase | pwd | passwd | pswd | psw | pw | otp | cvv2? | cvc2? | csc | [mtie]?-?pins? | (?:wi-?fi|wlan|network|router|wpa2?|security) key | pin[- ]?(?:koden?|kod\\p{L}{0,4}|kode\\p{L}{0,2}|code|nummer|number) | pin['’]?(?:im|i|ini|em|u|en) | codes? | code'?s | keycode | digicode | combo | combination | keypad
  contrase[ñn]as? | clave | c[oó]digos? | combinaci[oó]n | senhas? | combina[cç][aã]o | palavra[- ]passe | mots? de passe | mdp | combinaison | passwort\\p{L}{0,3} | kennwort | geheimzahl | geheimnummer | \\p{L}{0,14}codes? | kombination\\p{L}{0,2} | codic[ei] | combinazione | parola d'ordine | parole? | wachtwoord\\p{L}{0,2} | \\p{L}{0,14}kod | \\p{L}{0,14}koden | kod\\p{L}{0,5} | \\p{L}{0,14}kode\\p{L}{0,3} | l[oö]sen | l[oö]senord\\p{L}{0,3} | passord\\p{L}{0,3} | adgangskode\\p{L}{0,2} | salasana\\p{L}{0,3} | koodi\\p{L}{0,3} | \\p{L}{2,10}koodi | tunnusluku\\p{L}{0,3}
  [sş]ifre\\p{L}{0,6} | has[lł][oaeu]m? | szyfr\\p{L}{0,3} | kata ?sandi\\p{L}{0,3} | sandi | nenosiri | nywila | msimbo | namba ya siri | heslo | jelsz[oó]\\p{L}{0,2} | κωδικ\\p{L}+ | סיסמה | קוד | парол\\p{L}+ | пин\\p{L}{0,3} | п[iі]н\\p{L}{0,4} | п[iі]н-?код\\p{L}{0,3} | пин-?код\\p{L}{0,2} | код\\p{L}{0,3} | كلمة (?:السر|المرور|سر|مرور)\\p{L}* | باسورد | الرقم السري | رقمي السري | رمز\\p{L}* | الرمز | كود | الكود | पासवर्ड | पिन | कोड | ओटीपी | सीवीवी | कूट | kadavu ?chol | ragasiya\\p{L}* | rahasya\\p{L}* | கடவுச்சொல் | ரகசிய\\p{L}* | (?<!(?:உணவு|சாப்பாட்டு|சாப்பாடு|டிபனு|டிஃபனு|அத)(?:க்கு|ற்கு|ன்)(?:ப்)? ?)பின் | ಪಾಸ್‌?ವರ್ಡ್ | ಪಿನ್ | கோடு | ఓటీపీ | పిన్ | పాస్‌?వర్డ్ | পিন | ওটিপি | পাসওয়ার্ড | পাসওয়ার্ড | gupt \\p{L}+ | khufia \\p{L}+
  secret (?:number|code|digits) | n[uú]mero secreto | num[eé]ro secret | numero segreto | n[uú]mero secreto | geheime? \\p{L}+ | hemlig\\p{L}* | nomor rahasia | gizli \\p{L}+`);
/** The same in the other languages of src/digits.ts. Those that put no space between words may have it anywhere. */
const NAMED_ABROAD = any(`cyfrinair\\p{L}{0,3} | chyfrinair | cod (?:y|yr|pin|drws|ar) | pasfhocal\\p{L}{0,3} | c[oó]d (?:pin|an|a) | facal[- ]faire | m[aậ]t kh[aẩ]u | m[aã] (?:pin|x[aá]c|s[oố]|otp) | pasahitz\\p{L}{0,3} | kodea | contrasinal | contrasenya | senhal | modpas | ger-?tremen | parol[aăeou]\\p{L}{0,4} | kodi | kodin | geslo | gesla | koda | salas[oõ]na | parool\\p{L}{0,3} | kood\\p{L}{0,2} | slapta[zž]od\\p{L}{1,4} | fjal[eë]kalim\\p{L}{0,3} | kodi[cċ]i | lykilor[dð]\\p{L}{0,3} | loynior[dð] | passwuert | wagwoord | lozink\\p{L}{1,2} | лозинк\\p{L}{1,2} | шифр\\p{L}{1,2} | парола\\p{L}{0,2} | рамз\\p{L}{0,2} | құпия\\p{L}* | сырс[оө]з | нууц (?:үг|код|дугаар)\\p{L}* | [sş][iî]fre\\p{L}{0,3} | [sş]ifr[eə]\\p{L}{0,3}
  رمز\\p{L}* | گذرواژه | پاس ?ورڈ | پاسورڈ | پن | خفیہ \\p{L}+ | پټ ?نوم | پاس ورڊ | סיסמא | סיסמת\\p{L}* | הסיסמה | הקוד | 'קוד | գաղտնաբառ\\p{L}* | կոդ\\p{L}* | პაროლ\\p{L}* | კოდ\\p{L}* | የይለፍ ቃል\\p{L}* | ሚስጥር\\p{L}* | መሕለፊ\\p{L}* | furaha sirta | lambar\\p{L}* sir\\p{L}* | kalmar sir\\p{L}{0,2} | okwuntughe | i?phasiwedi | ijambo ry\\p{L}+ | teny ?miafina | tenimiafina | kata laluan | [oọ]r[oọ] a[sṣ][ií]n[aà]
  ਪਾਸਵਰਡ | ਪਿੰਨ | ਪਿਨ | પાસવર્ડ | પિન | ପାସୱାର୍ଡ | ପିନ୍? | গোপন\\p{M}* | গোপন | গুপ্ত | गोप्य | मुराद | පාස්වර්ඩ්? | මුරපද[\\p{L}\\p{M}]* | රහස්[\\p{L}\\p{M}]* | పాస్‌?వర్డ్ | పిన్ | రహస్య[\\p{L}\\p{M}]* | പാസ്‌?വേ[\\p{L}\\p{M}]* | പിൻ | രഹസ്യ[\\p{L}\\p{M}]* | ರಹಸ್ಯ[\\p{L}\\p{M}]*`);
const NAMED_UNSPACED = /暗証|パスワード|パスコード|(?:認証|確認|セキュリティ)コード|ワンタイム|合言葉|密[码碼]|验证码|驗證碼|认证码|口令|비밀번호|비번|인증번호|암호|패스워드|핀번호|รหัส|พาสเวิร์ด|ລະຫັດ|លេខសម្ងាត់|ពាក្យសម្ងាត់|စကားဝှက်|ပင်နံပါတ်|ピン(?:コード|番号)|(?<=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}])(?:atm)?(?:pin|otp|cvv|password)(?![a-z])|(?<![a-z])(?:atm)?(?:pin|otp|cvv|password)(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}])/iu;
/** Where a word for a password, a PIN or a code stands, in any of these languages. */
export const secretWords = (text: string): { at: number; to: number }[] => { const t = barren(text); return !named(t) ? [] : [...NAMED.all(t), ...NAMED_ABROAD.all(t), ...t.matchAll(new RegExp(NAMED_UNSPACED.source, 'giu'))].map((m) => ({ at: m.index, to: m.index + m[0].length })); };
/** What has a lock or a code, in the scripts the list above knows little of. */
const HOLDER_ABROAD = any(`כספת | הכספת | מנעול | המנעול | דלת | הדלת | שער | השער | אזעקה | לוקר | خزنة | الخزنة | قفل | القفل | باب | الباب | گاوصندوق | در | تجوری | تالا | سейф\\p{L}{0,2} | сейф\\p{L}{0,2} | замк\\p{L}{0,2} | замок | двер\\p{L}{0,3} | шкафчик\\p{L}{0,2} | домофон\\p{L}{0,2} | χρηματοκιβώτιο | κλειδαριά\\p{L}? | πόρτα\\p{L}? | तिजोरी | ताला | ताले | दरवाज़े | दरवाजे | दरवाज़ा | अलमारी | लॉकर | তালা | তালার | আলমারি | লকার | દરવાજો | તિજોરી | તાળું | તાળાનો | લોકર | ਤਿਜੋਰੀ | ਤਾਲਾ | ਤਾਲੇ | ਦਰਵਾਜ਼ਾ | ਲਾਕਰ | ତାଲା | ଆଲମାରି | ଲକର | ତିଜୋରୀ | తాళం | లాకర్ | తిజోరీ | తలుపు | பூட்டு | லாக்கர் | பெட்டகம் | கதவு | ತಿಜೋರಿ | ಬೀಗ | ಲಾಕರ್ | ಬಾಗಿಲು | പൂട്ട് | ലോക്കർ | വാതിൽ | අගුල | ලොකර්`);
/** Where a card, a door or something else that has a code stands. */
export const holderWords = (text: string): { at: number; to: number }[] => { const t = barren(text); return [...HOLDER.all(t), ...HOLDER_ABROAD.all(t)].map((m) => ({ at: m.index, to: m.index + m[0].length })); };
/** A code that works once is seldom called one: a bank or a message brought it, and it is needed for a moment, to confirm something. Three words of that kind and a number are enough. */
const SENDER = any(`(?:e-?|m-?|my ?)?bank\\p{L}{0,5} | banc[oau]\\p{L}{0,2} | banque | banch[ei] | banka\\p{L}{0,4} | benki | pank\\p{L}{0,3} | b[aá]nk\\p{L}{0,3} | банк\\p{L}{0,3} | банка\\p{L}{0,2} | τράπεζα\\p{L}{0,2} | trapeza | בנק | הבנק | \\p{L}?بنك | بانک | بینک | बैंक | ব্যাংক | ব্যাঙ্ক | வங்கி | బ్యాంక్\\p{M}* | ಬ್ಯಾಂಕ್ | ബാങ്ക് | બેંક | ਬੈਂਕ | ng[aâ]n h[aà]ng | bangko | sms\\p{L}{0,3} | смс\\p{L}{0,3} | text(?: message)? | texted | app | paypal | visa`), SENDER_UNSPACED = /銀行|银行|은행|ธนาคาร|ທະນາຄານ|ធនាគារ|ဘဏ်|ショートメール|短信|문자/u;
const SENT = any(`sent | sends | texted | gave me | came | arrived | got | (?:ha |han |me ha )?mandat[oaie] | arrivat[oa] | inviat[oa] | enviad[oa] | (?:me )?envi[oó]u? | mandou | lleg[oó] | chegou | mand[oó] | envoy[eé]e? | re[cç]u | geschickt | gesendet | gekommen | schickt\\p{L}? | gestuurd | stuurde | skickade | skickat | sendte | sendt | sendi | l[aä]hetti | przys[lł]a[lł]\\p{L}{0,2} | wys[lł]a[lł]\\p{L}{0,2} | poslal\\p{L}{0,2} | k[uü]ld\\p{L}{1,5} | trimis | g[oö]nderdi\\p{L}* | geldi | yollad[ıi] | dikirim\\p{L}* | kirim | mengirim | hantar | imetuma | wametuma | bheja\\p{L}? | bheji | aaya | aya | aayi | anuppi\\p{L}* | vandhu\\p{L}* | pathiyeche | pampi\\p{L}* | прислал\\p{L}{0,2} | пришл\\p{L}{1,2} | надісла\\p{L}{1,3} | прийшо\\p{L}{1,3} | изпрати | έστειλ\\p{L}+ | ήρθε | שלח\\p{L}{0,2} | הגיע | بعت\\p{L}* | أرسل\\p{L}* | ارسل\\p{L}* | وصل\\p{L}* | فرستاد\\p{L}* | بھیجا | भेजा | भेजी | आया | পাঠিয়েছে | அனுப்பி[\\p{L}\\p{M}]* | g[uử]i | nagpadala | pinadala`), SENT_UNSPACED = /送って|届い|届き|来た|きた|送られ|发来|发了|發來|發了|收到|보냈|보내|왔|ส่ง|ສົ່ງ|ផ្ញើ|ပို့/u;
const FOR_NOW = any(`(?:for )?(?:a|one|1|two|2) (?:moment|sec\\p{L}*|min\\p{L}*|tick) | confirm\\p{L}* | verif\\p{L}* | log ?(?:in|on) | un (?:attimo|momento|secondo|minuto|segundo|instante?) | um (?:momento|minuto|segundo|instante) | un[e]? (?:instant|moment|minute|seconde) | conferm\\p{L}* | kurz | einen moment | best[aä]tig\\p{L}* | [eé]\\p{L}{0,2}n moment\\p{L}* | bevestig\\p{L}* | bekr[aä]ft\\p{L}* | bekr[aæ]ft\\p{L}* | [oø]jeblik\\p{L}* | [oö]gonblick | vahvist\\p{L}* | hetk\\p{L}* | chwil\\p{L}* | potwierd\\p{L}* | chv[ií]l\\p{L}* | potvrd\\p{L}* | potvrz\\p{L}* | pillanat\\p{L}* | meger[oő]s\\p{L}* | bir (?:dakika|saniye)\\p{L}* | onay\\p{L}* | sebentar | konfirmasi | thibitisha\\p{L}* | dakika moja | ek (?:minute|min|second) | abhi ke liye | confirm karna | подтвер\\p{L}* | минут\\p{L}* | підтвер\\p{L}* | хвилин\\p{L}* | επιβεβ\\p{L}* | λίγο | רגע | לאשר | لحظة | دقيقة | [أا]?[أا]كد | تأكيد | تایید | تأیید | تصدیق | लिए | एक मिनट | पुष्टि | saglit | sandali | x[aá]c nh[aậ]n | transfer | bonifico | [uü]berweisung | virement | transferencia | transfer[eê]ncia`), FOR_NOW_UNSPACED = /ちょっと|少し|一瞬|確認|認証|振込|一会|一下|确认|確認|验证|잠깐|확인|인증|สักครู่|ยืนยัน/u;
const either = (a: Sought, b: Sought, t: string): boolean => { a.lastIndex = 0; return a.test(t) || b.test(t); };
/** The number that a bank or a message sent, for one use. */
export function once(text: string): Odd[] {
  if (!either(SENDER, SENDER_UNSPACED, text) || !either(SENT, SENT_UNSPACED, text) || !either(FOR_NOW, FOR_NOW_UNSPACED, text)) return [];
  return odd(text).filter((o) => o.digits > 3 && o.digits < 9 && !/^\d{1,3}(?:[.,]\d{3})+$|0000?$/.test(text.slice(o.at, o.to)));
}
/** A card, a door, a login: what has a code. */
const HOLDER = any(`cards? | rupay(?=\\s*\\d) | debit | atm | cash ?(?:machine|point) | cashpoint | (?:bank|kredit|betal|debit)?kort\\p{L}{0,3} | (?:ec-?|kredit|bank|giro)?karten? | kart[aęeyąu]?\\p{L}{0,3} | bankomat\\p{L}{0,3} | geldautomat\\p{L}{0,2} | geldautomaat | pinpas\\p{L}{0,3} | bankpas\\p{L}{0,3} | tarjetas? | cajero | cartes? bleues? | cartes? (?:bancaires?|de cr[eé]dit) | carte | distributeur | cart[aã]o | cart[oõ]es | multibanco | caixa eletr[oô]nico | carta | bancomat
  log ?-?ins?\\p{L}{0,3} | log ?on | user ?(?:name|id) | sign ?-?in | anmeldung | zugang\\p{L}{0,3} | connexion | identifiant\\p{L}? | inlogg\\p{L}* | giri[sş]\\p{L}* | logowani\\p{L}* | netbanking | wi-?fi\\p{L}{0,2} | wlan | router | hotspot | unlock\\p{L}* | d[eé]verrouill\\p{L}* | entsperr\\p{L}* | desbloque\\p{L}* | sblocc\\p{L}* | ontgrendel\\p{L}* | odblok\\p{L}* | bankamati\\p{L}* | interfon\\p{L}* | videocitofono | citofono | riaszt\\p{L}* | telefoon\\p{L}* lock
  lockers? | door | gate | safe | vault | alarm\\p{L}{0,8} | locks? | padlock | keysafe | key ?box | buzzer | garage | entry | front ?door | shed | suitcase | d[oö]rr\\p{L}{0,4} | dør\\p{L}{0,3} | porten? | portkod\\p{L}{0,2} | (?:hem)?larm\\p{L}{0,3} | sk[aå]p\\p{L}{0,3} | \\p{L}{0,14}lås\\p{L}{0,3} | \\p{L}{0,14}slot | \\p{L}{2,14}schl[oö]ss\\p{L}{0,3} | (?:first|last|second|other) (?:half|two|three|four|digits?) | f[oö]rsta halvan | andra halvan | erste h[aä]lfte | zweite h[aä]lfte | (?:primera|segunda|primeira|prima|seconda|premi[eè]re|deuxi[eè]me) (?:mitad|metade|met[aà]|moiti[eé]) | ilk iki\\p{L}{0,4} | son iki\\p{L}{0,4} | pehle do | aakhri do | (?:haus)?tür\\p{L}{0,3} | tresor | safe | schlie[sß]fach | \\p{L}{0,12}schloss\\p{L}{0,2} | dankort\\p{L}{0,2} | minibank\\p{L}{0,2} | porte | portail | coffre | alarme | cadenas | immeuble | interphone | puerta | alarma | portal | caja fuerte | candado | taquilla | porta | port[aã]o | cofre | cadeado | portone | cancello | cassaforte | allarme | lucchetto | armadietto | (?:voor)?deur\\p{L}{0,2} | kluis\\p{L}{0,3} | fietsslot | slot | kap[iı]\\p{L}{0,6} | kasa\\p{L}{0,4} | kilit\\p{L}{0,4} | dolap\\p{L}{0,4} | drzwi | domofon\\p{L}{0,3} | sejf\\p{L}{0,2} | k[lł][oó]dk\\p{L}{0,2} | szafk\\p{L}{0,2} | furtk\\p{L}{0,2} | pintu | brankas | gembok | loker | mlango\\p{L}{0,2} | kufuli | kadi | darwaz\\p{L}{0,2} | taal[ae]\\p{L}? | tijori | almirah | almari | kadhavu | kathavu | bagilu | poottu | beega | ovi | oveen | h[aä]lyt\\p{L}* | kaap\\p{L}{0,3} | двер\\p{L}{0,3} | домофон\\p{L}{0,3} | сейф\\p{L}{0,3} | карт\\p{L}{0,3} | банкомат\\p{L}{0,3} | замо?к\\p{L}{0,3} | подъезд\\p{L}{0,3} | сигнализац\\p{L}{0,3} | باب | الباب | بطاقة\\p{L}* | بطاقتي | البطاقة | الخزنة | الصراف | القفل | الإنذار | كارد | कार्ड | एटीएम | दरवाज़?\\p{L}* | दरवाज\\p{M}* | ताल\\p{M}* | तिजोरी[\\p{L}\\p{M}]* | लॉकर[\\p{L}\\p{M}]* | लॉक | লকার | তালা[\\p{L}\\p{M}]* | আলমারি[\\p{L}\\p{M}]* | కార్డు? | లాక్ | లాకర్ | லாக்கர் | கதவு | பூட்டு | ಲಾಕರ್ | ಬಾಗಿಲು | गेट | அட்டை | ಕಾರ್ಡ್`);
/** A paper that says who somebody is, and what the state counts them by. */
const PAPER = any(`a+dh?aa?r\\p{L}{0,2} | adhar | uidai | passports?\\p{L}{0,2} | pan ?card | voter | epic | (?:driving |driver'?s )?licen[cs]e | dl | (?:national |my |his |her )?id (?:card|number|no) | nid | ssn | social(?: security)?(?: number)? | nin | dni | nie | nif | cpf | rg | curp | rfc | c[eé]dula | seguridad social | personnummer\\p{L}{0,3} | personnumret | (?:personal)?ausweis\\p{L}{0,8} | reisepass\\p{L}{0,2} | pass | steuer-?(?:id|nummer) | sozialversicherungs\\p{L}+ | bsn | burgerservice\\p{L}+ | paspoort\\p{L}{0,3} | rijbewijs\\p{L}{0,3} | codice fiscale | tessera sanitaria | carta d['’]identit[aà] | passaporto | pasaporte | passeport | paszport\\p{L}{0,3} | pasaport\\p{L}{0,4} | num[eé]ro de s[eé]cu\\p{L}* | s[eé]cu | s[eé]curit[eé] sociale | cni | carte d['’]identit[eé] | (?:tc )?kimlik\\p{L}{0,5} | tckn | pesel\\p{L}{0,2} | dow[oó]d\\p{L}{0,3} | ktp | nik | paspor | kitambulisho\\p{L}{0,3} | huduma | henkil[oö]tunnu\\p{L}* | hetu | f[oø]dselsnummer\\p{L}{0,3} | cpr\\p{L}{0,8} | паспорт\\p{L}{0,3} | снилс\\p{L}{0,2} | инн | جواز\\p{L}* | الهوية | هويتي | رقم الهوية | आधार | पासपोर्ट | வாக்காளர் | ஆதார் | ಆಧಾರ್`);
/** A code that opens nothing. */
const OPENS_NOTHING = new Even(/(?<![\p{L}\p{N}])(?:(?:zip|post(?:al)?|area|country|city|dial(?:ling)?|std|discount|promo|coupon|voucher|offer|referral|gift|dress|error|source|qr|bar|morse|colou?r|hsn|sac|ifsc|swift|branch|product|item|course|subject|exam|paper|hotel|flight|airport|booking|fault|clean|tax) ?codes?|postcodes?|barcodes?|pin ?codes?(?=[^\d]{0,24}[1-8]\d{2} ?\d{3}(?!\d))|pin ?codes?(?= (?:of|for) (?:the )?(?:area|office|house))|c[oó]digo (?:postal|promocional|de (?:barras|descuento|desconto|vestimenta))|cp|cep|code (?:postal|promo|barres?|de la route|review\p{L}*|vestimentaire)|code-?barres|codice (?:sconto|postale|cliente|a barre)|(?:rabatt|gutschein|strich|dress|qr-?|post|korting|kortings|streep|kampanj|rabat|promo)-?(?:codes?|koden?|kod\p{L}{0,3}|kode)|kod(?:u|em)? (?:rabatow\p{L}*|pocztow\p{L}*|kreskow\p{L}*|promocyjn\p{L}*)|indirim kodu\p{L}*|posta kodu\p{L}*|kode (?:pos|promo|diskon)|qr-?[kc][oó]+d\p{L}*|bus pass|hall pass|des pins|gates? [a-z] ?\d{1,2}(?!\d)|(?:gate|porte|puerta|port[aã]o|kapı|gerbang|пирон|выход) \d{1,2}(?!\d)|(?:lapel|bowling|hair|drawing|rolling|safety) pins?)(?![\p{L}\p{M}])/giu);
/** It was money, and says so. The number is hidden all the same. Only the stop is left out. */
const PAID = new Even(/(?<!\p{L})(?:paid|pay|spent|spend|bought|cost|costs|bill|bills|due|withdr[ae]w\p{L}*|limit|cashback|fees?|recharge\p{L}*|topped|refund|charged|swiped|balance|statement|emi|price|renew\p{L}*|subscription|rent|deposit\p{L}*|lunch|dinner|groceries|diya|diye|lena|naya|nayi|kharch\p{L}*|nikal\p{L}*|bhar\p{L}{0,3}|kharid\p{L}*|mila|mile|gast\p{L}{1,3}|pagu[eé]|pag\p{L}{1,4}|pay[eé]\p{L}{0,2}|cost[oóaò]|cost[eé]|co[uû]t\p{L}*|achet\p{L}*|d[eé]pens\p{L}*|retir\p{L}*|saqu\p{L}*|compr\p{L}*|bezahlt|gekauft|ausgegeben|abgehoben|kostet\p{L}*|gek?ost|rechnung|betaald|gekocht|gepind|uitgegeven|opgenomen|speso|pagato|comprato|prelevat\p{L}|betalade?|betalat|k[oö]pte|k[oö]pt|kostade|kostar|spenderade|[oö]dedim|harcad[ıi]m|[cç]ektim|ald[ıi]m|tuttu|zap[lł]aci\p{L}*|wyda[lł]\p{L}*|kupi[lł]\p{L}*|wyp[lł]aci\p{L}*|kosztowa\p{L}*|bayar|beli|belanja|tarik|nililipa|nimelipa|nilinunua|kulipa|maksoin|ostin|betalte|k[oø]bte|kostede|kostet|заплатил\p{L}*|потратил\p{L}*|купил\p{L}*|снял\p{L}*|стоил\p{L}*|دفعت|صرفت|اشتريت|سحبت|दिए|दिये|दिया|खर्च|निकाले|भरा|kattinen|kuduthen|selavu|kotte|kattide)(?!\p{L})/iu);
/** It is said to be the number of the thing, or that it must not be forgotten. */
const TOLD = new Even(/(?<!\p{L})(?:number|numbers|no|nr|num|nambar|namba|nambari|n[uú]mero|num[eé]ro|nummer|numre?t|numar\p{L}*|numer\p{L}*|nomor|номер\p{L}*|رقم\p{L}*|नंबर|नम्बर|digits?|open\p{L}*|unlock\p{L}*|press|type|enter|dial|key in|punch|tap in|remember|forget|forgot|yaad|bhool\p{L}*|bhul\p{L}*|khul\p{L}*|recuerda|olvid\p{L}*|abr\p{L}{1,3}|esque[cç]\p{L}*|lembr\p{L}*|oubli\p{L}*|souvien\p{L}*|retiens|ouvr\p{L}*|vergess\p{L}*|merk\p{L}*|[oö]ffn\p{L}*|gl[oö]m\p{L}*|kom ih[aå]g|vergeet|vergeten|onthoud\p{L}*|dimentic\p{L}*|ricord\p{L}*|apr\p{L}{1,3}|unut\p{L}*|zapomn\p{L}*|zapomin\p{L}*|pami[eę]ta\p{L}*|ingat|lupa|kumbuka|nisisahau|запомн\p{L}*|забы\p{L}*|تذكر|أنسى|انسى|تنسى|is|hai|est|c'est|es|é|è|ist|[aä]r|er|on|jest|to|adalah|ni|है)(?!\p{L})/iu);

/** A card or an account that is one's own, as far as the words go: nothing beside it but "my", the bank and the kind. "Her", "Kiran", "my wife's" or any word that is not known here may be somebody else, and then nobody counts it unasked. */
export const OWN_CARD = String.raw`(?:(?:my|the|our)\s+)?(?:(?:hdfc|icici|sbi|axis|kotak|idfc|first|indusind|yes|federal|canara|pnb|bob|rbl|hsbc|citi|citibank|amex|visa|master ?card|rupay|onecard|amazon pay|bank|credit|debit|savings?|current|salary|joint|forex|metro|travel|gift|prepaid|new|old|other|second)\s+){0,3}(?:cards?|account|a\/c)`;
const WITH_ONE = /(?<!\p{L})(?:on|with|by|via|from|using)\s+((?:[\p{L}\p{M}'’]+\s+){0,5}?(?:cards?|account|a\/c))(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])([\p{L}\p{M}]+)\s+(?:ke|ki|ka|के|की|का)\s+(?:(?:\p{L}+\s+)?(?:card|account|khate|khata)|कार्ड|खाते)\s+(?:se|से)(?![\p{L}\p{M}])/giu, ALL_OWN = new RegExp(`^${OWN_CARD}$`, 'iu');
/** Was it paid with a card or from an account that may be somebody else's? "Her card", "Kiran card", "from Amma account", "Kiran ke card se". "A birthday card" is a thing that was bought. */
export const othersCard = (text: string): boolean => [...text.matchAll(WITH_ONE)].some(([, of, whose]) => (whose ? !/^(?:mere|mera|meri|apne|apna|hamare|bank|hdfc|icici|sbi|axis|kotak|मेरे|मेरा|अपने|हमारे|बैंक)$/i.test(whose) : !ALL_OWN.test(of) && !(/^an?\s/i.test(of) && !/['’]s?\s/.test(of))));
/** "Petrol 2000 on my HDFC card": what was bought, the sum, and what it was paid with. Finnish and Polish say "is" with "on" and "to", and there they stand before the number.
 *  Every word before the figure has to be a thing that is bought, or a small word beside one. A name, a shop nobody knows, "use" or "the new one": it stops, as ever. */
const PAID_WITH = new RegExp(String.raw`^\s*(?:(?:rs\.?|₹|inr|rupees)\s?)?(?:\d{2,6}|\d{1,3}(?:,\d{2,3})+)(?:\/-|\.00)?\s+(?:on|to|with|by|via|from)\s+${OWN_CARD}(?:\s+(?:today|yesterday|this morning|just now|now))?[.! ]*$`, 'iu');
const BOUGHT = /^(?:(?:the|a|some|my|our|for|and|of|car|bike|monthly|weekly|school|movie|train|bus|flight|cinema|birthday)\s+)*(?:petrol|diesel|fuel|groceries|grocery|vegetables|veggies|sabzi|fruits?|milk|doodh|bread|eggs|breakfast|lunch|dinner|tiffin|snacks?|coffee|tea|chai|food|cake|sweets|mithai|biryani|pizza|restaurant|medicines?|haircut|salon|parking|toll|taxi|cab|auto|tickets?|shoes|clothes|shirt|dress|saree|jeans|books?|toys?|flowers|gifts?|stationery|furniture|shopping|electricity|laundry|swiggy|zomato|blinkit|zepto|bigbasket|dmart|amazon|flipkart|myntra|netflix|uber|ola|rapido|ikea)(?:\s+(?:and|for|shopping|tickets?|today|home|the|two|three|four|kids|petrol|diesel|breakfast|lunch|dinner|snacks?|coffee|tea|milk|bread|vegetables|fruits?|medicines?|books?|shoes|clothes))*,?$/iu;
const boughtWith = (text: string): boolean => { if (text.length > 160) return false; const at = /(?<![\p{L}\p{M}\p{N}])(?:(?:rs\.?|₹)\s?)?\p{Nd}/iu.exec(text); if (!at || at.index < 3) return false; const thing = text.slice(0, at.index).trim(); return thing.length < 40 && BOUGHT.test(thing) && PAID_WITH.test(text.slice(at.index)) && !LOCKS_IN(text); };
const LOCKS_IN = (text: string): boolean => { LOCKS.lastIndex = 0; return LOCKS.test(text); };
/** Does it speak of a password or a login at all? */
const LOGS_IN = /(?<![\p{L}])(?:pass|log ?-?ins?|user ?(?:name|id)|wi-?fi|wlan|identifiant|netbanking)(?![\p{L}])/iu;
/** Is a password, a PIN or a code named in it? One sentence is asked three times in a row, so the last answer is kept. */
let asked = { text: '', is: false };
const named = (t: string): boolean => { if (asked.text !== t) { NAMED.lastIndex = NAMED_ABROAD.lastIndex = 0; asked = { text: t, is: NAMED.test(t) || NAMED_ABROAD.test(t) || NAMED_UNSPACED.test(t) }; } return asked.is; };
export const NAMES = { test: (t: string): boolean => named(t) || LOGS_IN.test(t) };
const LABELLED = new Even(/(?<!\p{L})(?:complaint|reference|ref|case|ticket|claim|order|docket|request|token|queue|invoice|bill|bus|train|flight|room|platform|seat|shikayat|reclamaci[oó]n|reclamo|reklamation|beschwerde|r[eé]clamation|reclama[cç][aã]o|zimmer|chambre|habitaci[oó]n|quarto|stanza|kamer|rum|oda)(?: (?:number|no\.?|num|nr\.?|n[uú]mero|num[eé]ro|nummer|numero|ka number))?(?: (?:is|was))?[ :#]*$/iu);
/** Something with a lock, and what a secret may belong to that is not to be kept at all. */
const LOCKS = any(`lockers? | doors? | front ?door | gate | alarm\\p{L}{0,8} | safe | vault | locks? | padlock | keysafe | key ?box | garage | shed | suitcase | bike | bicycle | cycle | building | lift | tijori | taal[ae]\\p{L}? | almirah | darwaz\\p{L}{0,2} | gate | puerta | portal | alarma | caja fuerte | candado | taquilla | bici\\p{L}{0,6} | garaje | maleta | porta | port[aã]o | alarme | cofre | cadeado | arm[aá]rio | garagem | mala | porte | portail | coffre | cadenas | casier | immeuble | v[eé]lo | valise | digicode | (?:haus)?tür\\p{L}{0,3} | alarmanlage | tresor | schlie[sß]fach | \\p{L}{0,14}schl[oö]ss\\p{L}{0,2} | fahrrad\\p{L}{0,8} | koffer\\p{L}{0,8} | spind | garagen?\\p{L}{0,4} | portone | cancello | allarme | cassaforte | lucchetto | armadietto | valigia | (?:voor)?deur\\p{L}{0,2} | kluis\\p{L}{0,3} | \\p{L}{0,10}slot | fiets\\p{L}{0,5} | schuur | dörr\\p{L}{0,4} | \\p{L}{0,14}lås\\p{L}{0,3} | sk[aå]p\\p{L}{0,3} | larm\\p{L}{0,3} | cykel\\p{L}{0,8} | kap[iı]\\p{L}{0,6} | kasa\\p{L}{0,4} | kilit\\p{L}{0,4} | dolap\\p{L}{0,4} | drzwi | domofon\\p{L}{0,3} | sejf\\p{L}{0,2} | k[lł][oó]dk\\p{L}{0,2} | szafk\\p{L}{0,2} | pintu | brankas | gembok | loker | mlango\\p{L}{0,2} | kufuli | ताल\\p{M}* | तिजोरी[\\p{L}\\p{M}]* | दरवाज[\\p{L}\\p{M}]* | двер\\p{L}{0,3} | домофон\\p{L}{0,3} | сейф\\p{L}{0,3} | замо?к\\p{L}{0,3} | الباب | الخزنة | القفل | الإنذار`);
const NEVER_KEPT = any(`otp | one[- ]time | cvv2? | cvc2? | cards? | atm | bank\\p{L}{0,8} | banco | banque | banca | visa | mastercard | debit | credit | sms | tan | verif\\p{L}* | login | log ?in | account | password\\p{L}{0,2} | passwort\\p{L}{0,3} | contrase[ñn]a | senha | mot de passe | wachtwoord | phone | mobile | handy | tel[eé]fono | celular | m[oó]vil | t[eé]l[eé]phone | iphone | laptop | ipad | wi-?fi | tarjeta | cajero | cart[aã]o | carte | distributeur | karte\\p{L}{0,2} | geldautomat | carta | bancomat | kort\\p{L}{0,3} | bankkort\\p{L}{0,2} | pinpas | kart\\p{L}{0,4} | bankamatik | bankomat\\p{L}{0,2} | kartu | कार्ड | एटीएम | ओटीपी | карт\\p{L}{0,3} | банк\\p{L}{0,3} | بطاقة\\p{L}* | البنك`);
/** Where something with a lock is named. */
export const lockWords = (text: string): { at: number; to: number }[] => [...LOCKS.all(text)].map((m) => ({ at: m.index, to: m.index + m[0].length }));
export const opensALock = (text: string): boolean => { LOCKS.lastIndex = NEVER_KEPT.lastIndex = 0; return LOCKS.test(text) && !NEVER_KEPT.test(text); };
export interface Spoken { code: boolean; holder: boolean; paper: boolean; paid: boolean; told: boolean }
/** The text with every code that opens nothing blanked out, place for place. */
export const barren = (text: string): string => { const t = text.replace(OPENS_NOTHING, (m) => ' '.repeat(m.length)); return t.search(PINS_UP) >= 0 && fewFigures(t) ? t.replace(PINS_UP, (m) => ' '.repeat(m.length)) : t; };
/** Something is done with a pin: "remind me to pin the notice on the board", "notice pin kar do". And ten pins are bowled at. */
const PINS_UP = /(?<=^\s*)pin(?=\s+(?:the|this|that|these|those|it|up|me|\d{1,2} \p{L}+)(?![\p{L}\p{M}\p{N}]))|(?<=(?<![\p{L}\p{M}])(?:to|please|pls|will|i['’]?ll|let['’]?s|must|should|could|you|we)\s+)pin(?=\s+(?:(?:the|this|that|these|those|it|them|up|down|me|a|an|my|our|his|her|their|some|all|\d{1,2})(?![\p{L}\p{M}\p{N}])|[\p{L}\p{N}\uE002]+['’]s\s))|(?<![\p{L}\p{M}])pin(?=\s+(?:kar(?:o|na|ni|ke|do|dena)?|laga\p{L}*)(?!\p{L}))|(?<=bowl.{0,60})ten[- ]?pins?(?!\p{L})/giu;
/** An hour that is written as one: "6 pm", "10:30", "at 9", "7 baje". */
export const CLEAR_HOUR = /(?<![\p{L}\p{M}\p{N}:])(?:(?:at|by|um|alle|às|a las?)\s+)?(?:\d{1,2}(?::[0-5]\d)?\s?(?:am|pm|a\.m\.?|p\.m\.?|baje|bje|uhr|o['’]?clock)(?![\p{L}\p{N}])|(?:[01]?\d|2[0-3]):[0-5]\d(?!\d))|(?<![\p{L}\p{M}\p{N}])(?:at|by|um|alle|às|a las?)\s+\d{1,2}(?![\d:.,]*\d|\s+\d)/giu;
const PRICE = /(?:[₹$€£]|(?<!\p{L})(?:rs|inr)\.?) ?\d[\d.,]*|(?<![\d.,])\d[\d.,]* ?(?:rupees|rupaye|rs|inr|euros?|dollars?|bucks|pounds|quid)(?!\p{L})/giu;
/** Fewer than three figures, in digits or in words, beside the hours: no PIN is that short. Where a table is missing nobody can say so. */
function fewFigures(text: string): boolean {
  // "ATM pin lagao 4471 rs": beside a card or a lock, and behind the Hindi verb, nothing is a price.
  const priced = /(?<![\p{L}\p{M}])(?:upi|pin\s+laga\p{L}*)(?![\p{L}\p{M}])/iu.test(text) || HOLDER.all(text).length > 0 || HOLDER_ABROAD.all(text).length > 0 || LOCKS.all(text).length > 0, hours = text.replace(CLEAR_HOUR, ' '), rest = priced ? hours : hours.replace(PRICE, ' '); if ((rest.match(/\p{Nd}/gu)?.length ?? 0) > 2) return false;
  try { return (rest.match(/\p{Nd}/gu)?.length ?? 0) + (rest.match(/[\p{L}\p{M}]+/gu) ?? []).filter((w) => !AWAY_HERE.has(w.toLowerCase()) && digitWord(w)).length < 3; } catch (e) { if (e instanceof NoTable) return false; throw e; }
}
/** Small words that are also a number somewhere far away, and stand in every sentence about a pin. */
const AWAY_HERE = list('to the on in at no do for and me so he');
/** How its numbers are to be looked at. */
export const strictly = (text: string): 'code' | 'paper' | '' => { const s = speaks(text); return !s ? '' : s.code || s.holder ? 'code' : 'paper'; };
/** What a sentence speaks of. `null`: of nothing that has a secret number. */
export function speaks(text: string): Spoken | null {
  const t = barren(text), has = (re: Sought) => { re.lastIndex = 0; return re.test(t); }, code = named(t), holder = has(HOLDER) || has(HOLDER_ABROAD), paper = has(PAPER);
  return code || holder || paper ? { code, holder, paper, paid: PAID.test(t) || (!code && !paper && boughtWith(t)), told: TOLD.test(t) } : null;
}
/** Is this the kind of thing people type into a password field: letters with figures or marks inside? */
export const typed = (s: string): boolean => s.length > 4 && ((/\d/.test(s) && /\p{L}{2}/u.test(s)) || /\p{L}[!#$%&*^~=+@_]+[\p{L}\d]|\p{L}{2}[!#$%^*+_=]+$/u.test(s) || /\p{Ll}\p{Lu}\p{Ll}/u.test(s));
/** A word this file knows: a number, a day, a month, a unit, or a word for a code, a card and the like. */
export const known = (w: string): boolean => { needWhole(w); return WORDS().has(flat(w)) || [WEEKDAY, MONTH, UNIT, CURRENCY, MEASURED].some((re) => re.test(w)) || [NAMED, HOLDER, PAPER, PAID, TOLD].some((re) => { re.lastIndex = 0; return re.exec(w)?.[0].length === w.length; }); };
/** The numbers beside a code or a card, and whether the sentence has to stop for them. */
export function beside(text: string): Odd[] {
  const s = speaks(text); if (!s) return [];
  // "Reported the fraud on my card, complaint number 5530": it says whose number it is.
  const found = odd(text, s.code || s.holder ? 'code' : 'paper').filter((o) => s.paper || !LABELLED.test(text.slice(Math.max(0, o.at - 80), o.at))), said = found.filter((o) => o.how === 'words' || o.how === 'parts'), total = found.reduce((n, o) => n + o.digits, 0);
  if (!found.length || total < 3) return [];
  if (s.code) return s.paid && !said.length && !/(?<!\p{L})(?:pin|otp|cvv)(?!\p{L})/iu.test(text) ? [] : found;
  if (s.paid) return [];
  if (s.paper) return said.length || total > 5 || (total > 3 && /a+dh?aa?r|आधार/i.test(text)) ? found : [];        // "passport form 1500" is a price: hidden, and not a stop
  // "6.50" beside a locker is a price that forgot its sign: hidden, and no stop.
  const hard = found.filter((o) => (o.digits > 2 || o.how !== 'digits') && !/^\d{1,3}[.,]\d\d$/.test(text.slice(o.at, o.to))); return (said.length || s.told) && hard.reduce((n, o) => n + o.digits, 0) > 2 ? hard : [];
}

/** The words of the table as they are typed in Latin letters. Only for tools/india-words.mjs and its test. */
export const typedWords = (): string => [...new Set(TENS().filter((x) => x.lang !== 'hi' && x.typed).map((x) => x.typed))].sort().join(' ');
