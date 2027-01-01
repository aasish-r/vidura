// Fifty invented questions over invented words. Written before the search code was tuned; the second twenty-five were never tuned on.
export const DOCS: [string, string, string][] = [
  ['goa1', '2026-05-02', 'Goa should not cost more than a lakh.'], ['goa2', '2026-09-14', 'Make it 1.2 lakh. The stay is dearer in March.'], ['goa3', '2026-09-15', 'Goa plan: flights, stay, budget'], ['goa4', '2026-12-15', 'Palolem at sunrise, before the crowds. The spice farm near Ponda.'],
  ['film', '2026-12-17', 'Good film. Tired, but glad I went.'], ['asha', '2026-12-12', 'I never regret an evening with Asha.'], ['run1', '2026-12-13', 'The long run felt easy for the first time.'], ['run2', '2026-12-06', 'Skipped the run. Slept in. No regrets.'],
  ['rasam', '2026-12-12', "Amma's rasam. Tamarind the size of a lime, two tomatoes, a fistful of dal."], ['dent', '2026-12-09', 'Questions for the dentist. Sensitivity on the left side. Is a night guard worth it?'], ['pots', '2026-05-03', 'She gardens in pots on her balcony.'],
  ['diw', '2026-10-28', 'Diwali ka kharcha zyada ho gaya is baar'], ['maid', '2026-11-02', 'Kaam wali bai ko 3000 diye, chutti ke INR kaat ke'], ['dud', '2026-11-05', 'Doodh wale ka hisaab karna hai mahine ke end mein'], ['shadi', '2026-08-20', 'Kiran ki shaadi ki tayyari, lehenga abhi baaki hai'],
  ['dawa', '2026-11-19', 'Amma ki dawai khatam ho rahi hai, Friday tak lani hai'], ['neend', '2026-11-22', 'Kal raat neend nahi aayi, phone dekhti rahi'], ['sar', '2026-12-14', 'Subah se sar dard hai, chai se bhi theek nahi hua'], ['gym', '2026-10-04', 'Gym chhod diya, ab ghar pe hi exercise karungi'],
  ['kir', '2026-12-01', 'Makaan malik ne kiraya badha diya, ab 22 hazaar'], ['udh', '2026-07-11', 'Divya ko 5000 udhaar diye the, usne wapas nahi kiye'], ['sabzi', '2026-12-10', 'Sabzi mandi se sasti milti hai, online mehngi hai'], ['bijli', '2026-12-03', 'Bijli ka bill is mahine kam aaya'],
  ['khush', '2026-11-28', 'Aaj bahut khushi hui, review mein sabne tareef ki'], ['gussa', '2026-10-16', 'Boss pe gussa aa raha tha, baad mein samajh aaya unki baat sahi thi'], ['hin', '2026-11-08', 'आज माँ से बहुत देर बात हुई, अच्छा लगा'], ['hin2', '2026-10-30', 'दिवाली की मिठाई बहुत महंगी थी'],
  ['par', '2026-09-02', 'Papa ka passport renew karana hai'], ['car', '2026-09-21', 'Gaadi ki servicing 6200 lagi, brake pad bhi badle'], ['flat', '2026-12-05', 'The Whitefield flat has water trouble in summer, says the broker.'], ['loan', '2026-11-15', 'The bank wants three years of tax papers for the loan.'],
  ['book', '2026-10-11', 'Finished the Tagore stories. Kabuliwala made me cry.'], ['guit', '2026-11-13', 'Can finally play the bridge in Tum Hi Ho without looking.'], ['slack', '2026-11-25', 'Turning off Slack until lunch helped more than I expected.'], ['meet', '2026-11-26', 'Too many meetings. I did nothing I am proud of today.'],
  ['mig', '2026-12-14', 'Migraine since three o\'clock. Light hurts.'], ['pcos', '2026-08-12', 'Dr Rao said come back in six months with a new blood report.'], ['mood', '2026-10-20', 'Felt low all day for no reason.'], ['gift', '2026-08-09', 'Arjun wants a proper coffee grinder, not another shirt.'], ['anniv', '2026-07-30', 'Our anniversary dinner at the rooftop place was too loud. Next time somewhere quiet.'],
  ['ins', '2026-06-18', 'Car insurance: the garage said zero depreciation is worth it for one more year.'], ['wifi', '2026-09-09', 'Airtel person came, the router was the problem.'], ['school', '2026-06-02', 'Kiran is thinking of putting the kids in a new school.'], ['yoga', '2026-10-25', 'Yoga on Sunday mornings suits me better than evenings.'], ['trek', '2026-11-30', 'Next winter I want to do a trek in Himachal.'],
  ['tail', '2026-10-06', 'Darzi ko blouse diya hai, Shanivar ko milega'], ['bday', '2026-10-12', 'Amma ka janamdin 4 January ko hai, sab milke dinner karenge'], ['petrol', '2026-11-18', 'Petrol 107 ho gaya, metro hi theek hai'], ['bachat', '2026-09-28', 'Is saal bachat pichle saal se achhi hai'], ['chai', '2026-10-09', 'Chai kam karni hai, din mein do cup bas'],
];
export const ASK: [string, string[]][] = [
  // tuned on
  ['What did I say about the Goa budget?', ['goa1', 'goa3']], ['how did I feel after the film', ['film']], ['Diwali kharch', ['diw']], ['diwali karcha kitna hua', ['diw']], ['kharchaa zyaada', ['diw']],
  ['amma ki davai', ['dawa']], ['dawaai kab lani hai', ['dawa']], ['neend nahin aayi', ['neend']], ['nind', ['neend']], ['sir dard', ['sar']],
  ['kiraya kitna badha', ['kir']], ['kiraaya', ['kir']], ['bijlee ka bill', ['bijli']], ['doodhwala hisab', ['dud']], ['dudh wale', ['dud']],
  ['shadi ki taiyari', ['shadi']], ['Kiran shaadi lehnga', ['shadi']], ['sabji mandi', ['sabzi']], ['mehengi', ['sabzi']], ['rasam recipe tamarind', ['rasam']],
  ['dentist questions', ['dent']], ['who did I lend money to udhar', ['udh']], ['divya ne INR wapis kiye', ['udh']], ['Palolem', ['goa4']], ['balcony garden', ['pots']],
  // never tuned on
  ['gadi servicing', ['car']], ['gaddi ka brake', ['car']], ['gusse mein boss', ['gussa']], ['bahot khush', ['khush']], ['tarif', ['khush']],
  ['chutti ke pese bai', ['maid']], ['maa se baat', ['hin']], ['मिठाई', ['hin2']], ['mithai mehngi', ['hin2']], ['khatam dawa', ['dawa']],
  ['whitefield water', ['flat']], ['tax papers bank loan', ['loan']], ['kabuliwala', ['book']], ['slack lunch', ['slack']], ['migrane', ['mig']],
  ['coffee grinder', ['gift']], ['what to get Arjun', ['gift']], ['quiet place for anniversary', ['anniv']], ['insurance zero dep', ['ins']], ['darji blouse', ['tail']],
  ['janmdin amma', ['bday']], ['bachat is saal', ['bachat']], ['money for the trip', ['goa1', 'goa2', 'goa3']], ['headache', ['sar', 'mig']], ['what did I decide about tea', ['chai']],
];
/** A table to search in. The engine has its own (`saved.ts`), with the same three letters. */
export const SQL = {
  make: `CREATE VIRTUAL TABLE words USING fts5(text, fold, id UNINDEXED, day UNINDEXED, act UNINDEXED, tokenize = 'trigram')`,
  find: `SELECT id, day, text, fold, bm25(words, 2.0, 1.0) AS score FROM words WHERE words MATCH ? AND day BETWEEN ? AND ? ORDER BY score LIMIT 60`,
};
