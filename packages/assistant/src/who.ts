// Does the sentence treat a word as a person? A word that was heard wrongly comes with a capital like a name, and somebody who does not exist would stand among the people for good.
// So somebody new goes on record only when the words around the name say that it is somebody: with, to, from, call, a birthday. Otherwise the word stays in the text. People who are on record already are never asked about here.
const list = (s: string) => new Set(s.trim().split(/\s+/));
/** What stands before a person. */
const BEFORE = list(`email emailing mail help helping pick up drop dropping fetch at sister brother cousin friend neighbour neighbor wife husband son daughter nephew niece boss colleague landlord plumber electrician carpenter painter mechanic tailor maid cook driver nurse dentist teacher tutor lawyer dr doctor mr mrs ms miss prof señor señora sr sra herr frau monsieur madame signor signora with to from for call called calling phone ring text message meet met meeting see saw seeing ask asked tell told visit visiting owe owes pay paid lend lent give gave thank invite invited remind hug between by and
  con a de para llamar llama ver y para com ao à do da pra ligar e avec chez pour appeler voir et mit für von bei an und zu treffen per di da chiamare vedere met van voor aan en bellen med till från åt och ringa z do od dla i dengan untuk ke dari dan ile ve na kwa kay kina ni si sa
  से और`);
/** Called by what they are to somebody: a person wherever the word stands. */
const KIN = list(`amma ammi ammu appa abbu abba mummy mum mom mommy mama mamma mamá maman mami papa papá papà pa dad daddy maa ma aai baba bapu dadi dada nani nana naanna nanna ajji ajja thatha paati patti ammamma nanay tatay lola lolo ibu bapak bhai didi bhaiya bhabhi chacha chachi mausi bua uncle aunty auntie grandma grandpa granny oma opa mãe pai anne baba
  माँ मां मम्मी अम्मा अम्मी पापा भाई दीदी नानी दादी आई बाबा అమ్మ నాన్న అమ్మమ్మ తాత అక్క అన్న அம்மா அப்பா பாட்டி தாத்தா அக்கா அண்ணா ಅಮ್ಮ ಅಪ್ಪ ಅಜ್ಜಿ അമ്മ അച്ഛൻ মা বাবা મમ્મી પપ્પા બા ਮਾਂ`);
/** What stands behind one: the small words of the languages of India, and what people do. */
const AFTER = list(`owes owed owe said says told asked wants wanted called calls phoned rang wrote sent gave gives paid pays came comes coming is was has will and birthday bday sir madam uncle aunty auntie
  ko ka ki ke se ne ji bhai didi bhaiya bhabhi saath sath को का की के से ने जी भाई दीदी भैया भाभी साथ ku tho thoni ni garu kosam కి కు తో ని గారు కోసం kku kitta kooda oda anna akka க்கு கு கிட்ட கூட ஓட அண்ணா அக்கா
  ge jote inda ಗೆ ಜೊತೆ inu ode um oodu ഇന് നെ ന് la sathi barobar chi cha che ला साठी बरोबर ची चा चे er shathe sathe কে র এর সাথে ne no na ni ને નો ની ના સાથે nu naal da di de ਨੂੰ ਨਾਲ ਦਾ ਦੀ ਦੇ
  anrufen treffen besuchen hat ist kommt dice dijo quiere viene debe disse quer vem deve dit veut vient doit ha dice viene deve ile ye ya`);
const BIRTHDAY = /birthday|b-?day|janamdin|janmadin|जन्मदिन|puttina ?roju|పుట్టిన|pirandha ?naal|பிறந்த|cumpleaños|cumple|aniversário|anniversaire|geburtstag|compleanno|verjaardag|födelsedag|fødselsdag|urodziny|doğum/iu;
/** What a language of India glues to a name in its own letters: "అమ్మకి", "அம்மாக்கு", "রিনাকে". */
const GLUED = /^(?:కి|కు|తో|ని|కోసం|క్కు|க்கு|கு|கிட்ட|கூட|ಗೆ|ಜೊತೆ|ಿಗೆ|ക്ക്|യ്ക്ക്|യുടെ|യെ|ന്|ിന്|നെ|ला|ने|को|কে|র|এর|ને|નો|ની|ਨੂੰ)$/u;
const flat = (w: string) => w.toLowerCase().replace(/[.,!?;:"“”()]+/g, '');

/** `name`: as the reader copied it. True as well where no word around it can be judged: a script none of these lists is in. */
export function asPerson(said: string, name: string): boolean {
  const own = name.trim().split(/\s+/).map(flat).filter(Boolean), w = said.replace(/['’]s\b/gu, ' ’s').split(/\s+/).filter(Boolean), k = w.map((x) => flat(x).replace(/^[dl]['’]/, '')); if (!own.length) return false;
  if (BIRTHDAY.test(said) || own.some((x) => KIN.has(x))) return true; if (!/[\p{Script=Latin}\u0900-\u0d7f]/u.test(name)) return true;
  for (let i = 0; i + own.length <= k.length; i++) {
    const last = i + own.length - 1, glued = k[last].startsWith(own.at(-1)!) ? k[last].slice(own.at(-1)!.length) : undefined;
    if (!own.every((x, j) => (j === own.length - 1 ? glued !== undefined && (!glued || GLUED.test(glued)) : k[i + j] === x))) continue;
    if (glued || BEFORE.has(k[i - 1] ?? '') || AFTER.has(k[last + 1] ?? '') || w[last + 1] === '’s' || /^(?:d['’]|l['’])/i.test(w[i])) return true;
  }
  return false;
}
